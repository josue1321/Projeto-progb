import { useState, useEffect, type FormEvent } from "react";
import { api } from "./api";
import {
  useLoad,
  useAct,
  Err,
  money,
  date,
  Modal,
  PlusIcon,
  PencilIcon,
  TrashIcon,
} from "./ui";
import type {
  Invite,
  Member,
  MyStore,
  PaymentMethod,
  Paged,
  Permission,
  Product,
  Role,
  Sale,
  SaleStatus,
  StoreInfo,
} from "./types";

type Can = (permission: string) => boolean;
type SectionProps = { store: MyStore; can: Can };

const STATUS_LABEL: Record<SaleStatus, string> = {
  Pending: "Pendente",
  Paid: "Paga",
  Cancelled: "Cancelada",
};

function Pager({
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
    <div className="row">
      <button
        className="ghost"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        ‹
      </button>
      <span className="muted">
        Página {page} · {total} {label}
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

function Products({ store, can }: SectionProps) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<Partial<Product> | null>(null);
  const base = `/stores/${store.id}/products`;
  const [d, load, e1] = useLoad(
    () =>
      api<Paged<Product>>(
        `${base}?search=${encodeURIComponent(q)}&page=${page}&pageSize=10`,
      ),
    [q, page],
  );
  const [run, error] = useAct();
  const manage = can("products.manage");

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: String(f.get("name")),
      description: String(f.get("description")),
      price: Number(f.get("price")),
      stockQuantity: Number(f.get("stock")),
    };
    const id = edit?.id;
    void run(async () => {
      await api(id ? `${base}/${id}` : base, {
        method: id ? "PUT" : "POST",
        body,
      });
      setEdit(null);
      await load();
    });
  };
  const remove = (p: Product) =>
    confirm(`Excluir "${p.name}"?`) &&
    run(async () => {
      await api(`${base}/${p.id}`, { method: "DELETE" });
      await load();
    });

  return (
    <div className="card">
      <div className="row">
        <input
          placeholder="Buscar produtos…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        {manage && (
          <button onClick={() => setEdit({})}>
            <PlusIcon /> Novo produto
          </button>
        )}
      </div>
      <Err e={e1 || error} />
      {edit && (
        <Modal
          title={edit.id ? "Editar produto" : "Novo produto"}
          onClose={() => setEdit(null)}
        >
          <form className="stack" onSubmit={save}>
            <label className="field">
              Nome
              <input
                name="name"
                defaultValue={edit.name}
                maxLength={200}
                required
                autoFocus
              />
            </label>
            <div className="grid">
              <label className="field">
                Preço
                <input
                  name="price"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={edit.price}
                  required
                />
              </label>
              <label className="field">
                Estoque
                <input
                  name="stock"
                  type="number"
                  min="0"
                  defaultValue={edit.stockQuantity}
                  required
                />
              </label>
            </div>
            <label className="field">
              Descrição
              <textarea
                name="description"
                defaultValue={edit.description}
                maxLength={2000}
              />
            </label>
            <Err e={error} />
            <div className="row end">
              <button
                type="button"
                className="ghost"
                onClick={() => setEdit(null)}
              >
                Cancelar
              </button>
              <button>Salvar</button>
            </div>
          </form>
        </Modal>
      )}
      {d?.items.map((p) => (
        <div className="row" key={p.id}>
          <span>
            <b>{p.name}</b> <span className="muted">{p.description}</span>
          </span>
          <span>{money(p.price)}</span>
          <span className="tag">estoque {p.stockQuantity}</span>
          {manage && (
            <>
              <button
                className="ghost ib"
                title="Editar"
                aria-label="Editar"
                onClick={() => setEdit(p)}
              >
                <PencilIcon />
              </button>
              <button
                className="danger ib"
                title="Excluir"
                aria-label="Excluir"
                onClick={() => remove(p)}
              >
                <TrashIcon />
              </button>
            </>
          )}
        </div>
      ))}
      {d && <Pager {...d} label="produtos" onPage={setPage} />}
    </div>
  );
}

type CartLine = { product: Product; qty: number };

function NewSale({
  store,
  onClose,
  onCreated,
}: {
  store: MyStore;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<number, CartLine>>({});
  const [method, setMethod] = useState("Pix");
  const [run, error] = useAct();

  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  const [found, , e1] = useLoad(
    () =>
      api<Paged<Product>>(
        `/stores/${store.id}/products?search=${encodeURIComponent(search)}&pageSize=8`,
      ),
    [search],
  );
  const [methods] = useLoad(() => api<PaymentMethod[]>("/payment-methods"));

  const lines = Object.values(cart);
  const total = lines.reduce((t, l) => t + l.product.price * l.qty, 0);
  const add = (p: Product) =>
    setCart((c) => ({
      ...c,
      [p.id]: { product: p, qty: (c[p.id]?.qty ?? 0) + 1 },
    }));
  const remove = (id: number) => setCart(({ [id]: _, ...rest }) => rest);
  const setQty = (p: Product, qty: number) =>
    qty >= 1
      ? setCart((c) => ({
          ...c,
          [p.id]: { product: p, qty: Math.min(Math.floor(qty), 10_000) },
        }))
      : remove(p.id);

  const submit = () =>
    run(async () => {
      const items = lines.map((l) => ({
        productId: l.product.id,
        quantity: l.qty,
      }));
      await api(`/stores/${store.id}/sales`, {
        method: "POST",
        body: { paymentMethod: method, items },
      });
      onCreated();
    });

  return (
    <Modal title="Nova venda" onClose={onClose}>
      <input
        placeholder="Buscar produtos para adicionar…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus
      />
      <Err e={e1} />
      <div>
        {found?.items.map((p) => (
          <div className="row" key={p.id}>
            <span>
              {p.name}{" "}
              <span className="muted">
                {money(p.price)} · estoque {p.stockQuantity}
              </span>
            </span>
            <button
              type="button"
              className="ghost ib"
              title="Adicionar"
              aria-label={`Adicionar ${p.name}`}
              onClick={() => add(p)}
            >
              <PlusIcon />
            </button>
          </div>
        ))}
        {found?.items.length === 0 && (
          <p className="muted">Nenhum produto encontrado.</p>
        )}
        {found && found.total > found.items.length && (
          <p className="muted">
            Exibindo {found.items.length} de {found.total}. Refine a busca para
            ver mais.
          </p>
        )}
      </div>

      <h3 style={{ margin: 0 }}>Itens</h3>
      {lines.length === 0 && <p className="muted">Nenhum item adicionado.</p>}
      {lines.map((l) => (
        <div className="row" key={l.product.id}>
          <span>{l.product.name}</span>
          <input
            type="number"
            min="1"
            max="10000"
            style={{ width: 80 }}
            value={l.qty}
            onChange={(e) => setQty(l.product, Number(e.target.value))}
          />
          <span>{money(l.product.price * l.qty)}</span>
          <button
            type="button"
            className="danger ib"
            title="Remover"
            aria-label={`Remover ${l.product.name}`}
            onClick={() => remove(l.product.id)}
          >
            <TrashIcon />
          </button>
        </div>
      ))}

      <Err e={error} />
      <div className="row">
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          {methods?.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <b>Total {money(total)}</b>
        <button disabled={lines.length === 0} onClick={submit}>
          Registrar venda
        </button>
      </div>
    </Modal>
  );
}

function Sales({ store, can }: SectionProps) {
  const base = `/stores/${store.id}/sales`;
  const [status, setStatus] = useState<SaleStatus | "">("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [d, load, e1] = useLoad(
    () =>
      api<Paged<Sale>>(
        `${base}?page=${page}&pageSize=10${status && `&status=${status}`}`,
      ),
    [status, page],
  );
  const [run, error] = useAct();

  const setSt = (id: number, s: SaleStatus) =>
    run(async () => {
      await api(`${base}/${id}/status`, {
        method: "PATCH",
        body: { status: s },
      });
      await load();
    });

  return (
    <div className="card">
      <div className="row">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as SaleStatus | "");
            setPage(1);
          }}
        >
          <option value="">Todos os status</option>
          <option value="Pending">Pendente</option>
          <option value="Paid">Paga</option>
          <option value="Cancelled">Cancelada</option>
        </select>
        {can("sales.create") && (
          <button onClick={() => setCreating(true)}>
            <PlusIcon /> Nova venda
          </button>
        )}
      </div>
      <Err e={e1 || error} />
      {creating && (
        <NewSale
          store={store}
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            void load();
          }}
        />
      )}
      {d?.items.map((s) => (
        <div className="row" key={s.id}>
          <span>
            <b>#{s.id}</b> · {s.userName} · {date(s.createdAt)}
            <br />
            <span className="muted">
              {s.items.map((i) => `${i.quantity}× ${i.productName}`).join(", ")}
            </span>
          </span>
          <span>{money(s.totalPrice)}</span>
          <span className="muted">{s.paymentMethod}</span>
          <span className={`tag ${s.status}`}>{STATUS_LABEL[s.status]}</span>
          {s.status === "Pending" && (
            <>
              <button onClick={() => setSt(s.id, "Paid")}>Pagar</button>
              <button
                className="danger"
                onClick={() => setSt(s.id, "Cancelled")}
              >
                Cancelar
              </button>
            </>
          )}
          {s.status === "Paid" && can("sales.cancel_paid") && (
            <button
              className="danger"
              onClick={() =>
                confirm("Cancelar venda paga? O estoque será restaurado.") &&
                setSt(s.id, "Cancelled")
              }
            >
              Cancelar
            </button>
          )}
        </div>
      ))}
      {d && <Pager {...d} label="vendas" onPage={setPage} />}
    </div>
  );
}

type RoleDraft = { id?: number; name?: string; permissions: string[] };

function Team({ store, can, isAdmin }: SectionProps & { isAdmin: boolean }) {
  const base = `/stores/${store.id}`;
  const manage = can("members.manage");
  const [members, loadM, e1] = useLoad(() => api<Member[]>(`${base}/members`));
  const [invites, loadI, e2] = useLoad(() => api<Invite[]>(`${base}/invites`));
  const [roles, loadR, e3] = useLoad(() => api<Role[]>(`${base}/roles`));
  const [perms] = useLoad(() => api<Permission[]>(`${base}/roles/permissions`));
  const [editRole, setEditRole] = useState<RoleDraft | null>(null);
  const [run, error] = useAct();

  const invite = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    void run(async () => {
      await api(`${base}/invites`, {
        method: "POST",
        body: {
          email: String(f.get("email")),
          roleId: Number(f.get("roleId")),
        },
      });
      form.reset();
      await loadI();
    });
  };
  const changeRole = (userId: number, roleId: string) =>
    run(async () => {
      await api(`${base}/members/${userId}`, {
        method: "PUT",
        body: { roleId: Number(roleId) },
      });
      await Promise.all([loadM(), loadR()]);
    });
  const removeMember = (m: Member) =>
    confirm(`Remover ${m.name}?`) &&
    run(async () => {
      await api(`${base}/members/${m.userId}`, { method: "DELETE" });
      await Promise.all([loadM(), loadR()]);
    });
  const revoke = (id: number) =>
    run(async () => {
      await api(`${base}/invites/${id}`, { method: "DELETE" });
      await loadI();
    });
  const saveRole = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: String(f.get("name")),
      permissions: f.getAll("perm").map(String),
    };
    const id = editRole?.id;
    void run(async () => {
      await api(id ? `${base}/roles/${id}` : `${base}/roles`, {
        method: id ? "PUT" : "POST",
        body,
      });
      setEditRole(null);
      await Promise.all([loadR(), loadM()]);
    });
  };
  const delRole = (r: Role) =>
    confirm(`Excluir o cargo "${r.name}"?`) &&
    run(async () => {
      await api(`${base}/roles/${r.id}`, { method: "DELETE" });
      await loadR();
    });

  return (
    <div className="stack">
      <Err e={e1 || e2 || e3 || error} />
      <div className="card">
        <h2>Membros</h2>
        {members?.map((m) => (
          <div className="row" key={m.userId}>
            <span>
              <b>{m.name}</b> <span className="muted">{m.email}</span>
            </span>
            {manage ? (
              <>
                <select
                  value={m.roleId}
                  onChange={(e) => changeRole(m.userId, e.target.value)}
                >
                  {roles?.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <button
                  className="danger ib"
                  title="Remover membro"
                  aria-label="Remover membro"
                  onClick={() => removeMember(m)}
                >
                  <TrashIcon />
                </button>
              </>
            ) : (
              <span className="tag">{m.role}</span>
            )}
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Convites pendentes</h2>
        {invites?.map((i) => (
          <div className="row" key={i.id}>
            <span>
              {i.email}{" "}
              <span className="muted">
                como {i.role} · expira em {date(i.expiresAt)}
              </span>
            </span>
            {manage && (
              <button
                className="danger ib"
                title="Revogar convite"
                aria-label="Revogar convite"
                onClick={() => revoke(i.id)}
              >
                <TrashIcon />
              </button>
            )}
          </div>
        ))}
        {invites?.length === 0 && <p className="muted">Nenhum.</p>}
        {manage && (
          <form className="row" onSubmit={invite}>
            <input
              name="email"
              type="email"
              placeholder="E-mail para convidar"
              required
            />
            <select name="roleId">
              {roles?.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <button>Convidar</button>
          </form>
        )}
      </div>

      <div className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>Cargos</h2>
          {isAdmin && (
            <button onClick={() => setEditRole({ permissions: [] })}>
              <PlusIcon /> Novo cargo
            </button>
          )}
        </div>
        {editRole && (
          <Modal
            title={editRole.id ? "Editar cargo" : "Novo cargo"}
            onClose={() => setEditRole(null)}
          >
            <form className="stack" onSubmit={saveRole}>
              <label className="field">
                Nome
                <input
                  name="name"
                  defaultValue={editRole.name}
                  maxLength={50}
                  required
                  autoFocus
                />
              </label>
              <div>
                {perms?.map((p) => (
                  <label
                    key={p.name}
                    style={{ display: "block", margin: "6px 0" }}
                  >
                    <input
                      type="checkbox"
                      name="perm"
                      value={p.name}
                      defaultChecked={editRole.permissions.includes(p.name)}
                    />{" "}
                    <b>{p.name}</b>{" "}
                    <span className="muted">{p.description}</span>
                  </label>
                ))}
              </div>
              <Err e={error} />
              <div className="row end">
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setEditRole(null)}
                >
                  Cancelar
                </button>
                <button>Salvar</button>
              </div>
            </form>
          </Modal>
        )}
        {roles?.map((r) => (
          <div className="row" key={r.id}>
            <span>
              <b>{r.name}</b>{" "}
              {r.isSystem && <span className="tag">sistema</span>}{" "}
              <span className="muted">
                {r.memberCount} membro(s) ·{" "}
                {r.isSystem
                  ? "todas as permissões"
                  : r.permissions.join(", ") || "sem permissões"}
              </span>
            </span>
            {isAdmin && !r.isSystem && (
              <>
                <button
                  className="ghost ib"
                  title="Editar"
                  aria-label="Editar"
                  onClick={() => setEditRole(r)}
                >
                  <PencilIcon />
                </button>
                <button
                  className="danger ib"
                  title="Excluir"
                  aria-label="Excluir"
                  onClick={() => delRole(r)}
                >
                  <TrashIcon />
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const dayKey = (d: Date) => d.toLocaleDateString("en-CA"); // yyyy-mm-dd in local time
const LOW_STOCK = 5;

function Stat({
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

function HBars({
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

function DayBars({ days }: { days: { day: string; value: number }[] }) {
  const W = 600,
    H = 150;
  const max = Math.max(...days.map((d) => d.value), 1);
  const bw = W / days.length;
  return (
    <svg
      viewBox={`0 0 ${W} ${H + 20}`}
      className="daybars"
      role="img"
      aria-label="Faturamento por dia"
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
            fill="#2563eb"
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

function Dashboard({ store, can }: SectionProps) {
  const [range, setRange] = useState(30);
  const canSales = can("sales.create") || can("sales.view_all");
  const canProducts = can("products.view") || can("sales.create");

  const [info] = useLoad(() => api<StoreInfo>(`/stores/${store.id}`));
  const [sales, , e1] = useLoad<{
    items: Sale[];
    total: number;
  } | null>(async () => {
    if (!canSales) return null;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (range - 1));
    const from = encodeURIComponent(start.toISOString());
    const items: Sale[] = [];
    let total = 0;
    for (let page = 1; page <= 10; page++) {
      // up to 1000 sales
      const r = await api<Paged<Sale>>(
        `/stores/${store.id}/sales?from=${from}&pageSize=100&page=${page}`,
      );
      items.push(...r.items);
      total = r.total;
      if (items.length >= r.total) break;
    }
    return { items, total };
  }, [range]);
  const [products, , e2] = useLoad<Paged<Product> | null>(
    () =>
      canProducts
        ? api<Paged<Product>>(`/stores/${store.id}/products?pageSize=100`)
        : Promise.resolve(null),
    [],
  );

  const list = sales?.items ?? [];
  const paid = list.filter((s) => s.status === "Paid");
  const pending = list.filter((s) => s.status === "Pending");
  const revenue = sum(paid.map((s) => s.totalPrice));

  const perDay = new Map<string, number>();
  paid.forEach((s) => {
    const k = dayKey(new Date(s.createdAt));
    perDay.set(k, (perDay.get(k) ?? 0) + s.totalPrice);
  });
  const days = Array.from({ length: range }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (range - 1 - i));
    const day = dayKey(d);
    return { day, value: perDay.get(day) ?? 0 };
  });

  const byMethod = new Map<string, number>();
  const byProduct = new Map<string, number>();
  paid.forEach((s) => {
    byMethod.set(
      s.paymentMethod,
      (byMethod.get(s.paymentMethod) ?? 0) + s.totalPrice,
    );
    s.items.forEach((i) =>
      byProduct.set(
        i.productName,
        (byProduct.get(i.productName) ?? 0) + i.quantity,
      ),
    );
  });
  const rank = (m: Map<string, number>, n: number) =>
    [...m.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, n);

  const lowStock = (products?.items ?? [])
    .filter((p) => p.stockQuantity <= LOW_STOCK)
    .sort((a, b) => a.stockQuantity - b.stockQuantity);
  const scope = can("sales.view_all") ? "da loja" : "Seu";

  return (
    <div className="stack">
      <Err e={e1 || e2} />
      <div className="stats">
        {info && <Stat label="Membros" value={info.memberCount} />}
        {products && (
          <Stat
            label="Produtos"
            value={products.total}
            sub={`${lowStock.filter((p) => p.stockQuantity === 0).length} sem estoque`}
          />
        )}
        {sales && (
          <>
            <Stat
              label={
                scope === "da loja" ? "Faturamento da loja" : "Seu faturamento"
              }
              value={money(revenue)}
              sub={`últimos ${range} dias`}
            />
            <Stat
              label="Vendas pagas"
              value={paid.length}
              sub={
                paid.length
                  ? `média ${money(revenue / paid.length)}`
                  : undefined
              }
            />
            <Stat
              label="Pendentes"
              value={pending.length}
              sub={money(sum(pending.map((s) => s.totalPrice)))}
            />
            <Stat
              label="Canceladas"
              value={list.filter((s) => s.status === "Cancelled").length}
            />
          </>
        )}
      </div>

      {canSales && (
        <div className="card">
          <div className="between">
            <h2>Faturamento por dia</h2>
            <select
              value={range}
              onChange={(e) => setRange(Number(e.target.value))}
            >
              <option value={7}>Últimos 7 dias</option>
              <option value={30}>Últimos 30 dias</option>
              <option value={90}>Últimos 90 dias</option>
            </select>
          </div>
          {sales ? (
            <DayBars days={days} />
          ) : (
            <p className="muted">Carregando…</p>
          )}
          {sales && sales.total > list.length && (
            <p className="muted">
              Exibindo as {list.length} vendas mais recentes de {sales.total}.
            </p>
          )}
        </div>
      )}

      <div className="charts">
        {canSales && (
          <>
            <div className="card">
              <h2>Mais vendidos (unidades)</h2>
              <HBars rows={rank(byProduct, 5)} format={(n) => String(n)} />
            </div>
            <div className="card">
              <h2>Faturamento por forma de pagamento</h2>
              <HBars rows={rank(byMethod, 6)} format={money} />
            </div>
          </>
        )}
        {canProducts && (
          <div className="card">
            <h2>Estoque baixo</h2>
            {lowStock.length === 0 && (
              <p className="muted">
                Todos os produtos têm mais de {LOW_STOCK} unidades em estoque.
              </p>
            )}
            {lowStock.slice(0, 8).map((p) => (
              <div className="row" key={p.id}>
                <span>{p.name}</span>
                <span
                  className={`tag ${p.stockQuantity === 0 ? "Cancelled" : "Pending"}`}
                >
                  {p.stockQuantity} restantes
                </span>
              </div>
            ))}
            {products && products.total > products.items.length && (
              <p className="muted">
                Com base nos primeiros {products.items.length} produtos.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Settings({
  store,
  onDeleted,
}: {
  store: MyStore;
  onDeleted: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [run, error] = useAct();
  const remove = () =>
    run(async () => {
      await api(`/stores/${store.id}`, { method: "DELETE" });
      onDeleted();
    });

  return (
    <div className="card danger-zone">
      <h2>Excluir loja</h2>
      <p>
        Isso exclui permanentemente <b>{store.name}</b> junto com seus produtos,
        histórico de vendas, membros, cargos e convites. Essa ação não pode ser
        desfeita.
      </p>
      <Err e={error} />
      <div className="row">
        <input
          placeholder={`Digite "${store.name}" para confirmar`}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
        <button
          className="danger"
          disabled={typed !== store.name}
          onClick={remove}
        >
          <TrashIcon /> Excluir loja
        </button>
      </div>
    </div>
  );
}

type Tab = "Dashboard" | "Products" | "Sales" | "Team" | "Settings";

const TAB_LABEL: Record<Tab, string> = {
  Dashboard: "Painel",
  Products: "Produtos",
  Sales: "Vendas",
  Team: "Equipe",
  Settings: "Configurações",
};

export default function StoreView({
  store,
  onDeleted,
}: {
  store: MyStore;
  onDeleted: () => void;
}) {
  const isAdmin = store.role === "Admin";
  const can: Can = (p) => isAdmin || store.permissions.includes(p);
  const tabs: Tab[] = ["Dashboard"];
  if (can("products.view") || can("sales.create")) tabs.push("Products");
  if (can("sales.create") || can("sales.view_all")) tabs.push("Sales");
  if (can("members.view")) tabs.push("Team");
  if (isAdmin) tabs.push("Settings");
  const [tab, setTab] = useState<Tab | undefined>(tabs[0]);

  if (!tab)
    return (
      <div className="card">
        Seu cargo ainda não tem permissões nesta loja. Peça para um Admin
        atualizá-lo.
      </div>
    );
  return (
    <>
      <div className="tabs">
        {tabs.map((t) => (
          <button
            key={t}
            className={t === tab ? "on" : ""}
            onClick={() => setTab(t)}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>
      {tab === "Dashboard" && <Dashboard store={store} can={can} />}
      {tab === "Products" && <Products store={store} can={can} />}
      {tab === "Sales" && <Sales store={store} can={can} />}
      {tab === "Team" && <Team store={store} can={can} isAdmin={isAdmin} />}
      {tab === "Settings" && <Settings store={store} onDeleted={onDeleted} />}
    </>
  );
}
