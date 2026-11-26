export interface PointerRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface NormalizedPointer {
  /** Normalized horizontal offset in [-1, 1] from element center */
  nx: number;
  /** Normalized vertical offset in [-1, 1] from element center */
  ny: number;
  /** Percentage X in [0, 100] for spotlight gradients */
  percentX: number;
  /** Percentage Y in [0, 100] for spotlight gradients */
  percentY: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeNormalizedPointer(
  clientX: number,
  clientY: number,
  rect: PointerRect
): NormalizedPointer {
  if (rect.width <= 0 || rect.height <= 0) {
    return { nx: 0, ny: 0, percentX: 50, percentY: 50 };
  }

  const relX = (clientX - rect.left) / rect.width;
  const relY = (clientY - rect.top) / rect.height;

  const clampedRelX = clamp(relX, 0, 1);
  const clampedRelY = clamp(relY, 0, 1);

  return {
    nx: Number(((clampedRelX - 0.5) * 2).toFixed(4)),
    ny: Number(((clampedRelY - 0.5) * 2).toFixed(4)),
    percentX: Number((clampedRelX * 100).toFixed(2)),
    percentY: Number((clampedRelY * 100).toFixed(2)),
  };
}

export function computeSwipeDirection(
  deltaX: number,
  deltaY: number,
  threshold = 42
): 1 | -1 | 0 {
  if (Math.abs(deltaX) < threshold) {
    return 0;
  }
  if (Math.abs(deltaX) <= Math.abs(deltaY)) {
    return 0;
  }
  // Swiping left (negative deltaX) advances to the next slide (+1)
  return deltaX < 0 ? 1 : -1;
}
