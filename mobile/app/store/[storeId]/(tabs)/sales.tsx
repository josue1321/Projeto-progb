import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Btn, Card, Chips, Empty, Err, Loading, Muted, Pager, Row, Screen, Tag, confirmAction } from '../../../../src/components/ui';
import { api } from '../../../../src/lib/api';
import { date, money, statusLabel } from '../../../../src/lib/format';
import { useAct, useLoad, useReloadOnFocus } from '../../../../src/lib/hooks';
import { useStore } from '../../../../src/lib/store';
import { colors } from '../../../../src/lib/theme';
import type { Paged, Sale, SaleStatus } from '../../../../src/lib/types';

export default function Sales() {
  const { store, can } = useStore();
  const router = useRouter();
  const base = `/stores/${store.id}/sales`;
  const [status, setStatus] = useState<SaleStatus | ''>('');
  const [page, setPage] = useState(1);
  const { data: d, error: e1, loading, reload } = useLoad(
    () => api<Paged<Sale>>(`${base}?page=${page}&pageSize=10${status ? `&status=${status}` : ''}`), [store.id, status, page]);
  const { run, error } = useAct();
  useReloadOnFocus(reload);

  const setSt = (id: number, s: SaleStatus) =>
    run(async () => { await api(`${base}/${id}/status`, { method: 'PATCH', body: { status: s } }); await reload(); });

  return (
    <Screen onRefresh={reload} edges={[]}>
      <Chips<SaleStatus | ''> value={status} onChange={(v) => { setStatus(v); setPage(1); }}
        options={[{ value: '', label: 'Todas' }, { value: 'Pending', label: 'Pendentes' }, { value: 'Paid', label: 'Pagas' }, { value: 'Cancelled', label: 'Canceladas' }]} />
      {can('sales.create') && <Btn icon="add" title="Nova venda" onPress={() => router.push(`/store/${store.id}/new-sale`)} />}
      <Err e={e1 || error} />
      <Card>
        {loading && !d && <Loading />}
        {d?.items.map((s, i) => (
          <Row key={s.id} last={i === d.items.length - 1} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>#{s.id} · {s.userName}</Text>
              <Tag text={statusLabel(s.status)} tone={s.status} />
            </View>
            <Muted>{date(s.createdAt)} · {s.paymentMethod}</Muted>
            <Muted>{s.items.map((it) => `${it.quantity}× ${it.productName}`).join(', ')}</Muted>
            <Text style={{ fontWeight: '800', fontSize: 16, color: colors.ink }}>{money(s.totalPrice)}</Text>
            {s.status === 'Pending' && (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Btn small title="Marcar como paga" style={{ flex: 1 }} onPress={() => setSt(s.id, 'Paid')} />
                <Btn small variant="danger" title="Cancelar" style={{ flex: 1 }} onPress={() => setSt(s.id, 'Cancelled')} />
              </View>
            )}
            {s.status === 'Paid' && can('sales.cancel_paid') && (
              <Btn small variant="danger" title="Cancelar venda paga"
                onPress={() => confirmAction('Cancelar venda paga?', 'O estoque será restaurado.', () => void setSt(s.id, 'Cancelled'), 'Cancelar venda')} />
            )}
          </Row>
        ))}
        {d?.items.length === 0 && <Empty text="Nenhuma venda encontrada." />}
        {d && <Pager {...d} label="vendas" onPage={setPage} />}
      </Card>
    </Screen>
  );
}
