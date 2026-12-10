export interface WebGLCapabilitiesInfo {
  available: boolean;
  isSoftwareGl: boolean;
}

let cachedInfo: WebGLCapabilitiesInfo | null = null;

export function detectWebGLCapabilities(): WebGLCapabilitiesInfo {
  if (cachedInfo) return cachedInfo;
  if (typeof document === 'undefined') {
    return { available: false, isSoftwareGl: true };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);

    if (!gl) {
      cachedInfo = { available: false, isSoftwareGl: true };
      return cachedInfo;
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererStr
    );

    cachedInfo = { available: true, isSoftwareGl };
    return cachedInfo;
  } catch {
    cachedInfo = { available: false, isSoftwareGl: true };
    return cachedInfo;
  }
}
