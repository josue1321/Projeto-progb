import { useState } from "react";
import { api } from "../../api";
import { useLoad } from "../../hooks/useLoad";
import Err from "../../components/Err";
import { money, sum, dayKey } from "../../lib/format";
import type { Paged, Product, Sale, StoreInfo } from "../../types";
import type { SectionProps } from "../store/types";
import Stat from "./Stat";
import HBars from "./HBars";
import DayBars from "./DayBars";

function describePeriod(from: string, to: string, span: number) {
  const now = new Date();
  const today = dayKey(now);
  const yesterday = dayKey(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
  );
  const short = (day: string) =>
    new Date(`${day}T00:00:00`).toLocaleDateString("pt-BR", {
      month: "short",
      day: "numeric",
      year: day.startsWith(`${now.getFullYear()}-`) ? undefined : "numeric",
    });
  if (from === to)
    return from === today ? "hoje" : from === yesterday ? "ontem" : short(from);
  if (to === today && span <= 90) return `últimos ${span} dias`;
  return `${short(from)} – ${short(to)}`;
}

export default function Dashboard({ store, can }: SectionProps) {
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return dayKey(d);
  });
  const [to, setTo] = useState(() => dayKey(new Date()));
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T23:59:59.999`);
  const span = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  const valid = span >= 1 && span <= 366;
  const period = describePeriod(from, to, span);
  const canSales = can("sales.create") || can("sales.view_all");
  const canProducts = can("products.view") || can("sales.create");

  const [info] = useLoad(() => api<StoreInfo>(`/stores/${store.id}`));
  const [sales, , e1] = useLoad<{
    items: Sale[];
    total: number;
  } | null>(async () => {
    if (!canSales || !valid) return null;
    const query = `from=${encodeURIComponent(start.toISOString())}&to=${encodeURIComponent(end.toISOString())}`;
    const items: Sale[] = [];
    let total = 0;
    for (let page = 1; page <= 10; page++) {
      const r = await api<Paged<Sale>>(
        `/stores/${store.id}/sales?${query}&pageSize=100&page=${page}`,
      );
      items.push(...r.items);
      total = r.total;
      if (items.length >= r.total) break;
    }
    return { items, total };
  }, [from, to]);
  const [products, , e2] = useLoad<Paged<Product> | null>(
    () =>
      canProducts
        ? api<Paged<Product>>(`/stores/${store.id}/products?pageSize=100`)
        : Promise.resolve(null),
    [],
  );

  const lowAt = info?.lowStockThreshold ?? 5;
  const list = sales?.items ?? [];
  const paid = list.filter((s) => s.status === "Paid");
  const pending = list.filter((s) => s.status === "Pending");
  const revenue = sum(paid.map((s) => s.totalPrice));

  const perDay = new Map<string, number>();
  paid.forEach((s) => {
    const k = dayKey(new Date(s.createdAt));
    perDay.set(k, (perDay.get(k) ?? 0) + s.totalPrice);
  });
  const days = Array.from({ length: valid ? span : 0 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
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
    .filter((p) => p.stockQuantity <= lowAt)
    .sort((a, b) => a.stockQuantity - b.stockQuantity);
  const isStoreScope = can("sales.view_all");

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
              label={isStoreScope ? "Faturamento da loja" : "Seu faturamento"}
              value={money(revenue)}
              sub={period}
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
            <div className="period">
              <input
                type="date"
                aria-label="Data inicial"
                value={from}
                max={to}
                onChange={(e) => setFrom(e.target.value)}
              />
              <span className="muted">até</span>
              <input
                type="date"
                aria-label="Data final"
                value={to}
                min={from}
                max={dayKey(new Date())}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>
          {!valid ? (
            <p className="muted">
              Escolha uma data inicial e final com intervalo de até um ano.
            </p>
          ) : sales ? (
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
                Todos os produtos têm mais de {lowAt} unidades em estoque.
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
