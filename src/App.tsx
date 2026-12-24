import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingScreen } from '@/components/layout/LoadingScreen';

// Route-level code splitting for fast initial load
const LandingPage = lazy(() => import('@/pages/LandingPage'));
const MissionControlPage = lazy(() => import('@/pages/MissionControlPage'));
const SolarSystemPage = lazy(() => import('@/pages/SolarSystemPage'));
const PlanetExplorerPage = lazy(() => import('@/pages/PlanetExplorerPage'));
const GalaxyExplorerPage = lazy(() => import('@/pages/GalaxyExplorerPage'));
const BlackHolePage = lazy(() => import('@/pages/BlackHolePage'));
const SatelliteTrackerPage = lazy(() => import('@/pages/SatelliteTrackerPage'));
const GravitySandboxPage = lazy(() => import('@/pages/GravitySandboxPage'));
const SpaceMissionsPage = lazy(() => import('@/pages/SpaceMissionsPage'));
const CosmicEventsPage = lazy(() => import('@/pages/CosmicEventsPage'));
const AssistantPage = lazy(() => import('@/pages/AssistantPage'));
const EncyclopediaPage = lazy(() => import('@/pages/EncyclopediaPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const ExoplanetsPage = lazy(() => import('@/pages/ExoplanetsPage'));
const StellarEvolutionPage = lazy(() => import('@/pages/StellarEvolutionPage'));
const EclipseSimulatorPage = lazy(() => import('@/pages/EclipseSimulatorPage'));
const SurfaceExplorerPage = lazy(() => import('@/pages/SurfaceExplorerPage'));

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen label="Loading CosmoVerse Module..." />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<MissionControlPage />} />
            <Route path="/solar-system" element={<SolarSystemPage />} />
            <Route path="/planets" element={<PlanetExplorerPage />} />
            <Route path="/galaxy" element={<GalaxyExplorerPage />} />
            <Route path="/black-hole" element={<BlackHolePage />} />
            <Route path="/satellites" element={<SatelliteTrackerPage />} />
            <Route path="/gravity-sandbox" element={<GravitySandboxPage />} />
            <Route path="/missions" element={<SpaceMissionsPage />} />
            <Route path="/events" element={<CosmicEventsPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/encyclopedia" element={<EncyclopediaPage />} />
            <Route path="/exoplanets" element={<ExoplanetsPage />} />
            <Route path="/stellar-evolution" element={<StellarEvolutionPage />} />
            <Route path="/eclipses" element={<EclipseSimulatorPage />} />
            <Route path="/surface" element={<SurfaceExplorerPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
