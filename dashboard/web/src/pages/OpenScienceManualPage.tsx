import React from 'react';
import { BookOpen, Cpu, ExternalLink, FileText, ShieldCheck, Terminal } from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';

export const OpenScienceManualPage: React.FC = () => {
  const { openScienceData, literatureData } = useMiraStore();
  const ca = openScienceData as Record<string, any> | null;
  const lit = literatureData as Record<string, any> | null;

  return (
    <div className="mira-page-scroll">
      <div className="mira-hero-head">
        <div>
          <h1 className="mira-hero-title">Ciencia Abierta, Bibliografía y Manual de Uso</h1>
          <p className="mira-hero-sub">
            Créditos, licencias, uso transparente de IA, instrucciones reproducibles de ejecución/pruebas y límites explícitos del modelo
          </p>
        </div>
      </div>

      {/* Créditos y Licencias */}
      <div className="mira-grid-2">
        <div className="mira-card" style={{ padding: 14 }}>
          <div className="mira-section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <FileText size={14} color="#BF4C24" /> Créditos y Licencias
          </div>
          <div className="mira-subbox" style={{ marginBottom: 10 }}>
            <div><strong>Autoría:</strong> {ca?.credits?.author ?? 'Sheyla Castañeda Rubio (E17)'}</div>
            <div><strong>Organización académica:</strong> {ca?.credits?.group ?? 'Bina E17 + E05 · Tríada T4 · M&S 2026-II'}</div>
            <div><strong>Institución:</strong> {ca?.credits?.institution ?? 'Universidad del Magdalena'}</div>
            <div>
              <strong>Repositorio abierto:</strong>{' '}
              <a className="mira-link" href="https://github.com/rafaelitogalvan/MIRA-E17-dashboard" target="_blank" rel="noreferrer">
                github.com/rafaelitogalvan/MIRA-E17-dashboard <ExternalLink size={11} />
              </a>
            </div>
            <div>
              <strong>Archivo Zenodo y citación:</strong> Metadatos <code>.zenodo.json</code> y <code>CITATION.cff</code> (v2.0.0 · Licencia MIT) listos para publicación de Release en{' '}
              <a className="mira-link" href="https://zenodo.org/" target="_blank" rel="noreferrer">
                Zenodo <ExternalLink size={11} />
              </a>
            </div>
          </div>
          <ul style={{ margin: 0, paddingLeft: 18 }} className="mira-small">
            {(ca?.licenses ?? []).map((l: any, idx: number) => (
              <li key={idx}><strong>{l.component}:</strong> {l.license}</li>
            ))}
          </ul>
        </div>

        <div className="mira-card" style={{ padding: 14 }}>
          <div className="mira-section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Cpu size={14} color="#BF4C24" /> Declaración de Uso de IA e Integridad
          </div>
          <p className="mira-small" style={{ marginTop: 0 }}>
            {ca?.ai_disclosure ?? 'Uso asistido para arquitectura de software y pruebas; validación física y matemática verificada en código local.'}
          </p>
          <div className="mira-section-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10 }}>
            <Terminal size={14} color="#BF4C24" /> Comandos de Ejecución y Pruebas
          </div>
          <div className="mira-subbox tabular" style={{ fontSize: 11 }}>
            <div><strong>Abrir tablero:</strong> {ca?.commands?.run_server ?? 'python server.py'}</div>
            <div><strong>Suite de pruebas:</strong> {ca?.commands?.run_tests ?? 'python -m unittest discover -s tests -v'}</div>
            <div><strong>Regenerar Atlas P2:</strong> {ca?.commands?.regen_atlas ?? 'python p2_atlas/atlas.py'}</div>
            <div><strong>Métricas 20 corridas:</strong> {ca?.commands?.regen_metrics ?? 'python results/generate.py'}</div>
            <div><strong>Compilar reporte PDF:</strong> {ca?.commands?.build_pdf ?? 'python docs/build_report.py'}</div>
          </div>
        </div>
      </div>

      {/* Bibliografía y Auditoría Experimental */}
      <div className="mira-card" style={{ padding: 14 }}>
        <div className="mira-section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <BookOpen size={14} color="#BF4C24" /> Referencias Bibliográficas y Auditoría de Datos
        </div>
        <div className="mira-audit-item">
          <strong>Referencia dinámica principal:</strong> {lit?.primary_model?.citation_apa}
          {lit?.primary_model?.doi && (
            <>
              {' '}
              <a className="mira-link" href={`https://doi.org/${lit.primary_model.doi}`} target="_blank" rel="noreferrer">
                DOI <ExternalLink size={12} />
              </a>
            </>
          )}
        </div>
        {(lit?.secondary_references ?? []).map((ref: any) => (
          <div key={ref.id} className="mira-audit-item m-small">
            <strong>{ref.id}:</strong> {ref.citation} — <em>{ref.status}</em>
          </div>
        ))}
        <div className="mira-info-strip" style={{ marginTop: 8 }}>
          <strong>Auditoría experimental Niigata (300 GHz):</strong> {lit?.experimental_audit?.reason}
        </div>
      </div>

      {/* Limitaciones del modelo y Manual rápido */}
      <div className="mira-card" style={{ padding: 14 }}>
        <div className="mira-section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={14} color="#BF4C24" /> Limitaciones Explícitas y Guía Operativa
        </div>
        <ul style={{ margin: '0 0 10px 0', paddingLeft: 18 }} className="mira-small">
          {(ca?.limitations ?? []).map((lim: string, i: number) => (
            <li key={i}>{lim}</li>
          ))}
        </ul>
        <div className="mira-subbox m-small">
          <strong>Flujo de uso recomendado:</strong> Inicia en <strong>Inicio</strong> o <strong>Radioenlace móvil</strong> para visualizar el enlace Tx–Rx 3D y sus 3 indicadores sincronizados; profundiza en <strong>Geometría y movilidad</strong> (velocidad radial y obstáculos), <strong>Atmósfera y potencia</strong> (ITU-R P.838-3 y contribuciones), <strong>Sincronización</strong> (Adler), y valida múltiples escenarios en <strong>Laboratorio</strong> con exportación CSV/JSON. Documentación completa en <code>docs/MANUAL.md</code>.
        </div>
      </div>
    </div>
  );
};
