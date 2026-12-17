import React from 'react';
import { Award, CheckCircle2, Clock } from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';

export const TrlPage: React.FC = () => {
  const { evidence, identity } = useMiraStore();
  const trl = evidence?.trl;

  if (!trl) {
    return (
      <div className="mira-page-scroll">
        <div className="mira-card" style={{ padding: 20 }}>Cargando Roadmap TRL…</div>
      </div>
    );
  }

  return (
    <div className="mira-page-scroll">
      <div className="mira-card" style={{ padding: 14 }}>
        <div className="mira-plot-header" style={{ margin: '-14px -14px 12px' }}>
          <div>
            <div className="mira-plot-title">P3.5 · Roadmap TRL Basado en Evidencia Real</div>
            <div className="mira-plot-sub">Declaración honesta: cada nivel enlaza a los archivos y pruebas que lo sostienen</div>
          </div>
          <span className="mira-pill ok"><Award size={12} /> {trl.etiqueta_actual}</span>
        </div>

        <div className="mira-trl-ladder">
          {trl.sustento.map((s) => (
            <div key={s.trl} className="mira-trl-step done">
              <div className="mira-trl-head">
                <CheckCircle2 size={14} />
                <strong>TRL {s.trl} · {s.nombre}</strong>
              </div>
              <div className="mira-small">{s.detalle}</div>
              <div className="mira-trl-ev tabular">Evidencia: {s.evidencia}</div>
            </div>
          ))}
          {trl.hitos.map((h) => (
            <div key={h.nivel} className="mira-trl-step next">
              <div className="mira-trl-head">
                <Clock size={14} />
                <strong>TRL {h.nivel} · Objetivo ({h.fecha_propuesta})</strong>
              </div>
              <div className="mira-small"><strong>Entregable:</strong> {h.entregable}</div>
              <div className="mira-small"><strong>Criterio medible:</strong> {h.criterio}</div>
              <div className="mira-small"><strong>Riesgo:</strong> {h.riesgo}</div>
              <div className="mira-small"><strong>Recurso:</strong> {h.recurso}</div>
            </div>
          ))}
        </div>

        <div className="mira-rec-box" style={{ marginTop: 12 }}>
          <strong>Límite honesto del TRL actual:</strong> {trl.limite}
        </div>
      </div>

      {/* M9: Créditos, Licencias y Trazabilidad */}
      <div className="mira-card" style={{ padding: 14 }}>
        <div className="mira-plot-header" style={{ margin: '-14px -14px 10px' }}>
          <div className="mira-plot-title">M9 · Créditos, Licencias y Trazabilidad (P4 Ciencia Abierta)</div>
        </div>
        <div className="mira-grid-2">
          <div>
            <p className="mira-small"><strong>Autoría:</strong> {identity?.autoria?.estudiante} ({identity?.autoria?.codigo}) · Tríada {identity?.autoria?.triada} · Bina {identity?.autoria?.bina}</p>
            <p className="mira-small"><strong>Programa:</strong> {identity?.autoria?.curso}</p>
            <p className="mira-small"><strong>Licencias:</strong> Código propio bajo licencia MIT; documentación y figuras propias bajo CC BY 4.0. No se redistribuyen datos de terceros sin verificación de licencia.</p>
          </div>
          <div>
            <p className="mira-small"><strong>Trazabilidad de código:</strong> <code>p1_modelo/core.py</code> (motor físico y RK4) · <code>p1_modelo/versions.py</code> (registro M0) · <code>p2_atlas/atlas.py</code> (láminas A01–A06) · <code>legado/</code> (Atlas MATLAB R2026b original preservado sin cambios).</p>
            <p className="mira-small"><strong>Uso de IA en codiseño:</strong> Asistencia en arquitectura de software, pruebas y redacción técnica bajo auditoría científica estricta (BITACORA.md y CHANGELOG.md).</p>
          </div>
        </div>
      </div>
    </div>
  );
};
