const paths: Record<string, string> = {
  home: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  book: "M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1z M12 5v15",
  camera: "M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  compare: "M3 5h8v14H3z M14 5h7v14h-7z",
  edit: "M4 7h16 M4 17h16 M8 4v6 M16 14v6",
  target:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
  calc: "M5 2h14v20H5z M8 6h8 M8 12h2 M14 12h2 M8 17h2 M14 17h2",
  dict: "M3 4h18v16H3z M8 4v16 M11 8h7 M11 12h5",
  settings: "M3 6h18 M3 12h18 M3 18h18 M8 3v6 M16 9v6 M10 15v6",
  search: "M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0 M15 15l6 6",
  menu: "M3 5h18 M3 12h18 M3 19h18",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2",
  mark: "M6 3h12v18l-6-4-6 4z",
  play: "M7 4l13 8-13 8z",
  gallery: "M3 4h18v16H3z M4 18l6-8 4 5 3-3 4 6",
};
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={paths[name] ?? paths.camera} />
    </svg>
  );
}
export function Aperture() {
  return (
    <svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + 60 * i + " 16 16)"}
          d="M15 2 Q21 1 26 6 L21 15 L17 9 Z"
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
export function HeroArt() {
  return (
    <svg
      className="heroArt"
      aria-hidden="true"
      viewBox="0 0 520 250"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="sky" x2="1" y2=".7">
          <stop stopColor="#314c47" />
          <stop offset="1" stopColor="#8cb3a2" />
        </linearGradient>
        <linearGradient id="peak" x2=".4" y2="1">
          <stop stopColor="#e8e7c7" />
          <stop offset="1" stopColor="#839e8f" />
        </linearGradient>
        <pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".6" fill="#fff" opacity=".17" />
        </pattern>
      </defs>
      <path fill="url(#sky)" d="M0 0h520v250H0z" />
      <circle cx="398" cy="55" r="24" fill="#f1dca5" />
      <path
        fill="#708e80"
        d="M0 192l84-87 45 37 93-83 46 37 48-50 43 37 26-28 135 94v101H0z"
      />
      <path
        fill="#42665c"
        d="M0 241l160-131 44 15 93-96 64 71 32-24 127 102v72H0z"
      />
      <path
        fill="url(#peak)"
        d="M205 125l92-96 64 71-39-23 13 25-42-43-23 39 3-21-43 44 20-33z"
      />
      <path fill="#749183" d="M298 30l63 70-38-23 12 24-43-42z" />
      <path
        fill="#314f46"
        d="M0 240l179-90 35 6 73-41 34 13 59-23 140 69v76H0z"
      />
      <path
        fill="#203c33"
        d="M0 250v-35l133-12 78-25 74 14 128-48 107 31v75z"
      />
      {Array.from({ length: 52 }, (_, i) => {
        const x = i * 11,
          h = 10 + ((i * 47) % 35),
          y = 218 + 20 * Math.sin(i * 0.14);
        return (
          <path
            key={i}
            d={`M${x} ${y - h}l${-h * 0.24} ${h * 0.65}h${h * 0.12}l${-h * 0.23} ${h * 0.35}h${h * 0.68}l${-h * 0.23} ${-h * 0.35}h${h * 0.12}z`}
            fill="#152f29"
          />
        );
      })}
      <path fill="#162f29" d="M0 207q96-5 187 14t174-9 159-12v50H0z" />
      <path fill="url(#grain)" d="M0 0h520v250H0z" />
      <path
        d="M108 52v-14h19 M454 52v-14h-19 M108 176v14h19 M454 176v14h-19"
        fill="none"
        stroke="#ebf2d9"
        opacity=".62"
      />
      <path d="M272 112h16m-8-8v16" stroke="white" opacity=".7" />
    </svg>
  );
}
export function TileArt({ index }: { index: number }) {
  const n = index % 5;
  return (
    <svg
      className={"tileArt art" + n}
      aria-hidden="true"
      viewBox="0 0 260 80"
      preserveAspectRatio="xMidYMid meet"
    >
      {n === 0 ? (
        <g fill="none" stroke="currentColor">
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + 60 * i + " 130 40)"}
              d="M129 9 Q148 8 158 24 L143 47 L132 32Z"
              strokeWidth="1.6"
            />
          ))}
          <circle cx="130" cy="40" r="34" strokeDasharray="1 4" />
        </g>
      ) : n === 1 ? (
        <g stroke="currentColor" fill="none">
          {Array.from({ length: 19 }, (_, i) => (
            <path
              key={i}
              d={`M${50 + i * 7} 65q${10 + i} -${25 + 48 * Math.sin((i / 18) * 3.14)} 24 0`}
              opacity=".85"
            />
          ))}
          <path d="M38 65h185" strokeDasharray="2 3" />
        </g>
      ) : n === 2 ? (
        <g stroke="currentColor" fill="none">
          <path d="M35 12l184 56 M35 40h190 M35 68l184-56" opacity=".65" />
          <path
            d="M123 6q-25 35 0 68 25-33 0-68z M140 9q-15 31 0 62 15-31 0-62z"
            fill="currentColor"
            fillOpacity=".12"
          />
        </g>
      ) : (
        <g stroke="currentColor" fill="none">
          {Array.from({ length: 7 }, (_, i) => (
            <rect
              key={i}
              x={70 + i * 6}
              y={8 + i * 3}
              width={120 - i * 12}
              height={64 - i * 6}
              rx="3"
            />
          ))}
        </g>
      )}
    </svg>
  );
}
