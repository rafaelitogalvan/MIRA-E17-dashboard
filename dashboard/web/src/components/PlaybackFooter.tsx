import React, { useEffect } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useMiraStore } from '../store/useMiraStore';

export const PlaybackFooter: React.FC = () => {
  const {
    simData,
    timeIndex,
    playing,
    playbackSpeed,
    versionId,
    setTimeIndex,
    stepTime,
    setPlaying,
    setPlaybackSpeed,
  } = useMiraStore();

  const rows = simData?.rows ?? [];
  const current = rows[timeIndex];

  useEffect(() => {
    if (!playing || rows.length === 0) return;
    const ms = Math.max(16, Math.round(45 / playbackSpeed));
    const timer = window.setInterval(() => {
      stepTime(Math.max(1, Math.round(rows.length / 180)));
    }, ms);
    return () => window.clearInterval(timer);
  }, [playing, playbackSpeed, rows.length, stepTime]);

  return (
    <footer className="mira-footer">
      <div className="mira-timeline-bar">
        <div className="mira-timeline-controls">
          <button
            id="mira-play-btn"
            type="button"
            className="mira-btn mira-btn-primary"
            onClick={() => setPlaying(!playing)}
            disabled={!rows.length}
          >
            {playing ? <Pause size={12} /> : <Play size={12} />}
            <span>{playing ? 'Pausar' : 'Reproducir'}</span>
          </button>
          <button
            type="button"
            className="mira-btn mira-btn-icon"
            onClick={() => {
              setPlaying(false);
              setTimeIndex(0);
            }}
            title="Volver al instante inicial"
            aria-label="Reiniciar tiempo"
          >
            <RotateCcw size={12} />
          </button>
          <select
            aria-label="Velocidad de reproducción"
            className="mira-select"
            value={playbackSpeed}
            onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
          </select>
        </div>

        <input
          id="mira-time-slider"
          aria-label="Cursor de tiempo de simulación"
          type="range"
          className="mira-timeline-slider"
          min={0}
          max={Math.max(0, rows.length - 1)}
          value={timeIndex}
          onChange={(e) => {
            setPlaying(false);
            setTimeIndex(Number(e.target.value));
          }}
        />

        {current && (
          <div className="mira-timeline-readout tabular">
            <span>t = {current.time_s.toFixed(3)} s</span>
            <span className="mira-hide-sm">d = {(current.distance_m ?? 0).toFixed(1)} m</span>
            <span className="mira-hide-sm">f_D = {current.doppler_hz.toFixed(0)} Hz</span>
            <span>φ = {current.phase_rad.toFixed(2)} rad</span>
            {versionId === 'v1' && current.margin_db !== undefined && (
              <span style={{ color: current.margin_db >= 0 ? '#F2A673' : '#FF8E9E', fontWeight: 700 }}>
                M = {current.margin_db.toFixed(2)} dB
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mira-statusbar">
        <span>MIRA — Modelado e Ingeniería de Radioenlaces Avanzados · E17 Sheyla Castañeda · Caso demostrativo 300 GHz</span>
        <span className="mira-hide-sm">Modelo P1 v1.0.0 · Coeficientes atmosféricos ilustrativos · Sin validación experimental</span>
      </div>
    </footer>
  );
};
