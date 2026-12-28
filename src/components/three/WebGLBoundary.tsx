import { useState, type ReactNode } from 'react';
import { detectWebGL } from '@/lib/webgl';
import { ModuleBoundary, Recovery } from '@/components/layout/Recovery';

export function WebGLBoundary({children}: {children: ReactNode}) {
  const [supported, setSupported] = useState(() => detectWebGL().version === 2);
  if (!supported) return <Recovery message="WebGL 2 is unavailable. Enable hardware acceleration or try another browser. Data and calculators remain available."
    retry={() => setSupported(detectWebGL().version === 2)} />;
  return <ModuleBoundary graphics>{children}</ModuleBoundary>;
}
