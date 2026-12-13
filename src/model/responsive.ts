import type { Breakpoints, Viewport } from './types';

/** Which layout a page of this width shows, given the project's breakpoints. */
export function resolveViewport(width: number, breakpoints: Breakpoints): Viewport {
  if (width <= breakpoints.mobile) return 'mobile';
  if (width <= breakpoints.tablet) return 'tablet';
  return 'desktop';
}

export const MIN_PREVIEW_WIDTH = 320;
export const MAX_PREVIEW_WIDTH = 1600;
