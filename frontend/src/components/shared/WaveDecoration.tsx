export function WaveDecoration() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[150px] sm:h-[180px] overflow-hidden select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="rx-wave-1" x1="0%" y1="0%" x2="100%" y2="20%">
            <stop offset="0%" stopColor="#16a34a" stopOpacity="0.11" />
            <stop offset="45%" stopColor="#4ade80" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#166534" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="rx-wave-2" x1="0%" y1="10%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#bbf7d0" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#16a34a" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#86efac" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="rx-wave-3" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#dcfce7" stopOpacity="0.32" />
            <stop offset="60%" stopColor="#22c55e" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#166534" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Back soft wave */}
        <path
          d="M0 165 C180 115, 360 120, 560 155 C760 190, 960 72, 1200 100 C1310 113, 1385 130, 1440 125 L1440 240 L0 240 Z"
          fill="url(#rx-wave-1)"
          className="dark:opacity-35"
        />

        {/* Middle layered wave */}
        <path
          d="M0 128 C190 198, 365 205, 580 142 C770 86, 980 118, 1185 162 C1305 188, 1390 172, 1440 154 L1440 240 L0 240 Z"
          fill="url(#rx-wave-2)"
          className="dark:opacity-30"
        />

        {/* Foreground subtle translucent wave */}
        <path
          d="M0 195 C230 152, 420 202, 650 185 C890 168, 1110 122, 1440 165 L1440 240 L0 240 Z"
          fill="url(#rx-wave-3)"
          className="dark:opacity-25"
        />
      </svg>
    </div>
  );
}
