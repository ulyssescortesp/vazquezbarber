import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';

export default function BarberCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const smoothX = useSpring(rawX, { stiffness: 320, damping: 28, mass: 0.45 });
  const smoothY = useSpring(rawY, { stiffness: 320, damping: 28, mass: 0.45 });

  useEffect(() => {
    const isPointerFine = window.matchMedia('(pointer: fine)').matches;
    if (!isPointerFine) return;
    setEnabled(true);

    const onMove = (e) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      if (!visible) setVisible(true);

      const target = e.target;
      const clickable = target?.closest?.(
        'a, button, input, select, textarea, [role="button"], [data-cursor="barber"]'
      );
      setIsInteractive(Boolean(clickable));
    };

    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
    };
  }, [rawX, rawY, visible]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: smoothX, y: smoothY }}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.2 }}
      className="pointer-events-none fixed top-0 left-0 z-[70] -translate-x-1/2 -translate-y-1/2"
    >
      {/* Offset slightly to bottom-right of pointer tip so clicking is effortless */}
      <motion.div
        animate={{
          scale: isInteractive ? 1.15 : 1,
          x: 20,
          y: 22,
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className={`w-9 h-9 rounded-full flex items-center justify-center shadow-lg border backdrop-blur-md transition-colors duration-300 ${
          isInteractive
            ? 'bg-[#1C1917] border-[#C88D42] shadow-[#C88D42]/30'
            : 'bg-white/90 border-[#E2D6C3] shadow-[#1C1917]/15'
        }`}
      >
        <AnimatePresence mode="wait">
          {isInteractive ? (
            /* Hover State: Mini Classic Barber Pole */
            <motion.div
              key="pole"
              initial={{ opacity: 0, rotate: -25, scale: 0.6 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 25, scale: 0.6 }}
              transition={{ duration: 0.22 }}
              className="flex flex-col items-center justify-center"
            >
              <div className="w-2.5 h-0.5 rounded-full bg-[#E5B873] mb-[1px]" />
              <div className="w-2 h-4 rounded-sm barber-ribbon border border-white/40" />
              <div className="w-2.5 h-0.5 rounded-full bg-[#E5B873] mt-[1px]" />
            </motion.div>
          ) : (
            /* Normal State: Classic Gentleman Mustache */
            <motion.svg
              key="mustache"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.22 }}
              viewBox="0 0 36 18"
              fill="none"
              className="w-5 h-5 text-[#1C1917]"
            >
              <path
                d="M18 9.8C15.5 6.4 10.6 5.6 7.5 8.2C5.7 9.7 4.2 10.4 2.5 9.6C3.1 12.7 6.3 14.5 10.1 13.7C13.2 13.1 16 11.7 18 10.6C20 11.7 22.8 13.1 25.9 13.7C29.7 14.5 32.9 12.7 33.5 9.6C31.8 10.4 30.3 9.7 28.5 8.2C25.4 5.6 20.5 6.4 18 9.8Z"
                fill="currentColor"
              />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
