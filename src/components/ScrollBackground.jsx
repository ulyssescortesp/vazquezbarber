import { motion, useScroll, useTransform, useSpring } from 'framer-motion';

export default function ScrollBackground() {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 70,
    damping: 26,
    mass: 0.8,
  });

  // Gentle sunlit background tone shift across sections
  const bgColor = useTransform(
    smoothProgress,
    [0, 0.32, 0.62, 1],
    ['#FAF7F2', '#F5EDE0', '#FAF6EF', '#EFE6D7']
  );

  // Opposite-direction slow parallax sunlight orbs
  const orbTopY = useTransform(smoothProgress, [0, 1], ['0%', '45%']);
  const orbTopX = useTransform(smoothProgress, [0, 1], ['0%', '-18%']);

  const orbBottomY = useTransform(smoothProgress, [0, 1], ['0%', '-35%']);
  const orbBottomX = useTransform(smoothProgress, [0, 1], ['0%', '20%']);

  // Subtle rotating architectural brass ring watermark
  const ringRotate = useTransform(smoothProgress, [0, 1], [0, 32]);
  const ringY = useTransform(smoothProgress, [0, 1], ['4%', '-14%']);
  const ringScale = useTransform(smoothProgress, [0, 0.5, 1], [0.96, 1.06, 1]);

  return (
    <motion.div
      aria-hidden="true"
      style={{ backgroundColor: bgColor }}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Top sunlit warm orb */}
      <motion.div
        style={{ y: orbTopY, x: orbTopX }}
        className="absolute -top-36 -right-24 w-[580px] h-[580px] rounded-full bg-[#E5C79E]/40 blur-[130px] will-change-transform"
      />

      {/* Lower warm amber orb */}
      <motion.div
        style={{ y: orbBottomY, x: orbBottomX }}
        className="absolute bottom-[-180px] -left-28 w-[520px] h-[520px] rounded-full bg-[#DFB984]/30 blur-[125px] will-change-transform"
      />

      {/* Oversized subtle editorial crest / brass rings drifting slowly on scroll */}
      <motion.div
        style={{ rotate: ringRotate, y: ringY, scale: ringScale }}
        className="absolute top-[18%] right-[-140px] sm:right-[-80px] w-[520px] h-[520px] opacity-[0.06] will-change-transform"
      >
        <svg viewBox="0 0 400 400" fill="none" className="w-full h-full text-[#8C5B20]">
          <circle cx="200" cy="200" r="188" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 10" />
          <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="1" />
          <circle cx="200" cy="200" r="110" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 8" />
          {/* Subtle bearded silhouette watermark in the center */}
          <path
            d="M150 185C148 148 172 120 206 120C238 120 258 138 260 168C261 180 258 190 254 196C248 178 238 166 220 162C202 158 182 166 168 164C156 162 152 174 150 185Z"
            fill="currentColor"
          />
          <path
            d="M154 205C154 205 162 224 178 231C187 235 196 236 204 236C212 236 221 235 230 231C246 224 254 205 254 205C258 220 256 246 245 264C234 282 218 294 204 294C190 294 174 282 163 264C152 246 150 220 154 205Z"
            fill="currentColor"
          />
        </svg>
      </motion.div>
    </motion.div>
  );
}
