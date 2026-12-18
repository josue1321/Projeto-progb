export default function HBars({
  rows,
  format,
}: {
  rows: { label: string; value: number }[];
  format: (n: number) => string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (!rows.length) return <p className="muted">Sem dados neste período.</p>;
  return (
    <>
      {rows.map((r) => (
        <div className="hbar" key={r.label}>
          <span>{r.label}</span>
          <div className="track">
            <div style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          <b>{format(r.value)}</b>
        </div>
      ))}
    </>
  );
}
