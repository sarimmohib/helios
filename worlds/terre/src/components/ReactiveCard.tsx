import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { usePointerReactive } from '../hooks/usePointerReactive';

interface ReactiveCardProps {
  children: ReactNode;
  className?: string;
  shift?: number;
  tilt?: number;
  glowColor?: string;
  as?: 'div' | 'article';
}

export function ReactiveCard({
  children,
  className = '',
  shift = 6,
  tilt = 2.5,
  glowColor = 'rgba(184, 68, 33, 0.10)',
  as = 'div',
}: ReactiveCardProps) {
  const {
    ref,
    prefersReducedMotion,
    motionValues,
    spotlightBackground,
    handlers,
  } = usePointerReactive({ shift, tilt, glowColor });

  const MotionTag = as === 'article' ? motion.article : motion.div;

  return (
    <MotionTag
      ref={ref}
      {...handlers}
      style={
        prefersReducedMotion
          ? undefined
          : {
              x: motionValues.x,
              y: motionValues.y,
              rotateX: motionValues.rotateX,
              rotateY: motionValues.rotateY,
              transformPerspective: 900,
            }
      }
      className={`relative overflow-hidden will-change-transform ${className}`}
    >
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          style={{
            background: spotlightBackground,
            opacity: motionValues.glowOpacity,
          }}
          className="pointer-events-none absolute inset-0 z-0"
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </MotionTag>
  );
}
