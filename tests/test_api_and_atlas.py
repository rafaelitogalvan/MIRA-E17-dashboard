"""Pruebas científicas de verificación x2, robustez, escenarios y servidor HTTP MIRA E17."""
from __future__ import annotations

import csv
import json
import sys
import threading
import time
import unittest
import urllib.error
import urllib.request
from dataclasses import replace
from math import asin, cos, isfinite, pi
from pathlib import Path

import uvicorn

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from p1_modelo.core import Params, adler_equilibrium, geometry, link, simulate, summarize_service  # noqa: E402
from p1_modelo.itur import p838_3_specific_attenuation  # noqa: E402
from p1_modelo.versions import compare_versions, register, unregister  # noqa: E402
from p2_atlas.atlas import build_all_atlas  # noqa: E402
from server import _find_port, app  # noqa: E402


class ScientificAndAtlasTests(unittest.TestCase):
    def test_adler_stability_and_eigenvalue(self):
        # Para |r| < 1 existe equilibrio estable con autovalor -K * cos(phi_s) < 0
        k = 100.0
        for df in (-12.0, -5.0, 0.0, 5.0, 12.0):
            phi_s = adler_equilibrium(df, k)
            self.assertIsNotNone(phi_s)
            eig = -k * cos(phi_s)
            self.assertLess(eig, 0.0)
        # Justo fuera del umbral |2*pi*df| > K no existe equilibrio
        self.assertIsNone(adler_equilibrium(k / (2.0 * pi) + 0.1, k))

    def test_step_convergence_monotone(self):
        base = Params(start_time_s=-1.0, duration_s=2.0, step_s=0.004, gain_rad_s=50.0, residual_fraction=0.05)
        r_coarse = simulate(base)
        r_mid = simulate(replace(base, step_s=0.002))[::2]
        r_fine = simulate(replace(base, step_s=0.001))[::4]
        err_coarse = max(abs(a["phase_rad"] - b["phase_rad"]) for a, b in zip(r_coarse, r_fine))
        err_mid = max(abs(a["phase_rad"] - b["phase_rad"]) for a, b in zip(r_mid, r_fine))
        self.assertLess(err_mid, err_coarse)
        self.assertLess(err_mid, 1e-4)

    def test_three_initial_conditions_converge_when_locked(self):
        base = Params(start_time_s=0.0, duration_s=4.0, step_s=0.002, speed_m_s=0.0, gain_rad_s=5.0)
        # Con v=0, df=0 -> phi_s = 0 independientemente de phi_0 in [-1.5, 0.0, 1.5]
        finals = []
        for phi0 in (-1.5, 0.0, 1.5):
            rows = simulate(replace(base, initial_phase_rad=phi0))
            finals.append(rows[-1]["phase_rad"])
        for val in finals:
            self.assertLess(abs(val), 1e-6)

    def test_geometric_blockage_has_loss_and_recovery(self):
        p = Params(
            start_time_s=-2.0,
            duration_s=4.0,
            step_s=0.002,
            speed_m_s=3.0,
            offset_m=100.0,
            gain_rad_s=100.0,
            residual_fraction=0.05,
            obstacle_mode="geometric_segment",
            obstacle_db=30.0,
            obstacle_x_m=0.0,
            obstacle_y_m=50.0,
            obstacle_half_width_m=2.0,
            obstacle_half_depth_m=8.0,
        )
        rows = simulate(p)
        summary = summarize_service(rows, params=p)
        self.assertGreater(rows[0]["margin_db"], 0.0)
        self.assertGreater(rows[-1]["margin_db"], 0.0)
        self.assertFalse(summary["power_ok_all_horizon"])
        self.assertTrue(summary["sync_ok_last_20_percent"])
        self.assertEqual(len(summary["power_outage_intervals"]), 1)
        iv = summary["power_outage_intervals"][0]
        self.assertGreater(iv["duration_s"], 1.0)
        self.assertLess(iv["end_s"], 2.0)

    def test_compare_a_equals_a_and_v0_vs_v1(self):
        p = Params(start_time_s=-1.0, duration_s=2.0, step_s=0.002, residual_fraction=0.05)
        self_cmp = compare_versions("v1", "v1", p)
        self.assertLess(self_cmp["max_abs_common_diff"], 1e-12)
        ab_cmp = compare_versions("v0", "v1", p)
        self.assertLess(ab_cmp["max_abs_common_diff"], 1e-12)
        self.assertIn("margin_db", ab_cmp["right"]["only_outputs"])
        self.assertEqual(ab_cmp["left"]["only_outputs"], [])

    def test_atlas_sweeps_and_archived_simulink(self):
        atlas = build_all_atlas()
        self.assertLess(atlas["A01"]["max_hysteresis_locked_rad"], 1e-8)
        self.assertLess(atlas["A01"]["max_drift_error"], 0.02)
        self.assertTrue(atlas["A06"]["simulink_archive"]["available"])
        self.assertLess(atlas["A06"]["simulink_archive"]["max_abs_err_rad"], 1e-9)

    def test_six_scenarios_are_distinct(self):
        esc = json.loads((ROOT / "results" / "escenarios.json").read_text(encoding="utf-8"))
        self.assertEqual(len(esc), 6)
        self.assertTrue(esc["nominal"]["service_exploratory"])
        self.assertFalse(esc["alta_movilidad"]["sync_ok_last_20_percent"])
        self.assertTrue(esc["alta_movilidad"]["power_ok_all_horizon"])
        self.assertFalse(esc["potencia_insuficiente"]["power_ok_all_horizon"])
        self.assertTrue(esc["potencia_insuficiente"]["sync_ok_last_20_percent"])
        self.assertFalse(esc["bloqueo"]["power_ok_all_horizon"])
        self.assertFalse(esc["lluvia_intensa_supuesta"]["power_ok_all_horizon"])
        self.assertFalse(esc["perdida_umbral_estatico"]["static_threshold_ok_all"])


class ServerApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.port = _find_port(18765)
        config = uvicorn.Config(app, host="127.0.0.1", port=cls.port, log_level="error")
        cls.server = uvicorn.Server(config)
        cls.thread = threading.Thread(target=cls.server.run, daemon=True)
        cls.thread.start()
        deadline = time.time() + 10.0
        while time.time() < deadline:
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{cls.port}/api/health", timeout=1) as r:
                    if r.status == 200:
                        break
            except Exception:
                time.sleep(0.1)

    @classmethod
    def tearDownClass(cls):
        cls.server.should_exit = True
        cls.thread.join(timeout=3)

    def _get(self, path: str):
        with urllib.request.urlopen(f"http://127.0.0.1:{self.port}{path}", timeout=10) as r:
            return r.status, json.loads(r.read().decode("utf-8"))

    def _post(self, path: str, payload: dict):
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            f"http://127.0.0.1:{self.port}{path}",
            data=data,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=10) as r:
                return r.status, json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            return err.code, json.loads(err.read().decode("utf-8"))

    def test_get_endpoints(self):
        for route in ("/api/health", "/api/identity", "/api/evidence", "/api/versions", "/api/atlas", "/api/literature"):
            code, payload = self._get(route)
            self.assertEqual(code, 200, route)
            self.assertIsInstance(payload, dict)

    def test_simulate_and_error_handling(self):
        code, res = self._post("/api/simulate", {"duration_s": 1.0, "step_s": 0.002, "residual_fraction": 0.05})
        self.assertEqual(code, 200)
        self.assertGreater(len(res["rows"]), 10)
        self.assertIn("power_outage_intervals", res["summary"])

        bad_code, bad_res = self._post("/api/simulate", {"offset_m": 0.0})
        self.assertEqual(bad_code, 400)
        self.assertIn("error", bad_res)

        unknown_code, _ = self._post("/api/simulate", {"foo_bar": 1})
        self.assertEqual(unknown_code, 400)

    def test_compare_and_ghost_version_registry(self):
        code, cmp_res = self._post("/api/compare", {"left_id": "v0", "right_id": "v1", "parameters": {"duration_s": 0.5}})
        self.assertEqual(code, 200)
        self.assertLess(cmp_res["max_abs_common_diff"], 1e-12)

        register("v-fantasma", {"kind": "own", "semver": "0.0.1-test", "title": "Fantasma", "outputs": ["phase_rad"]})
        try:
            _, vers = self._get("/api/versions")
            self.assertIn("v-fantasma", vers["registry"])
        finally:
            unregister("v-fantasma")

    def test_sweep_endpoint_monotonicity(self):
        code, sw = self._post("/api/sweep", {"offset_m": 100.0, "duration_s": 4.0, "start_time_s": -2.0})
        self.assertEqual(code, 200)
        rain_rows = sw["rain_sweep"]
        self.assertEqual(len(rain_rows), 17)
        self.assertGreater(rain_rows[0]["margin_closest_db"], rain_rows[-1]["margin_closest_db"])
        offset_rows = sw["offset_sweep"]
        self.assertEqual(len(offset_rows), 25)
        self.assertGreater(offset_rows[0]["margin_closest_db"], offset_rows[-1]["margin_closest_db"])

    def test_itur_p838_and_laboratory_endpoints(self):
        zero_rain = p838_3_specific_attenuation(300.0, 0.0)
        self.assertEqual(zero_rain["gamma_R_db_km"], 0.0)
        mod_rain = p838_3_specific_attenuation(300.0, 25.0, tilt_deg=0.0)
        heavy_rain = p838_3_specific_attenuation(300.0, 50.0, tilt_deg=0.0)
        self.assertGreater(heavy_rain["gamma_R_db_km"], mod_rain["gamma_R_db_km"])

        code_p, p_res = self._post("/api/itur/p838", {"frequency_ghz": 300.0, "rain_rate_mm_h": 25.0})
        self.assertEqual(code_p, 200)
        self.assertGreater(p_res["point"]["gamma_R_db_km"], 5.0)
        self.assertGreater(len(p_res["by_rain"]), 10)

        code_l, lab_res = self._get("/api/laboratory")
        self.assertEqual(code_l, 200)
        self.assertEqual(len(lab_res["scenarios"]), 6)

        code_c, ca_res = self._get("/api/ciencia-abierta")
        self.assertEqual(code_c, 200)
        self.assertIn("commands", ca_res)

    def test_radial_speed_kinematics(self):
        rows = simulate(Params(speed_m_s=20.0, offset_m=100.0, start_time_s=-1.0, duration_s=2.0, step_s=0.01, gain_rad_s=10.0))
        self.assertLess(rows[0]["radial_speed_m_s"], 0.0)
        self.assertEqual(rows[0]["direction_label"], "Acercamiento")
        mid = rows[len(rows) // 2]
        self.assertAlmostEqual(mid["radial_speed_m_s"], 0.0, places=9)
        self.assertGreater(rows[-1]["radial_speed_m_s"], 0.0)
        self.assertEqual(rows[-1]["direction_label"], "Alejamiento")


if __name__ == "__main__":
    unittest.main()
