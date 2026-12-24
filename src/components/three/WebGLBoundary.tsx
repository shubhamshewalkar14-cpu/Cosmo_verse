import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { detectWebGL } from '@/lib/webgl';

interface State {
  hasError: boolean;
  message: string;
}

export class WebGLBoundary extends React.Component<{ children: React.ReactNode; fallbackTitle?: string }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || '3D rendering error' };
  }

  componentDidCatch(): void {
    // Error handled via fallback UI
  }

  render() {
    const caps = detectWebGL();
    if (!caps.supported || this.state.hasError) {
      return (
        <div className="flex h-full min-h-[260px] w-full flex-col items-center justify-center rounded-lg border border-sky-400/20 bg-midnight/90 p-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10 text-amber-300">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h3 className="mt-3 font-display text-base font-semibold text-slate-100">
            {this.props.fallbackTitle || '3D WebGL Viewport Unavailable'}
          </h3>
          <p className="mt-1.5 max-w-md text-xs text-slate-400">
            {!caps.supported
              ? 'Your browser or GPU driver does not currently expose WebGL rendering. All scientific data panels, calculators, encyclopedia entries, and AI features remain fully usable.'
              : `A graphics context error occurred: ${this.state.message}. Try lowering Graphics Quality in Settings.`}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
