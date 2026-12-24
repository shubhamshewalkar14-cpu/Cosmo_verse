import React, { Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Rocket,
  Orbit,
  Atom,
  CircleDot,
  Satellite,
  Bot,
  Sparkles,
  ArrowRight,
  ChevronDown,
  Globe,
  Compass,
} from 'lucide-react';
import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { HeroScene } from '@/components/three/HeroScene';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SPACE_MISSIONS } from '@/data/missions';

const FEATURES = [
  {
    icon: Orbit,
    title: '3D Solar System',
    description: 'Keplerian elliptical orbits, axial tilt, moons, asteroid belt, follow-planet camera, and educational vs realistic scale.',
    route: '/solar-system',
    accent: 'text-sky-300',
  },
  {
    icon: Atom,
    title: 'Gravity Sandbox',
    description: 'Velocity Verlet N-body physics in a Web Worker with collisions, merging, energy telemetry, and slingshot presets.',
    route: '/gravity-sandbox',
    accent: 'text-indigo-300',
  },
  {
    icon: CircleDot,
    title: 'Black Hole Simulator',
    description: 'Animated accretion disk shader, lensing halo approximation, relativistic jets, and Schwarzschild radius calculator.',
    route: '/black-hole',
    accent: 'text-amber-300',
  },
  {
    icon: Satellite,
    title: 'Satellite Tracker',
    description: 'SGP4 orbital propagation using Satellite.js for ISS, Hubble, GPS, NOAA, and Starlink with ground tracks.',
    route: '/satellites',
    accent: 'text-emerald-300',
  },
  {
    icon: Sparkles,
    title: 'Galaxy Explorer',
    description: 'Interactive procedural models of Milky Way, Andromeda, Triangulum, Whirlpool, and Sombrero galaxies.',
    route: '/galaxy',
    accent: 'text-purple-300',
  },
  {
    icon: Bot,
    title: 'Cosmo AI Assistant',
    description: 'Context-aware Gemini astronomy tutor backed by FastAPI with an always-available offline knowledge engine.',
    route: '/assistant',
    accent: 'text-cyan-300',
  },
];

const ASTRONOMY_FACTS = [
  { stat: '99.86%', label: 'Solar System mass concentrated inside the Sun', source: 'NASA Fact Sheet' },
  { stat: '~230M yr', label: 'Time for our Solar System to orbit the Milky Way once', source: 'ESA / Gaia' },
  { stat: '4.15M M☉', label: 'Mass of Sagittarius A*, our galaxy’s central black hole', source: 'EHT Collaboration' },
  { stat: '69.37° S', label: 'Chandrayaan-3 Vikram landing latitude near lunar south pole', source: 'ISRO' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const featuredMissions = SPACE_MISSIONS.filter((m) => ['jwst', 'chandrayaan-3', 'voyager-1', 'aditya-l1'].includes(m.id));

  return (
    <div className="min-h-screen w-full bg-void text-slate-100 overflow-x-hidden">
      {/* Top Navbar */}
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-sky-400/12 bg-[#03060e]/75 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-sky-400/35 bg-sky-500/10">
              <svg viewBox="0 0 32 32" className="h-5 w-5">
                <ellipse cx="16" cy="16" rx="13" ry="5" fill="none" stroke="#22d3ee" strokeWidth="1.6" transform="rotate(-24 16 16)" />
                <circle cx="16" cy="16" r="5" fill="#38bdf8" />
              </svg>
            </div>
            <span className="font-display text-base font-bold tracking-wider text-white">COSMOVERSE</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
            <button type="button" onClick={() => navigate('/solar-system')} className="hover:text-sky-300 transition-colors">Solar System</button>
            <button type="button" onClick={() => navigate('/gravity-sandbox')} className="hover:text-sky-300 transition-colors">Physics Sandbox</button>
            <button type="button" onClick={() => navigate('/black-hole')} className="hover:text-sky-300 transition-colors">Black Holes</button>
            <button type="button" onClick={() => navigate('/missions')} className="hover:text-sky-300 transition-colors">Missions</button>
          </nav>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="cyber" onClick={() => navigate('/dashboard')}>
              Launch Explorer
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative h-screen min-h-[640px] w-full overflow-hidden">
        {/* Interactive 3D Earth Background */}
        <div className="absolute inset-0 z-0">
          <Suspense fallback={<div className="h-full w-full bg-void" />}>
            <SpaceCanvas cameraPosition={[0, 0.8, 9.2]} fov={42} bloomThreshold={0.85}>
              <HeroScene />
            </SpaceCanvas>
          </Suspense>
        </div>

        {/* Subtle left vignette for crisp typography legibility */}
        <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#03050a]/92 via-[#03050a]/55 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-void to-transparent" />

        {/* Hero Copy */}
        <div className="pointer-events-none relative z-20 mx-auto flex h-full max-w-7xl flex-col justify-center px-4 md:px-8 pt-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="max-w-2xl"
          >
            <Badge variant="default" className="mb-4 px-2.5 py-1">
              Interactive 3D Astrophysics & Space Exploration Platform
            </Badge>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-[1.06] text-glow">
              CosmoVerse
            </h1>
            <p className="mt-3 font-display text-xl sm:text-2xl text-sky-300/95 font-medium">
              The Universe Is Yours to Explore
            </p>
            <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-slate-300/90">
              Navigate real planetary systems, bend light around supermassive black holes, propagate live satellite orbits via SGP4, and experiment with Newtonian N-body gravity in real time—all inside your browser.
            </p>
            <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-3">
              <Button size="lg" variant="cyber" onClick={() => navigate('/dashboard')}>
                <Rocket className="h-4 w-4" />
                Launch Explorer
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/solar-system')}>
                <Orbit className="h-4 w-4" />
                Explore Solar System
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 font-mono text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-sky-400" />
                Offline-ready procedural 3D
              </span>
              <span className="flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-cyan-400" />
                16 interactive modules
              </span>
              <span className="flex items-center gap-1.5">
                <Atom className="h-3.5 w-3.5 text-indigo-400" />
                Velocity Verlet physics
              </span>
            </div>
          </motion.div>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center text-slate-400/75 animate-bounce">
            <span className="font-mono text-[9px] uppercase tracking-[0.2em]">Scroll</span>
            <ChevronDown className="h-4 w-4 mt-0.5" />
          </div>
        </div>
      </section>

      {/* Interactive Feature Previews */}
      <section className="relative z-20 mx-auto max-w-7xl px-4 py-16 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="hud-label">Exploration Modules</div>
            <h2 className="mt-1 font-display text-2xl md:text-3xl font-semibold text-white">
              Built for curiosity, engineered for precision
            </h2>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/encyclopedia')}>
            Open Encyclopedia <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <button
                key={feat.title}
                type="button"
                onClick={() => navigate(feat.route)}
                className="group glass-panel glass-hover rounded-lg p-5 text-left focus-ring flex flex-col justify-between"
              >
                <div>
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-md border border-sky-400/20 bg-slate-900/70 ${feat.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-white group-hover:text-sky-200 transition-colors">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{feat.description}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] text-sky-300/80 group-hover:text-sky-200">
                  Open module <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Astronomy Facts Band */}
      <section className="border-y border-sky-400/12 bg-[#060b16]/70">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 md:px-8">
          {ASTRONOMY_FACTS.map((fact) => (
            <div key={fact.label} className="border-l-2 border-sky-400/40 pl-4">
              <div className="font-display text-2xl md:text-3xl font-bold text-sky-300 tabular-nums">{fact.stat}</div>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">{fact.label}</p>
              <p className="mt-1 font-mono text-[10px] text-slate-500">Source: {fact.source}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Space Mission Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="hud-label">Mission Archive</div>
            <h2 className="mt-1 font-display text-2xl md:text-3xl font-semibold text-white">
              Landmark journeys across space
            </h2>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/missions')}>
            View All Missions <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {featuredMissions.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => navigate(`/missions?id=${m.id}`)}
              className="glass-panel glass-hover rounded-lg p-4 text-left focus-ring flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={m.isIsro ? 'cached' : 'default'}>{m.agency}</Badge>
                  <span className="font-mono text-[10px] text-slate-400">{m.launchDate.slice(0, 4)}</span>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-white">{m.name}</h3>
                <p className="mt-1.5 text-xs text-slate-400 line-clamp-3">{m.summary}</p>
              </div>
              <div className="mt-3 border-t border-sky-400/10 pt-2 font-mono text-[10px] text-sky-300/80">
                {m.status}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-sky-400/12 bg-[#040710] py-8 px-4 md:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-display font-semibold text-slate-200">CosmoVerse</span> – Virtual Space Explorer
          </div>
          <div className="font-mono text-[10px]">
            Data references: NASA · JPL · ESA · ISRO · EHT · CelesTrak
          </div>
        </div>
      </footer>
    </div>
  );
}
