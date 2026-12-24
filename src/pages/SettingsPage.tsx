import React from 'react';
import { RotateCcw, Sliders, Volume2, Accessibility, Globe2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider, Switch } from '@/components/ui/controls';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { GraphicsQuality } from '@/types/settings';

const QUALITY_OPTIONS: Array<{ id: GraphicsQuality; label: string; desc: string }> = [
  { id: 'low', label: 'Low', desc: 'Integrated GPU friendly, bloom off, lighter particle counts' },
  { id: 'medium', label: 'Medium', desc: 'Balanced visuals & smooth performance on student laptops' },
  { id: 'high', label: 'High', desc: 'Crisp resolution, mipmap bloom, rich star & asteroid counts' },
  { id: 'ultra', label: 'Ultra', desc: 'Maximum DPR, dense galaxy clouds & 96-segment planets' },
];

export default function SettingsPage() {
  const settings = useSettingsStore();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title="Settings & Preferences"
        subtitle="Customize graphics quality, simulation defaults, audio, accessibility, and units. Preferences are persisted locally."
        actions={
          <Button size="sm" variant="outline" onClick={settings.resetSettings}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset Preferences
          </Button>
        }
      />

      {/* Graphics Quality */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-sky-300" />
            Graphics Quality Preset
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {QUALITY_OPTIONS.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => settings.updateSetting('graphicsQuality', q.id)}
                className={`rounded-md border p-3 text-left transition-all ${
                  settings.graphicsQuality === q.id
                    ? 'border-sky-400 bg-sky-500/20 shadow-glow-sm'
                    : 'border-sky-400/15 bg-slate-900/50 hover:border-sky-400/40'
                }`}
              >
                <div className="font-display text-sm font-semibold text-white">{q.label}</div>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">{q.desc}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
            <div>
              <div className="flex justify-between font-mono text-xs mb-1.5">
                <span className="text-slate-300">Star Density</span>
                <span className="text-sky-300">{settings.starDensity.toFixed(2)}×</span>
              </div>
              <Slider
                label="Star density"
                min={0.25}
                max={1.5}
                step={0.05}
                value={settings.starDensity}
                onChange={(v) => settings.updateSetting('starDensity', v)}
              />
            </div>

            <div>
              <div className="flex justify-between font-mono text-xs mb-1.5">
                <span className="text-slate-300">Bloom Intensity</span>
                <span className="text-sky-300">{settings.bloomIntensity.toFixed(2)}</span>
              </div>
              <Slider
                label="Bloom intensity"
                min={0}
                max={1.5}
                step={0.05}
                value={settings.bloomIntensity}
                onChange={(v) => settings.updateSetting('bloomIntensity', v)}
              />
            </div>

            <div>
              <div className="flex justify-between font-mono text-xs mb-1.5">
                <span className="text-slate-300">Camera Sensitivity</span>
                <span className="text-sky-300">{settings.cameraSensitivity.toFixed(2)}×</span>
              </div>
              <Slider
                label="Camera sensitivity"
                min={0.3}
                max={2.0}
                step={0.05}
                value={settings.cameraSensitivity}
                onChange={(v) => settings.updateSetting('cameraSensitivity', v)}
              />
            </div>

            <div>
              <div className="flex justify-between font-mono text-xs mb-1.5">
                <span className="text-slate-300">Default Animation Speed</span>
                <span className="text-sky-300">{settings.animationSpeed.toFixed(1)}×</span>
              </div>
              <Slider
                label="Animation speed"
                min={0.1}
                max={5.0}
                step={0.1}
                value={settings.animationSpeed}
                onChange={(v) => settings.updateSetting('animationSpeed', v)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Display & Units */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-cyan-300" />
            Display, Scale & Units
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between py-1">
            <div>
              <div className="text-slate-100">Show Planet Labels</div>
              <div className="text-xs text-slate-500">Render floating identifiers inside 3D viewports</div>
            </div>
            <Switch checked={settings.showLabels} onCheckedChange={(v) => settings.updateSetting('showLabels', v)} label="Show planet labels" />
          </div>
          <div className="flex items-center justify-between py-1">
            <div>
              <div className="text-slate-100">Show Orbital Paths</div>
              <div className="text-xs text-slate-500">Draw Keplerian ellipses in the Solar System view</div>
            </div>
            <Switch checked={settings.showOrbits} onCheckedChange={(v) => settings.updateSetting('showOrbits', v)} label="Show orbital paths" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 py-1 border-t border-sky-400/10 pt-3">
            <div>
              <div className="text-slate-100">Solar System Scale Mode</div>
              <div className="text-xs text-slate-500">Educational exaggerates sizes for usability; realistic widens spacing</div>
            </div>
            <div className="flex rounded-md border border-sky-400/20 overflow-hidden text-xs font-mono">
              <button
                type="button"
                onClick={() => settings.updateSetting('scaleMode', 'educational')}
                className={`px-3 py-1 ${settings.scaleMode === 'educational' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'}`}
              >
                Educational
              </button>
              <button
                type="button"
                onClick={() => settings.updateSetting('scaleMode', 'realistic')}
                className={`px-3 py-1 ${settings.scaleMode === 'realistic' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'}`}
              >
                Realistic
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 py-1">
            <div>
              <div className="text-slate-100">Measurement Units</div>
              <div className="text-xs text-slate-500">Switch between SI metric (km, °C, kg) and imperial (mi, °F, lb)</div>
            </div>
            <div className="flex rounded-md border border-sky-400/20 overflow-hidden text-xs font-mono">
              <button
                type="button"
                onClick={() => settings.updateSetting('unitSystem', 'metric')}
                className={`px-3 py-1 ${settings.unitSystem === 'metric' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'}`}
              >
                Metric
              </button>
              <button
                type="button"
                onClick={() => settings.updateSetting('unitSystem', 'imperial')}
                className={`px-3 py-1 ${settings.unitSystem === 'imperial' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'}`}
              >
                Imperial
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 py-1">
            <div>
              <div className="text-slate-100">Learning Mode</div>
              <div className="text-xs text-slate-500">Tailors explanation depth inside learning modules</div>
            </div>
            <div className="flex rounded-md border border-sky-400/20 overflow-hidden text-xs font-mono">
              <button
                type="button"
                onClick={() => settings.updateSetting('learningMode', 'beginner')}
                className={`px-3 py-1 ${settings.learningMode === 'beginner' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'}`}
              >
                Beginner
              </button>
              <button
                type="button"
                onClick={() => settings.updateSetting('learningMode', 'advanced')}
                className={`px-3 py-1 ${settings.learningMode === 'advanced' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'}`}
              >
                Advanced
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audio & Accessibility */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Accessibility className="h-4 w-4 text-emerald-300" />
            Audio & Accessibility
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-slate-400" />
              <div>
                <div className="text-slate-100">UI Sound Effects</div>
                <div className="text-xs text-slate-500">Subtle synthesized feedback when selecting celestial objects</div>
              </div>
            </div>
            <Switch checked={settings.soundEffects} onCheckedChange={(v) => settings.updateSetting('soundEffects', v)} label="UI sound effects" />
          </div>
          <div className="flex items-center justify-between py-1">
            <div>
              <div className="text-slate-100">Deep-Space Ambient Audio</div>
              <div className="text-xs text-slate-500">Low-frequency Web Audio atmospheric drone</div>
            </div>
            <Switch checked={settings.backgroundAudio} onCheckedChange={(v) => settings.updateSetting('backgroundAudio', v)} label="Background audio" />
          </div>
          <div className="flex items-center justify-between py-1">
            <div>
              <div className="text-slate-100">Reduced Motion Mode</div>
              <div className="text-xs text-slate-500">Minimizes camera rotation, auto-spin, and CSS transitions</div>
            </div>
            <Switch checked={settings.reducedMotion} onCheckedChange={(v) => settings.updateSetting('reducedMotion', v)} label="Reduced motion" />
          </div>
          <div className="flex items-center justify-between py-1">
            <div>
              <div className="text-slate-100">FPS & Frame-Time Monitor</div>
              <div className="text-xs text-slate-500">Displays live requestAnimationFrame performance telemetry in the top bar</div>
            </div>
            <Switch checked={settings.showFpsMonitor} onCheckedChange={(v) => settings.updateSetting('showFpsMonitor', v)} label="FPS monitor" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
