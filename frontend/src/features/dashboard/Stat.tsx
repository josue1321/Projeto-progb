export default function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="stat">
      <span className="muted">{label}</span>
      <b>{value}</b>
      {sub && <span className="muted">{sub}</span>}
    </div>
  );
}
