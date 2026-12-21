/* Where the map was left, so switching tabs doesn't reframe it (memory only: a relaunch starts fresh; tests forget it). */
import type {Camera} from '../../../model/map.ts';

export const mapMemory: {camera: Camera | null} = {camera: null};
