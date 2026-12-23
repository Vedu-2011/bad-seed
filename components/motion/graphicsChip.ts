/** Names browsers give to 3D drawn on the processor: Chrome, Linux, Windows, old Macs. */
const DRAWN_BY_PROCESSOR = /swiftshader|llvmpipe|softpipe|basic render|software/i;

/**
 * True when the browser can draw 3D on a graphics chip. Without one (a virtual machine, a locked-down school laptop) it draws
 * on the processor: every frame of the pod takes over half a second there and clicks wait behind it, so the page keeps the still picture.
 */
export function hasGraphicsChip(makeCanvas: () => Pick<HTMLCanvasElement, "getContext"> = () => document.createElement("canvas")): boolean {
  const gl = makeCanvas().getContext("webgl2", { failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null;
  if (!gl) return false;
  // Chrome says yes to the option above even when it draws on the processor, so its name is checked too
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext(); // browsers allow only a few of these at once
  return !DRAWN_BY_PROCESSOR.test(name);
}
