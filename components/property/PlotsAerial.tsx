/**
 * Aerial view of an approved plotted layout, drawn (no stock photo of land exists in the project):
 * blocks of plots between roads, a few already built on, tree-lined avenues and a park with a pond.
 * Fills its box like a cover photo.
 */

const BW = 300; // block pitch, x
const BH = 220; // block pitch, y
const ROAD = 34;
const COLS = 7;
const ROWS = 5;

// deterministic "random" so server and client draw the same layout
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export default function PlotsAerial({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const blocks: { x: number; y: number; k: number }[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) blocks.push({ x: c * BW - 120, y: r * BH - 70, k: r * COLS + c });
  const PARK = 17; // block index used as a park

  return (
    <svg viewBox="0 0 1800 1000" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs>
        <pattern id="pa-grass" width="18" height="18" patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill="#8d9f7c" />
          <circle cx="4" cy="5" r="1.2" fill="#7f916f" />
          <circle cx="13" cy="12" r="1" fill="#9bad89" />
        </pattern>
        <linearGradient id="pa-sun" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3dc" stopOpacity="0.35" />
          <stop offset="0.6" stopColor="#fff3dc" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1800" height="1000" fill="url(#pa-grass)" />

      {/* roads */}
      {Array.from({ length: COLS + 1 }, (_, c) => (
        <g key={`v${c}`}>
          <rect x={c * BW - 120 - ROAD} y="-50" width={ROAD} height="1100" fill="#d9ccb4" />
          <path d={`M${c * BW - 120 - ROAD / 2} -50V1050`} stroke="#f5f2ec" strokeWidth="2" strokeDasharray="14 16" opacity="0.8" />
        </g>
      ))}
      {Array.from({ length: ROWS + 1 }, (_, r) => (
        <g key={`h${r}`}>
          <rect x="-50" y={r * BH - 70 - ROAD} width="1900" height={ROAD} fill="#d9ccb4" />
          <path d={`M-50 ${r * BH - 70 - ROAD / 2}H1850`} stroke="#f5f2ec" strokeWidth="2" strokeDasharray="14 16" opacity="0.8" />
        </g>
      ))}

      {/* blocks */}
      {blocks.map(({ x, y, k }) => {
        const w = BW - ROAD;
        const h = BH - ROAD;
        if (k === PARK)
          return (
            <g key={k}>
              <rect x={x} y={y} width={w} height={h} rx="10" fill="#7d936b" />
              <ellipse cx={x + w * 0.55} cy={y + h * 0.52} rx={w * 0.26} ry={h * 0.24} fill="#8fb8c0" />
              <ellipse cx={x + w * 0.5} cy={y + h * 0.46} rx={w * 0.12} ry={h * 0.06} fill="#b6d4d8" opacity="0.7" />
              <path d={`M${x + 14} ${y + h - 18}C${x + w * 0.3} ${y + h * 0.6} ${x + w * 0.7} ${y + h * 0.95} ${x + w - 14} ${y + 20}`} stroke="#e5dac6" strokeWidth="6" fill="none" strokeLinecap="round" />
              {[0.12, 0.2, 0.85, 0.9, 0.18, 0.8].map((fx, i) => (
                <circle key={i} cx={x + w * fx} cy={y + h * [0.2, 0.75, 0.25, 0.8, 0.45, 0.55][i]} r={14 + (i % 3) * 3} fill="#5f7752" />
              ))}
            </g>
          );
        const plots: React.ReactNode[] = [];
        const pc = 4;
        const pr = 2;
        const gap = 5;
        const pw = (w - gap * (pc + 1)) / pc;
        const ph = (h - gap * (pr + 1)) / pr;
        for (let r = 0; r < pr; r++)
          for (let c = 0; c < pc; c++) {
            const i = k * 8 + r * pc + c;
            const px = x + gap + c * (pw + gap);
            const py = y + gap + r * (ph + gap);
            const v = rnd(i);
            const built = v < 0.34;
            const marked = !built && v > 0.9;
            plots.push(
              <g key={i}>
                <rect x={px} y={py} width={pw} height={ph} rx="3" fill={built ? "#e8dcc7" : v < 0.62 ? "#efe4d4" : "#e3d3b8"} stroke={marked ? "#C2633A" : "#cdbb9c"} strokeWidth={marked ? 3 : 1} />
                {built && (
                  <g>
                    <rect x={px + pw * 0.2} y={py + ph * 0.18} width={pw * 0.6} height={ph * 0.55} fill={v < 0.17 ? "#a9532f" : "#7A5C43"} />
                    <path d={`M${px + pw * 0.2} ${py + ph * 0.455}H${px + pw * 0.8}`} stroke="#00000022" strokeWidth="2" />
                    <rect x={px + pw * 0.2} y={py + ph * 0.18} width={pw * 0.3} height={ph * 0.55} fill="#ffffff14" />
                  </g>
                )}
                {!built && !marked && v > 0.75 && <circle cx={px + pw * 0.5} cy={py + ph * 0.5} r="9" fill="#6F8462" />}
                {marked && <circle cx={px + pw / 2} cy={py + ph / 2} r="5" fill="#C2633A" />}
              </g>,
            );
          }
        return (
          <g key={k}>
            {plots}
          </g>
        );
      })}

      {/* avenue trees along the roads */}
      {!compact &&
        Array.from({ length: 60 }, (_, i) => {
          const c = i % (COLS + 1);
          const row = Math.floor(i / (COLS + 1));
          const cx = c * BW - 120 - ROAD - 8 + (row % 2 ? ROAD + 16 : 0);
          const cy = row * 140 + 40 + rnd(i + 900) * 60;
          return <circle key={i} cx={cx} cy={cy} r={10 + rnd(i + 50) * 5} fill="#5f7752" opacity="0.92" />;
        })}

      <rect width="1800" height="1000" fill="url(#pa-sun)" />
    </svg>
  );
}
