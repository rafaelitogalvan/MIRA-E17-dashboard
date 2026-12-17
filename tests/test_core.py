import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from p1_modelo.core import *
class CoreTests(unittest.TestCase):
 def test_zero_speed(self):
  p=Params(speed_m_s=0); self.assertEqual(geometry(4,p)[1],0)
 def test_distance_loss(self):
  p=Params(speed_m_s=10); self.assertGreater(link(10,p)['total_loss_db'],link(0,p)['total_loss_db'])
 def test_rain(self):
  p=Params(); self.assertLess(link(0,Params(rain_db_km=20))['margin_db'],link(0,p)['margin_db'])
 def test_adler(self):
  self.assertEqual(adler_equilibrium(0,1),0); self.assertIsNone(adler_equilibrium(1,1))
 def test_equal(self):
  p=Params(duration_s=0.1); self.assertEqual(simulate(p),simulate(p))
 def test_bad_domain(self):
  with self.assertRaises(ValueError): simulate(Params(offset_m=0))
 def test_finite(self):
  self.assertTrue(all(isfinite(x['phase_rad']) for x in simulate(Params(duration_s=0.1))))
 def test_step_guard(self):
  with self.assertRaises(ValueError): simulate(Params(gain_rad_s=1000,step_s=.01))
 def test_trajectory_sign(self):
  p=Params(speed_m_s=5);self.assertGreater(geometry(-1,p)[1],0);self.assertLess(geometry(1,p)[1],0)
 def test_doppler_zero_time(self):
  self.assertEqual(geometry(0,Params())[1],0)
 def test_service_stationary(self):
  x=summarize_service(simulate(Params(speed_m_s=0,duration_s=.1)))
  self.assertTrue(x['service_exploratory']);self.assertEqual(x['phase_slips_last_20_percent'],0)
 def test_service_power_loss(self):
  x=summarize_service(simulate(Params(speed_m_s=0,tx_dbm=-40,duration_s=.1)))
  self.assertFalse(x['power_ok_all_horizon'])
 def test_adler_reference_curve(self):
  from p2_atlas.adler_reference import curve
  self.assertLess(max(row['abs_error_rad'] for row in curve()),1e-8)
 def test_version_registry(self):
  from p1_modelo.versions import register, comparable_outputs
  self.assertEqual(comparable_outputs('v0','v1'),['doppler_hz','phase_rad'])
  register('temp_test',{'title':'temporal','outputs':['phase_rad']})
  self.assertEqual(comparable_outputs('temp_test','v1'),['phase_rad'])
if __name__=='__main__': unittest.main()

