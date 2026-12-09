import { useId } from 'react';

export default function EduNexisLogo({ size = 42, showShadow = true }) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `en-bg-${uid}`;
  const infinityGradId = `en-inf-${uid}`;
  const sparkGradId = `en-spark-${uid}`;
  const glowFilterId = `en-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        flexShrink: 0,
        display: 'block',
        filter: showShadow ? 'drop-shadow(0 6px 16px rgba(88, 28, 135, 0.45))' : 'none',
      }}
      aria-label="EDU-NEXIS Navigator Logo"
    >
      <defs>
        {/* Deep Navy-Blue to Royal-Purple Rounded Shield Gradient */}
        <linearGradient id={bgGradId} x1="10" y1="8" x2="110" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="48%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>

        {/* Vibrant Cyan-Blue -> Royal Violet -> Fuchsia Infinity Ribbon */}
        <linearGradient id={infinityGradId} x1="18" y1="60" x2="102" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="35%" stopColor="#818cf8" />
          <stop offset="70%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>

        {/* Golden-White AI Compass Star Gradient */}
        <linearGradient id={sparkGradId} x1="60" y1="30" x2="60" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>

        {/* Soft Neon Glow */}
        <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer Rounded Squircle Badge */}
      <rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="30"
        fill={`url(#${bgGradId})`}
        stroke="rgba(192, 132, 252, 0.48)"
        strokeWidth="2.5"
      />

      {/* Subtle Orbital Navigation Ring */}
      <circle
        cx="60"
        cy="60"
        r="43"
        stroke="rgba(129, 140, 248, 0.22)"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />

      {/* Continuous Infinity Loop (Lifelong Career & Learning Pathways) */}
      <path
        d="M60 60 C47 41, 22 41, 22 60 C22 79, 47 79, 60 60 C73 41, 98 41, 98 60 C98 79, 73 79, 60 60 Z"
        stroke={`url(#${infinityGradId})`}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#${glowFilterId})`}
      />

      {/* Inner Crisp Highlight Thread Inside the Infinity Loop */}
      <path
        d="M60 60 C47 41, 22 41, 22 60 C22 79, 47 79, 60 60 C73 41, 98 41, 98 60 C98 79, 73 79, 60 60 Z"
        stroke="rgba(255, 255, 255, 0.55)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Central 4-Point AI Compass North Star (Guidance & Direction) */}
      <path
        d="M60 33 L64.5 55.5 L87 60 L64.5 64.5 L60 87 L55.5 64.5 L33 60 L55.5 55.5 Z"
        fill={`url(#${sparkGradId})`}
      />

      {/* Glowing Core Nexus Dot */}
      <circle cx="60" cy="60" r="4" fill="#311042" />

      {/* Dual Pathway Nodes on Left & Right Loops */}
      <circle cx="33" cy="60" r="3.5" fill="#e0f2fe" />
      <circle cx="87" cy="60" r="3.5" fill="#fce7f3" />
    </svg>
  );
}