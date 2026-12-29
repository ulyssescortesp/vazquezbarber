import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';

export default function LuxuryCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [isInput, setIsInput] = useState(false);
  const [ripples, setRipples] = useState([]);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Outer ring glides with silky editorial spring lag
  const ringX = useSpring(mouseX, { stiffness: 190, damping: 24, mass: 0.55 });
  const ringY = useSpring(mouseY, { stiffness: 190, damping: 24, mass: 0.55 });

  useEffect(() => {
    const isPointerFine = window.matchMedia('(pointer: fine)').matches;
    if (!isPointerFine) return;
    setEnabled(true);

    const onMove = (e) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target;
      const onInput = Boolean(target?.closest?.('input, textarea, select'));
      setIsInput(onInput);

      const clickable = Boolean(
        !onInput && target?.closest?.('a, button, [role="button"]')
      );
      setIsHovering(clickable);
    };

    const onDown = (e) => {
      setIsPressed(true);
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 520);
    };

    const onUp = () => setIsPressed(false);
    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
    };
  }, [mouseX, mouseY]);

  if (!enabled) return null;

  return (
    <>
      {/* Expanding subtle brass click ripples */}
      <AnimatePresence>
        {ripples.map((ripple) => (
          <motion.div
            key={ripple.id}
            aria-hidden="true"
            initial={{ opacity: 0.55, scale: 0.4 }}
            animate={{ opacity: 0, scale: 2.1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            style={{ left: ripple.x, top: ripple.y }}
            className="pointer-events-none fixed z-[65] -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border border-[#C88D42]"
          />
        ))}
      </AnimatePresence>

      {/* Editorial Trailing Brass Ring with VazquezBarber custom details */}
      <motion.div
        aria-hidden="true"
        style={{ x: ringX, y: ringY }}
        animate={{
          opacity: visible && !isInput ? 1 : 0,
          scale: isPressed ? 0.82 : isHovering ? 1.45 : 1,
        }}
        transition={{
          opacity: { duration: 0.2 },
          scale: { type: 'spring', stiffness: 320, damping: 24 },
        }}
        className="pointer-events-none fixed top-0 left-0 z-[70] -translate-x-1/2 -translate-y-1/2 will-change-transform"
      >
        <div
          className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-250 ${
            isHovering
              ? 'bg-[#C88D42]/14 border border-[#C88D42]'
              : 'bg-transparent border border-[#1C1917]/30'
          }`}
        >
          {/* Subtle slowly rotating dashed brass inner halo */}
          <motion.svg
            animate={{ rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
            viewBox="0 0 40 40"
            fill="none"
            className="absolute inset-0 w-full h-full"
          >
            <circle
              cx="20"
              cy="20"
              r="15"
              stroke={isHovering ? '#C88D42' : '#996523'}
              strokeWidth="0.9"
              strokeDasharray="3 6"
              strokeOpacity={isHovering ? 0.85 : 0.4}
            />
          </motion.svg>

          {/* Tiny cardinal brass notch at top of ring */}
          <span
            className={`absolute -top-[2px] w-1 h-1 rounded-full transition-colors duration-250 ${
              isHovering ? 'bg-[#C88D42]' : 'bg-[#1C1917]/50'
            }`}
          />
        </div>
      </motion.div>
    </>
  );
}
