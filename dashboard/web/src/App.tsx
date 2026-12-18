import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NavRail } from './components/NavRail';
import { ParameterDrawer } from './components/ParameterDrawer';
import { PlaybackFooter } from './components/PlaybackFooter';
import { TopHeader } from './components/TopHeader';
import { AtlasPage } from './pages/AtlasPage';
import { AtmosphereGeometryPage } from './pages/AtmosphereGeometryPage';
import { GeometryMobilityPage } from './pages/GeometryMobilityPage';
import { GuidedDemoPage } from './pages/GuidedDemoPage';
import { InicioPage } from './pages/InicioPage';
import { LaboratoryPage } from './pages/LaboratoryPage';
import { LiteraturePage } from './pages/LiteraturePage';
import { MetricsPage } from './pages/MetricsPage';
import { OpenScienceManualPage } from './pages/OpenScienceManualPage';
import { ScenePage } from './pages/ScenePage';
import { SynchronizationPage } from './pages/SynchronizationPage';
import { TemporalPage } from './pages/TemporalPage';
import { TrlPage } from './pages/TrlPage';
import { VersionsPage } from './pages/VersionsPage';
import { useMiraStore } from './store/useMiraStore';

const Shell: React.FC = () => {
  const { bootstrap, setDrawerOpen, setNavExpanded } = useMiraStore();

  useEffect(() => {
    void bootstrap();
    void import('./components/Scene3D');
    if (window.innerWidth <= 1279) {
      setDrawerOpen(false);
    }
    if (window.innerWidth <= 1100) {
      setNavExpanded(false);
    }
  }, [bootstrap, setDrawerOpen, setNavExpanded]);

  return (
    <div className="mira-shell">
      <TopHeader />
      <div className="mira-workspace">
        <NavRail />
        <main className="mira-main">
          <Routes>
            <Route path="/" element={<Navigate to="/inicio" replace />} />
            <Route path="/inicio" element={<InicioPage />} />
            <Route path="/escena" element={<ScenePage />} />
            <Route path="/geometria" element={<GeometryMobilityPage />} />
            <Route path="/atmosfera" element={<AtmosphereGeometryPage />} />
            <Route path="/sincronizacion" element={<SynchronizationPage />} />
            <Route path="/temporal" element={<TemporalPage />} />
            <Route path="/atlas" element={<AtlasPage />} />
            <Route path="/versiones" element={<VersionsPage />} />
            <Route path="/literatura" element={<LiteraturePage />} />
            <Route path="/metricas" element={<MetricsPage />} />
            <Route path="/trl" element={<TrlPage />} />
            <Route path="/laboratorio" element={<LaboratoryPage />} />
            <Route path="/ciencia-abierta" element={<OpenScienceManualPage />} />
            <Route path="/sustentacion" element={<GuidedDemoPage />} />
            <Route path="*" element={<Navigate to="/inicio" replace />} />
          </Routes>
        </main>
        <ParameterDrawer />
      </div>
      <PlaybackFooter />
    </div>
  );
};

export const App: React.FC = () => (
  <BrowserRouter>
    <Shell />
  </BrowserRouter>
);

export default App;
