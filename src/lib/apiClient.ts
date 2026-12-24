import type { ApodResponse, BackendHealth, ChatMessage } from '@/types/api';
import type { NeoRecord, SpaceNewsItem } from '@/types/astronomy';
import { tleEpochMs } from '@/lib/tle';
import type { SatelliteRecord } from '@/types/satellite';
import { BUNDLED_NEO_RECORDS, BUNDLED_NEWS_ITEMS } from '@/data/events';
import { BUNDLED_SATELLITES } from '@/data/satellites';
import { SOLAR_SYSTEM_DATA } from '@/data/planets';
import { BLACK_HOLE_PRESETS } from '@/data/blackHoles';
import { SPACE_MISSIONS } from '@/data/missions';
import { GALAXIES_DATA } from '@/data/galaxies';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

async function fetchWithTimeout<T>(url: string, options: RequestInit = {}, timeoutMs = 3500): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  try {
    const data = await fetchWithTimeout<{
      status: string;
      service: string;
      gemini_configured: boolean;
      nasa_configured: boolean;
      database_connected: boolean;
      timestamp: string;
    }>(`${API_BASE}/api/health`, {}, 2000);
    if (data.status !== 'ok') return { status: 'offline' };
    return {
      status: 'ok',
      service: data.service,
      geminiConfigured: data.gemini_configured,
      nasaConfigured: data.nasa_configured,
      databaseConnected: data.database_connected,
      timestamp: data.timestamp,
    };
  } catch {
    return { status: 'offline' };
  }
}

export async function fetchApod(): Promise<ApodResponse> {
  try {
    return await fetchWithTimeout<ApodResponse>(`${API_BASE}/api/nasa/apod`, {}, 4500);
  } catch {
    return {
      title: 'Offline Mode – NASA APOD Unavailable',
      explanation:
        'Live NASA Astronomy Picture of the Day requires the CosmoVerse FastAPI backend to connect to NASA’s public APOD API. Start the backend and configure NASA_API_KEY (or DEMO_KEY) to display today’s featured astronomical image. Meanwhile, all 3D simulations and curated astronomy datasets remain fully functional.',
      date: 'Offline Reference',
      url: '',
      media_type: 'image',
      provenance: 'OFFLINE',
      source: 'Offline Fallback (No external image fabricated)',
      fetched_at: new Date().toISOString(),
    };
  }
}

export async function fetchNeoData(): Promise<{ items: NeoRecord[]; provenance: 'LIVE' | 'CACHED' | 'HISTORICAL' | 'OFFLINE'; source: string }> {
  try {
    const data = await fetchWithTimeout<{ items: NeoRecord[]; provenance: 'LIVE' | 'CACHED' | 'OFFLINE'; source: string }>(
      `${API_BASE}/api/nasa/neo`,
      {},
      4500
    );
    if (Array.isArray(data.items) && data.items.length > 0) {
      return data;
    }
    throw new Error('Empty NEO response');
  } catch {
    return {
      items: BUNDLED_NEO_RECORDS,
      provenance: 'OFFLINE',
      source: 'Bundled NASA/JPL CNEOS Reference (Offline)',
    };
  }
}

interface SatelliteFeed {
  items: SatelliteRecord[];
  provenance: 'LIVE' | 'CACHED' | 'OFFLINE';
  source: string;
}

export async function fetchSatellites(): Promise<SatelliteFeed> {
  try {
    const data = await fetchWithTimeout<SatelliteFeed>(`${API_BASE}/api/satellites`, {}, 4500);
    if (!['LIVE', 'CACHED'].includes(data.provenance)) throw new Error('No remote data');
    const items = data.items.filter(s => s.id && s.name && s.noradId &&
      s.tleLine2.startsWith('2 ') && Number.isFinite(tleEpochMs(s.tleLine1)))
      .map(s => ({ ...s, epochIso: new Date(tleEpochMs(s.tleLine1)).toISOString() }));
    if (items.length) return { ...data, items };
  } catch {
    // Prefer the full local catalog when the service has no usable elements.
  }
  return { items: BUNDLED_SATELLITES, provenance: 'OFFLINE', source: 'Bundled demonstration elements' };
}

export async function fetchSpaceNews(): Promise<SpaceNewsItem[]> {
  return BUNDLED_NEWS_ITEMS;
}

/**
 * Local deterministic astronomy knowledge assistant used when Gemini backend
 * is offline or GEMINI_API_KEY is not configured.
 */
function generateOfflineAnswer(prompt: string, contextLabel?: string): string {
  const q = prompt.toLowerCase();

  // Check if asking for a quiz
  if (q.includes('quiz') || q.includes('test me')) {
    return `Here is a quick CosmoVerse Astronomy Challenge:\n\n1. **Which planet rotates backward (retrograde) relative to most planets?**\n   *(Hint: It’s also the hottest planet.)*\n2. **What point in space does JWST orbit?**\n   *(Hint: It’s ~1.5 million km away from Earth opposite the Sun.)*\n3. **What is the event horizon radius formula for a Schwarzschild black hole?**\n\nReply with your answers or head to the **Encyclopedia & Quiz** section for interactive scored quizzes!`;
  }

  // Check if asking for a physics experiment
  if (q.includes('experiment') || q.includes('sandbox') || q.includes('slingshot') || q.includes('three-body')) {
    return `Try these three experiments in the **Gravity Sandbox**:\n\n• **Gravitational Slingshot**: Load the *Gravitational Slingshot* preset and watch the probe steal momentum behind the moving giant planet.\n• **Chaos Sensitivity**: Load the *Three-Body Problem*, pause, and nudge one star’s velocity by 0.1—notice how rapidly the trajectories diverge.\n• **Energy Conservation Check**: Watch the *Energy Drift* telemetry while comparing low vs. high substeps in Velocity Verlet integration.`;
  }

  // Check specific planets / Sun / Pluto
  const matchedBody = SOLAR_SYSTEM_DATA.find((b) => q.includes(b.id) || q.includes(b.name.toLowerCase()));
  if (matchedBody) {
    const gases = matchedBody.atmosphere.map((g) => `${g.name} (${g.percentage}%)`).join(', ');
    return `**${matchedBody.name}** — *${matchedBody.subtitle}*\n\n${matchedBody.description}\n\n• **Diameter**: ${matchedBody.diameterKm.toLocaleString()} km\n• **Surface Gravity**: ${matchedBody.surfaceGravityMs2} m/s²\n• **Mean Temperature**: ${matchedBody.meanTempC} °C\n• **Distance from Sun**: ${matchedBody.distanceAU} AU (${matchedBody.distanceMillionKm}M km)\n• **Known Moons**: ${matchedBody.knownMoons} *(${matchedBody.moonsSourceDate})*\n• **Composition**: ${gases}\n\n**Fact**: ${matchedBody.facts[0]}\n\n*Source: ${matchedBody.source} (Offline Knowledge Mode)*`;
  }

  // Check black holes
  if (q.includes('black hole') || q.includes('sagittarius') || q.includes('m87') || q.includes('schwarzschild') || q.includes('horizon') || q.includes('dilation')) {
    const bh = BLACK_HOLE_PRESETS.find((b) => q.includes(b.name.toLowerCase()) || q.includes(b.id.replace('-star', ''))) || BLACK_HOLE_PRESETS[0];
    return `**Black Holes & ${bh.name}**\n\nA black hole forms when mass is compressed inside its **Schwarzschild radius**:\n\`r_s = 2GM / c²\`\n\nAt the **event horizon**, escape velocity reaches the speed of light. Matter spiraling inward forms a superheated **accretion disk**, while extreme spacetime curvature bends background starlight (**gravitational lensing**) and slows clocks near the horizon (**gravitational time dilation**).\n\n• **Example (${bh.name})**: ${bh.massDisplay} in ${bh.hostGalaxy} — ${bh.description}\n\n*Note: Explore the interactive Black Hole Simulator for a live Schwarzschild radius calculator. (Offline Knowledge Mode)*`;
  }

  // Check galaxies
  if (q.includes('galaxy') || q.includes('milky way') || q.includes('andromeda') || q.includes('sombrero') || q.includes('whirlpool')) {
    const g = GALAXIES_DATA.find((item) => q.includes(item.name.toLowerCase())) || GALAXIES_DATA[0];
    return `**${g.name} Galaxy (${g.catalogId})**\n\nClassification: *${g.classification}*\n\n${g.description}\n\n• **Diameter**: ~${g.diameterLy.toLocaleString()} light-years\n• **Estimated Stars**: ${g.estimatedStars}\n• **Distance**: ${g.distanceMLy === 0 ? 'Home Galaxy' : `${g.distanceMLy} million light-years`}\n\n*Open the Galaxy Explorer to inspect procedural spiral arm models. (Offline Knowledge Mode)*`;
  }

  // Check space missions & ISRO
  if (q.includes('mission') || q.includes('isro') || q.includes('chandrayaan') || q.includes('mangalyaan') || q.includes('aditya') || q.includes('jwst') || q.includes('webb') || q.includes('apollo') || q.includes('voyager')) {
    const m = SPACE_MISSIONS.find((item) => q.includes(item.name.toLowerCase()) || q.includes(item.id.replace('-', ' ')) || q.includes(item.id));
    if (m) {
      return `**${m.name}** (${m.agency})\n\n• **Launch**: ${m.launchDate}\n• **Destination**: ${m.destination}\n• **Status**: ${m.status} *(${m.statusSourceDate})*\n\n${m.summary}\n\n**Key Achievement**: ${m.achievements[0]}\n\n*Source: ${m.source} (Offline Knowledge Mode)*`;
    }
    return `CosmoVerse tracks major missions including **Apollo 11**, **Voyager 1 & 2**, **JWST**, **Hubble**, **Perseverance**, **Parker Solar Probe**, **Artemis**, and ISRO’s landmark programs (**Chandrayaan-1**, **Mangalyaan**, **Chandrayaan-3**, **Aditya-L1**). Open **Space Missions** to inspect 3D trajectories and milestones.`;
  }

  // Orbital mechanics
  if (q.includes('orbit') || q.includes('gravity') || q.includes('kepler') || q.includes('verlet') || q.includes('newton')) {
    return `**Newtonian Gravity & Orbital Mechanics**\n\nNewton’s law of universal gravitation gives:\n\`F = G · m₁ · m₂ / r²\`\n\nIn a stable orbit, an object’s tangential speed matches the pull of gravity so it continuously falls *around* the central body. CosmoVerse’s Gravity Sandbox uses **Velocity Verlet (symplectic) integration** inside a Web Worker so total energy (kinetic + gravitational potential) remains well-conserved over thousands of timesteps.\n\n*Offline Knowledge Mode*`;
  }

  // Compare two planets
  if (q.includes('compare')) {
    const found = SOLAR_SYSTEM_DATA.filter((b) => q.includes(b.name.toLowerCase()));
    if (found.length >= 2) {
      const [a, b] = found;
      return `**Comparison: ${a.name} vs ${b.name}**\n\n• **Diameter**: ${a.diameterKm.toLocaleString()} km vs ${b.diameterKm.toLocaleString()} km\n• **Surface Gravity**: ${a.surfaceGravityMs2} m/s² vs ${b.surfaceGravityMs2} m/s²\n• **Mean Temp**: ${a.meanTempC} °C vs ${b.meanTempC} °C\n• **Distance from Sun**: ${a.distanceAU} AU vs ${b.distanceAU} AU\n• **Orbital Period**: ${a.orbitalPeriodDays} days vs ${b.orbitalPeriodDays} days\n\nTry the visual side-by-side tool in **Planet Explorer**! *(Offline Knowledge Mode)*`;
    }
  }

  const ctx = contextLabel ? ` (currently exploring **${contextLabel}**)` : '';
  return `I’m running in **Offline Knowledge Mode**${ctx} because the FastAPI Gemini backend is not currently connected.\n\nYou can still ask me about:\n• Any planet or dwarf planet (e.g., *"Tell me about Saturn"* or *"Compare Earth and Mars"*)\n• Black holes (*"Explain Schwarzschild radius and M87*"*)\n• Galaxies (*"How big is Andromeda?"*)\n• Missions including ISRO (*"Tell me about Chandrayaan-3 and Aditya-L1"*)\n• Orbital mechanics & Gravity Sandbox experiments\n• Quick astronomy quizzes (*"Give me a quiz"*)\n\nConnect the FastAPI backend with \`GEMINI_API_KEY\` set in \`backend/.env\` to enable full live Gemini responses.`;
}

export async function sendAssistantMessage(
  prompt: string,
  history: ChatMessage[],
  contextLabel?: string
): Promise<{ reply: string; source: 'gemini' | 'offline-knowledge' }> {
  try {
    const data = await fetchWithTimeout<{ reply: string; source: 'gemini' | 'offline-knowledge' }>(
      `${API_BASE}/api/assistant/chat`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          context: contextLabel || '',
          history: history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      },
      12000
    );
    if (data && data.reply) {
      return data;
    }
    throw new Error('Invalid assistant response');
  } catch {
    return {
      reply: generateOfflineAnswer(prompt, contextLabel),
      source: 'offline-knowledge',
    };
  }
}
