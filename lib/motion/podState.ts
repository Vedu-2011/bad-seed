import { REST, type PodPose } from "@/components/three/pod-pose";

/** One plain object between the scroll timelines (they write) and the 3D render loop (it reads). No React state. */
export const podState: { hero: PodPose; pin: PodPose; fall: number } = {
  hero: { ...REST },
  pin: { ...REST },
  fall: 0, // the bad seed's trip from the hero pod down to its spot on the next screen: 0 in the pod, 1 landed
};

export function resetPodState(): void {
  Object.assign(podState.hero, REST);
  Object.assign(podState.pin, REST);
  podState.fall = 0;
}

/** Fired when the load timeline is over (or skipped), so the 3D scene can start without janking it. */
export const INTRO_DONE_EVENT = "bs:intro-done";
/** On <html> once the live pod has drawn its first frame; CSS then hides the still pictures. */
export const POD_LIVE_CLASS = "pod-live";
export const WIDE_QUERY = "(min-width: 768px)";
export const PIN_QUERY = "(min-width: 1024px) and (min-height: 620px)";
