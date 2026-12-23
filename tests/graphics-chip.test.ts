import { describe, expect, it, vi } from "vitest";
import { hasGraphicsChip } from "../components/motion/graphicsChip";

// Job ck2 100: without a graphics chip the live pod took about 0.7 s a frame and the first click on the page waited 6 s.
const canvas = (name: string, loseContext = vi.fn()) => () =>
  ({ getContext: () => ({ RENDERER: 1, getParameter: () => name, getExtension: (e: string) => (e === "WEBGL_lose_context" ? { loseContext } : { UNMASKED_RENDERER_WEBGL: 2 }) }) }) as never;

describe("the live 3D pod only runs on a graphics chip", () => {
  it("no 3D at all: still picture", () => {
    const getContext = vi.fn(() => null);
    expect(hasGraphicsChip(() => ({ getContext }) as never)).toBe(false);
    expect(getContext).toHaveBeenCalledWith("webgl2", { failIfMajorPerformanceCaveat: true });
  });
  it.each(["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)", "llvmpipe (LLVM 15.0.7, 256 bits)", "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)", "Apple Software Renderer"])("drawn on the processor: still picture (%s)", (name) => {
    expect(hasGraphicsChip(canvas(name))).toBe(false);
  });
  it.each(["ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)", "ANGLE (Intel, Intel(R) UHD Graphics Direct3D11)", "Adreno (TM) 740"])("a real chip: live pod, and the test canvas is handed back (%s)", (name) => {
    const lose = vi.fn();
    expect(hasGraphicsChip(canvas(name, lose))).toBe(true);
    expect(lose).toHaveBeenCalledOnce();
  });
});
