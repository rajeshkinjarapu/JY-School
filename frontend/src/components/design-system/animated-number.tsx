import React, { useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';
import { cn } from '../../lib/utils';

export interface AnimatedNumberProps {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  format?: (val: number) => string;
}

/**
 * Vite 8 / React 19 safe animated counter powered natively by framer-motion.
 * Always use this instead of react-countup (which throws React error #130 in production).
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  duration = 0.65,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
  format,
}) => {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const currentRef = useRef<number>(safeTarget);
  const [display, setDisplay] = useState<number>(safeTarget);

  useEffect(() => {
    const controls = animate(currentRef.current, safeTarget, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        currentRef.current = latest;
        setDisplay(latest);
      },
    });
    return () => controls.stop();
  }, [safeTarget, duration]);

  const formatted = format
    ? format(display)
    : display.toLocaleString('en-IN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });

  return (
    <span className={cn('ds-tabular', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};
