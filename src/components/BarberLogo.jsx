export default function BarberLogo({ className = 'w-11 h-11' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Warm cream circular medallion with crisp espresso & brass rings */}
      <circle cx="32" cy="32" r="30" fill="#FAF7F2" stroke="#1C1917" strokeWidth="2.2" />
      <circle
        cx="32"
        cy="32"
        r="25.5"
        stroke="#C88D42"
        strokeWidth="1.2"
        strokeDasharray="2.5 3"
      />

      {/* Subtle brass crown / 3-point heritage star at top */}
      <path
        d="M32 11.5L33.4 14.3L36.5 14.7L34.2 16.8L34.8 19.8L32 18.3L29.2 19.8L29.8 16.8L27.5 14.7L30.6 14.3L32 11.5Z"
        fill="#C88D42"
      />

      {/* Interlocking Editorial VB Monogram */}
      <text
        x="32"
        y="38.5"
        textAnchor="middle"
        fill="#1C1917"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontWeight="700"
        fontSize="23"
        letterSpacing="-0.5"
      >
        VB
      </text>

      {/* Classic Sculpted Gentleman Mustache Underline */}
      <path
        d="M32 45.4C29.8 42.6 25.5 42.1 22.8 44.3C21.3 45.5 20.1 46 18.7 45.4C19.3 48 22 49.4 25.2 48.7C27.9 48.1 30.3 46.9 32 46C33.7 46.9 36.1 48.1 38.8 48.7C42 49.4 44.7 48 45.3 45.4C43.9 46 42.7 45.5 41.2 44.3C38.5 42.1 34.2 42.6 32 45.4Z"
        fill="#B87E33"
      />
    </svg>
  );
}
