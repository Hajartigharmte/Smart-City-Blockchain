export default function ChibiMascot({ size = 56 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Chibi Smart City Helper"
      style={{ flexShrink: 0 }}
    >
      {/* Halo doux */}
      <circle cx="60" cy="62" r="46" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />

      {/* Cheveux chibi */}
      <path
        d="M28 54C28 31 43 18 60 18C77 18 92 31 92 54C92 60 90 66 87 70C85 52 74 42 60 42C46 42 35 52 33 70C30 66 28 60 28 54Z"
        fill="#a855f7"
      />

      {/* Visage */}
      <ellipse cx="60" cy="65" rx="26" ry="23" fill="#fde68a" />

      {/* Joues roses */}
      <ellipse cx="43" cy="70" rx="5" ry="3" fill="#fb7185" opacity="0.65" />
      <ellipse cx="77" cy="70" rx="5" ry="3" fill="#fb7185" opacity="0.65" />

      {/* Yeux chibi */}
      <circle cx="49" cy="64" r="4.5" fill="#0f172a" />
      <circle cx="47.5" cy="62.2" r="1.6" fill="#ffffff" />

      <circle cx="71" cy="64" r="4.5" fill="#0f172a" />
      <circle cx="69.5" cy="62.2" r="1.6" fill="#ffffff" />

      {/* Sourire */}
      <path
        d="M54 73C56 76.5 64 76.5 66 73"
        stroke="#0f172a"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Casque Smart City / Blockchain */}
      <path
        d="M36 47C39 33 49 27 60 27C71 27 81 33 84 47"
        stroke="#38bdf8"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="60" cy="25" r="5" fill="#22d3ee" />

      {/* Corps / Veste */}
      <path
        d="M38 96C40 86 49 82 60 82C71 82 80 86 82 96"
        fill="#38bdf8"
      />
    </svg>
  );
}