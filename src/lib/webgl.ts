export interface WebGLCapabilities {
  supported: boolean;
  version: 1 | 2 | 0;
  renderer?: string;
}

let cachedCaps: WebGLCapabilities | null = null;

export function detectWebGL(): WebGLCapabilities {
  if (cachedCaps) return cachedCaps;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { supported: false, version: 0 };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    if (gl2) {
      const ext = gl2.getExtension('WEBGL_debug_renderer_info');
      const renderer = ext ? String(gl2.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : undefined;
      cachedCaps = { supported: true, version: 2, renderer };
      return cachedCaps;
    }
    const gl1 = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (gl1) {
      cachedCaps = { supported: true, version: 1 };
      return cachedCaps;
    }
  } catch {
    // Fallback below
  }
  cachedCaps = { supported: false, version: 0 };
  return cachedCaps;
}
