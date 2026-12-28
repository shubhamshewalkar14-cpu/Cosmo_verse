import { Component, useState, lazy, Suspense, type ReactNode, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { LoadingScreen } from './LoadingScreen';

// React.lazy caches rejected imports. Discard the failed wrapper before a manual retry.
export function loadModule(load: () => Promise<{default: ComponentType}>, label = "Loading module…") {
  return function Deferred() {
    // Keep the lazy instance above its Suspense boundary. Recreate only on
    // remount, never during React's render retries of the same failed import.
    const [Module] = useState(() => lazy(load));
    return <Suspense fallback={<LoadingScreen label={label} />}><Module /></Suspense>;
  };
}

export function Recovery({message, retry}: {message: string; retry: () => void}) {
  return <section role="alert" className="relative z-30 grid h-full min-h-60 place-items-center overflow-auto bg-void/95 p-4 text-slate-100">
    <div className="max-w-md space-y-4">
      <p className="hud-label">CosmoVerse · Recovery</p>
      <h2 className="font-display text-xl">This view couldn’t load</h2>
      <p className="text-sm text-slate-300">{message}</p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button className="focus-ring rounded bg-cyan-300 px-4 py-2 text-slate-950" onClick={retry}>Retry</button>
        <button className="focus-ring rounded border border-sky-400/40 px-3 py-2" onClick={() => location.reload()}>Reload Module</button>
        <Link className="focus-ring text-sky-300" to="/dashboard">Return to Mission Control</Link>
      </div>
    </div>
  </section>;
}

export class ModuleBoundary extends Component<{children: ReactNode; graphics?: boolean}> {
  state = {message: ''};
  static getDerivedStateFromError(error: unknown) {
    const message = String(error);
    if (/chunk|import|module|network|fetch|loading css/i.test(message) || !navigator.onLine) {
      return {message: 'A required file was unavailable. Check your connection and retry. After an update, reload the module to get the latest version.'};
    }
    return {message: /webgl|context|graphics/i.test(message)
      ? 'The graphics renderer stopped. Check WebGL support or lower graphics quality in Settings.'
      : 'The module stopped rendering. Retry this view or return to Mission Control.'};
  }
  render() {
    if (!this.state.message) return this.props.children;
    return <Recovery message={this.props.graphics ? 'The 3D view could not start. Check WebGL support, assets and connection, or lower graphics quality in Settings.' : this.state.message}
      retry={() => this.setState({message:''})} />;
  }
}

export function RouteView({children}: {children: ReactNode}) {
  return <ModuleBoundary><Suspense fallback={<LoadingScreen label="Opening module…" />}>{children}</Suspense></ModuleBoundary>;
}
