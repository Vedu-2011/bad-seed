/** What the scroll timelines change on the pod. The render loop only reads it. (No three.js import in this file.) */
export interface PodPose {
  open: number; // 0 shut .. 1 wide open
  turn: number; // extra roll around the long axis, in radians
  eject: number; // the bad seed: 0 in its seat, 1 thrown clear of the pod
  swap: number; // the replacement seed: 0 far above, 1 in the empty seat
}
/** The pose of the still image too, so the live pod can take its place without a jump. */
export const REST: Readonly<PodPose> = { open: 0.72, turn: 0, eject: 0, swap: 0 };
