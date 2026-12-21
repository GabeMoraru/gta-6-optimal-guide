/* Where the map was left, so switching tabs doesn't reframe it (memory only: a relaunch starts fresh; tests forget it).
   `upNextStepId` is the Up next the map last opened on: when it has changed, the map flies to the new one. */
import type {Camera} from '../../../model/map.ts';

export const mapMemory: {camera: Camera | null; upNextStepId: string | null} = {
  camera: null,
  upNextStepId: null,
};
