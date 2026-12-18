import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NavRail } from './components/NavRail';
import { ParameterDrawer } from './components/ParameterDrawer';
import { PlaybackFooter } from './components/PlaybackFooter';
import { TopHeader } from './components/TopHeader';
import { AtlasPage } from './pages/AtlasPage';
import { AtmosphereGeometryPage } from './pages/AtmosphereGeometryPage';
import { GuidedDemoPage } from './pages/GuidedDemoPage';
import { LiteraturePage } from './pages/LiteraturePage';
import { MetricsPage } from './pages/MetricsPage';
import { ScenePage } from './pages/ScenePage';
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
            <Route path="/" element={<Navigate to="/escena" replace />} />
            <Route path="/escena" element={<ScenePage />} />
            <Route path="/temporal" element={<TemporalPage />} />
            <Route path="/atmosfera" element={<AtmosphereGeometryPage />} />
            <Route path="/atlas" element={<AtlasPage />} />
            <Route path="/versiones" element={<VersionsPage />} />
            <Route path="/literatura" element={<LiteraturePage />} />
            <Route path="/metricas" element={<MetricsPage />} />
            <Route path="/trl" element={<TrlPage />} />
            <Route path="/sustentacion" element={<GuidedDemoPage />} />
            <Route path="*" element={<Navigate to="/escena" replace />} />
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
