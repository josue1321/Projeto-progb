import { money } from "../../lib/format";

export default function DayBars({
  days,
}: {
  days: { day: string; value: number }[];
}) {
  const W = 600,
    H = 150;
  const max = Math.max(...days.map((d) => d.value), 1);
  const bw = W / days.length;
  return (
    <svg
      viewBox={`0 0 ${W} ${H + 20}`}
      className="daybars"
      role="img"
      aria-label="Revenue per day"
    >
      {days.map((d, i) => {
        const h = (d.value / max) * H;
        return (
          <rect
            key={d.day}
            x={i * bw + 1}
            y={H - h}
            width={Math.max(bw - 2, 1)}
            height={Math.max(h, d.value > 0 ? 1 : 0)}
            rx="2"
            fill="currentColor"
          >
            <title>{`${d.day}: ${money(d.value)}`}</title>
          </rect>
        );
      })}
      <line x1="0" x2={W} y1={H} y2={H} stroke="#dde" />
      <text x="0" y={H + 15} fontSize="11" fill="#6b7280">
        {days[0].day.slice(5)}
      </text>
      <text x={W} y={H + 15} fontSize="11" fill="#6b7280" textAnchor="end">
        {days[days.length - 1].day.slice(5)}
      </text>
    </svg>
  );
}
