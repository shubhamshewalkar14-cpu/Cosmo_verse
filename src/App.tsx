import React, { Suspense } from 'react';
import { loadModule, RouteView } from '@/components/layout/Recovery';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingScreen } from '@/components/layout/LoadingScreen';
import { SeoMetadata } from '@/components/seo/SeoMetadata';

// Route-level code splitting for fast initial load
const LandingPage = loadModule(() => import('@/pages/LandingPage'));
const MissionControlPage = loadModule(() => import('@/pages/MissionControlPage'));
const SolarSystemPage = loadModule(() => import('@/pages/SolarSystemPage'));
const PlanetExplorerPage = loadModule(() => import('@/pages/PlanetExplorerPage'));
const GalaxyExplorerPage = loadModule(() => import('@/pages/GalaxyExplorerPage'));
const BlackHolePage = loadModule(() => import('@/pages/BlackHolePage'));
const SatelliteTrackerPage = loadModule(() => import('@/pages/SatelliteTrackerPage'));
const GravitySandboxPage = loadModule(() => import('@/pages/GravitySandboxPage'));
const SpaceMissionsPage = loadModule(() => import('@/pages/SpaceMissionsPage'));
const CosmicEventsPage = loadModule(() => import('@/pages/CosmicEventsPage'));
const AssistantPage = loadModule(() => import('@/pages/AssistantPage'));
const EncyclopediaPage = loadModule(() => import('@/pages/EncyclopediaPage'));
const SettingsPage = loadModule(() => import('@/pages/SettingsPage'));
const ExoplanetsPage = loadModule(() => import('@/pages/ExoplanetsPage'));
const StellarEvolutionPage = loadModule(() => import('@/pages/StellarEvolutionPage'));
const EclipseSimulatorPage = loadModule(() => import('@/pages/EclipseSimulatorPage'));
const SurfaceExplorerPage = loadModule(() => import('@/pages/SurfaceExplorerPage'));

export function App() {
  return (
    <BrowserRouter>
      <SeoMetadata />
      <Suspense fallback={<LoadingScreen label="Loading CosmoVerse Module..." />}>
        <Routes>
          <Route path="/" element={<RouteView><LandingPage /></RouteView>} />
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
