export default function Pager({
  page,
  pageSize,
  total,
  label,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  label: string;
  onPage: (p: number) => void;
}) {
  return (
    <div className="row pager">
      <button
        className="ghost"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        ‹
      </button>
      <span className="muted">
        Page {page} · {total} {label}
      </span>
      <button
        className="ghost"
        disabled={page * pageSize >= total}
        onClick={() => onPage(page + 1)}
      >
        ›
      </button>
    </div>
  );
}
