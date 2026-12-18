import { useState } from 'react';
import { Text, View } from 'react-native';
import { Between, Card, Chips, Empty, Err, H2, Muted, Row, Screen, Tag } from '../../../../src/components/ui';
import { api } from '../../../../src/lib/api';
import { dayKey, money } from '../../../../src/lib/format';
import { useLoad } from '../../../../src/lib/hooks';
import { useStore } from '../../../../src/lib/store';
import { colors, space } from '../../../../src/lib/theme';
import type { Paged, Product, Sale, StoreInfo } from '../../../../src/lib/types';

const LOW_STOCK = 5;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <View style={{ width: '48%', flexGrow: 1, minHeight: 100, padding: 14, justifyContent: 'space-between', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14 }}>
      <Muted>{label}</Muted>
      <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: -0.8, color: colors.ink }} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Muted>{sub ?? ' '}</Muted>
    </View>
  );
}

function HBars({ rows, format }: { rows: { label: string; value: number }[]; format: (n: number) => string }) {
  if (!rows.length) return <Empty text="Sem dados neste período." />;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <View style={{ gap: 12 }}>
      {rows.map((r) => (
        <View key={r.label} style={{ gap: 4 }}>
          <Between>
            <Text style={{ color: colors.ink, flexShrink: 1 }} numberOfLines={1}>{r.label}</Text>
            <Text style={{ fontWeight: '700', color: colors.ink }}>{format(r.value)}</Text>
          </Between>
          <View style={{ height: 8, borderRadius: 99, backgroundColor: colors.brandSoft, overflow: 'hidden' }}>
            <View style={{ height: '100%', width: `${(r.value / max) * 100}%`, backgroundColor: colors.brand, borderRadius: 99 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

function DayBars({ days }: { days: { day: string; value: number }[] }) {
  const max = Math.max(...days.map((d) => d.value), 1);
  const H = 120;
  return (
    <View>
      <View style={{ height: H, flexDirection: 'row', alignItems: 'flex-end', gap: days.length > 40 ? 0 : 1, borderBottomWidth: 1, borderBottomColor: colors.line }}>
        {days.map((d) => (
          <View key={d.day} style={{ flex: 1, height: Math.max((d.value / max) * H, d.value > 0 ? 2 : 0), backgroundColor: colors.brand, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
        ))}
      </View>
      <Between style={{ marginTop: 4 }}>
        <Muted>{days[0].day.slice(5)}</Muted>
        <Muted>{days[days.length - 1].day.slice(5)}</Muted>
      </Between>
    </View>
  );
}

export default function Dashboard() {
  const { store, can } = useStore();
  const [range, setRange] = useState(30);
  const canSales = can('sales.create') || can('sales.view_all');
  const canProducts = can('products.view') || can('sales.create');

  const info = useLoad(() => api<StoreInfo>(`/stores/${store.id}`), [store.id]);
  const sales = useLoad<{ items: Sale[]; total: number } | null>(async () => {
    if (!canSales) return null;
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - (range - 1));
    const from = encodeURIComponent(start.toISOString());
    const items: Sale[] = [];
    let total = 0;
    for (let page = 1; page <= 10; page++) { // up to 1000 sales
      const r = await api<Paged<Sale>>(`/stores/${store.id}/sales?from=${from}&pageSize=100&page=${page}`);
      items.push(...r.items); total = r.total;
      if (items.length >= r.total) break;
    }
    return { items, total };
  }, [store.id, range]);
  const products = useLoad<Paged<Product> | null>(
    () => (canProducts ? api<Paged<Product>>(`/stores/${store.id}/products?pageSize=100`) : Promise.resolve(null)), [store.id]);

  const reloadAll = () => Promise.all([info.reload(), sales.reload(), products.reload()]);

  if (!canSales && !canProducts && !can('members.view'))
    return <Screen onRefresh={reloadAll}><Card><Text style={{ color: colors.ink }}>Sua função ainda não tem permissões nesta loja. Peça a um Admin para atualizá-la.</Text></Card></Screen>;

  const list = sales.data?.items ?? [];
  const paid = list.filter((s) => s.status === 'Paid');
  const pending = list.filter((s) => s.status === 'Pending');
  const revenue = sum(paid.map((s) => s.totalPrice));

  const perDay = new Map<string, number>();
  paid.forEach((s) => { const k = dayKey(new Date(s.createdAt)); perDay.set(k, (perDay.get(k) ?? 0) + s.totalPrice); });
  const days = Array.from({ length: range }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (range - 1 - i));
    const day = dayKey(d);
    return { day, value: perDay.get(day) ?? 0 };
  });

  const byMethod = new Map<string, number>();
  const byProduct = new Map<string, number>();
  paid.forEach((s) => {
    byMethod.set(s.paymentMethod, (byMethod.get(s.paymentMethod) ?? 0) + s.totalPrice);
    s.items.forEach((i) => byProduct.set(i.productName, (byProduct.get(i.productName) ?? 0) + i.quantity));
  });
  const rank = (m: Map<string, number>, n: number) =>
    [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, n);

  const lowStock = (products.data?.items ?? []).filter((p) => p.stockQuantity <= LOW_STOCK).sort((a, b) => a.stockQuantity - b.stockQuantity);
  const revenueLabel = can('sales.view_all') ? 'Receita da loja' : 'Sua receita';

  return (
    <Screen onRefresh={reloadAll}>
      <Err e={info.error || sales.error || products.error} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {info.data && <Stat label="Membros" value={info.data.memberCount} />}
        {products.data && <Stat label="Produtos" value={products.data.total} sub={`${lowStock.filter((p) => p.stockQuantity === 0).length} sem estoque`} />}
        {sales.data && <>
          <Stat label={revenueLabel} value={money(revenue)} sub={`últimos ${range} dias`} />
          <Stat label="Vendas pagas" value={paid.length} sub={paid.length ? `média ${money(revenue / paid.length)}` : undefined} />
          <Stat label="Pendentes" value={pending.length} sub={money(sum(pending.map((s) => s.totalPrice)))} />
          <Stat label="Canceladas" value={list.filter((s) => s.status === 'Cancelled').length} />
        </>}
      </View>

      {canSales && (
        <Card style={{ gap: space.md }}>
          <H2>Receita por dia</H2>
          <Chips value={range} onChange={setRange} options={[{ value: 7, label: '7 dias' }, { value: 30, label: '30 dias' }, { value: 90, label: '90 dias' }]} />
          {sales.data ? <DayBars days={days} /> : <Muted>Carregando…</Muted>}
          {sales.data && sales.data.total > list.length && <Muted>Mostrando as últimas {list.length} de {sales.data.total} vendas.</Muted>}
        </Card>
      )}

      {canSales && (
        <>
          <Card style={{ gap: space.md }}><H2>Produtos mais vendidos (unidades)</H2><HBars rows={rank(byProduct, 5)} format={(n) => String(n)} /></Card>
          <Card style={{ gap: space.md }}><H2>Receita por forma de pagamento</H2><HBars rows={rank(byMethod, 6)} format={money} /></Card>
        </>
      )}

      {canProducts && (
        <Card>
          <H2>Estoque baixo</H2>
          {lowStock.length === 0 && <Muted>Todos os produtos têm mais de {LOW_STOCK} unidades em estoque.</Muted>}
          {lowStock.slice(0, 8).map((p, i, a) => (
            <Row key={p.id} last={i === a.length - 1}>
              <Text style={{ flex: 1, color: colors.ink }}>{p.name}</Text>
              <Tag text={`${p.stockQuantity} ${p.stockQuantity === 1 ? 'restante' : 'restantes'}`} tone={p.stockQuantity === 0 ? 'Cancelled' : 'Pending'} />
            </Row>
          ))}
          {products.data && products.data.total > products.data.items.length && <Muted>Com base nos primeiros {products.data.items.length} produtos.</Muted>}
        </Card>
      )}
    </Screen>
  );
}
