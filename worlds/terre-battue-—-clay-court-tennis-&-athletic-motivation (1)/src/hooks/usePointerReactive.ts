import { useCallback, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { computeNormalizedPointer } from '../utils/pointerMotion';

interface UsePointerReactiveOptions {
  /** Max pixel shift in X and Y */
  shift?: number;
  /** Max 3D tilt angle in degrees */
  tilt?: number;
  /** Whether to invert translation relative to pointer */
  invert?: boolean;
  /** Glow radial gradient color */
  glowColor?: string;
}

const SPRING_CONFIG = { stiffness: 260, damping: 24, mass: 0.45 };

export function usePointerReactive({
  shift = 8,
  tilt = 3,
  invert = false,
  glowColor = 'rgba(230, 240, 42, 0.14)',
}: UsePointerReactiveOptions = {}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const targetRotateX = useMotionValue(0);
  const targetRotateY = useMotionValue(0);
  const targetGlowX = useMotionValue(50);
  const targetGlowY = useMotionValue(50);
  const targetGlowOpacity = useMotionValue(0);

  const x = useSpring(targetX, SPRING_CONFIG);
  const y = useSpring(targetY, SPRING_CONFIG);
  const rotateX = useSpring(targetRotateX, SPRING_CONFIG);
  const rotateY = useSpring(targetRotateY, SPRING_CONFIG);
  const glowX = useSpring(targetGlowX, SPRING_CONFIG);
  const glowY = useSpring(targetGlowY, SPRING_CONFIG);
  const glowOpacity = useSpring(targetGlowOpacity, {
    stiffness: 220,
    damping: 26,
  });

  const spotlightBackground = useMotionTemplate`radial-gradient(360px circle at ${glowX}% ${glowY}%, ${glowColor}, transparent 70%)`;

  const updateFromClient = useCallback(
    (clientX: number, clientY: number) => {
      if (prefersReducedMotion || !ref.current) {
        return;
      }
      const rect = ref.current.getBoundingClientRect();
      const { nx, ny, percentX, percentY } = computeNormalizedPointer(
        clientX,
        clientY,
        rect
      );
      const dir = invert ? -1 : 1;

      targetX.set(nx * shift * dir);
      targetY.set(ny * shift * dir);
      targetRotateY.set(nx * tilt);
      targetRotateX.set(-ny * tilt);
      targetGlowX.set(percentX);
      targetGlowY.set(percentY);
      targetGlowOpacity.set(1);
    },
    [
      invert,
      prefersReducedMotion,
      shift,
      tilt,
      targetGlowOpacity,
      targetGlowX,
      targetGlowY,
      targetRotateX,
      targetRotateY,
      targetX,
      targetY,
    ]
  );

  const reset = useCallback(() => {
    targetX.set(0);
    targetY.set(0);
    targetRotateX.set(0);
    targetRotateY.set(0);
    targetGlowOpacity.set(0);
  }, [targetGlowOpacity, targetRotateX, targetRotateY, targetX, targetY]);

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      updateFromClient(e.clientX, e.clientY);
    },
    [updateFromClient]
  );

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      updateFromClient(e.clientX, e.clientY);
    },
    [updateFromClient]
  );

  const handlePointerLeave = useCallback(() => {
    reset();
  }, [reset]);

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType === 'touch') {
        reset();
      }
    },
    [reset]
  );

  return {
    ref,
    prefersReducedMotion,
    motionValues: { x, y, rotateX, rotateY, glowOpacity },
    spotlightBackground,
    handlers: {
      onPointerMove: handlePointerMove,
      onPointerDown: handlePointerDown,
      onPointerLeave: handlePointerLeave,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerLeave,
    },
  };
}
