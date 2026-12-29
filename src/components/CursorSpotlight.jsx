import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

export default function CursorSpotlight() {
  const [enabled, setEnabled] = useState(false);
  const rawX = useMotionValue(-400);
  const rawY = useMotionValue(-400);

  const smoothX = useSpring(rawX, { stiffness: 120, damping: 28, mass: 0.7 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 28, mass: 0.7 });

  useEffect(() => {
    const isPointerFine = window.matchMedia('(pointer: fine)').matches;
    if (!isPointerFine) return;
    setEnabled(true);

    const onMove = (e) => {
      rawX.set(e.clientX - 220);
      rawY.set(e.clientY - 220);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [rawX, rawY]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: smoothX, y: smoothY }}
      className="pointer-events-none fixed top-0 left-0 z-10 w-[440px] h-[440px] rounded-full opacity-55 mix-blend-multiply"
    >
      <div
        className="w-full h-full rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(209, 154, 79, 0.16) 0%, rgba(209, 154, 79, 0.05) 42%, transparent 72%)',
        }}
      />
    </motion.div>
  );
}
