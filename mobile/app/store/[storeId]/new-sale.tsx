import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Between, Btn, Card, Chips, Empty, Err, Field, H3, Muted, Row, Screen } from '../../../src/components/ui';
import { api } from '../../../src/lib/api';
import { money } from '../../../src/lib/format';
import { useAct, useDebounced, useLoad } from '../../../src/lib/hooks';
import { useStore } from '../../../src/lib/store';
import { colors } from '../../../src/lib/theme';
import type { Paged, PaymentMethod, Product } from '../../../src/lib/types';

type CartLine = { product: Product; qty: number };

export default function NewSale() {
  const { store } = useStore();
  const router = useRouter();
  const [q, setQ] = useState('');
  const search = useDebounced(q.trim(), 250);
  const [cart, setCart] = useState<Record<number, CartLine>>({});
  const [method, setMethod] = useState('Pix');
  const { run, error, busy } = useAct();

  const found = useLoad(() => api<Paged<Product>>(`/stores/${store.id}/products?search=${encodeURIComponent(search)}&pageSize=8`), [store.id, search]);
  const methods = useLoad(() => api<PaymentMethod[]>('/payment-methods'));

  const lines = Object.values(cart);
  const total = lines.reduce((t, l) => t + l.product.price * l.qty, 0);
  const add = (p: Product) => setCart((c) => ({ ...c, [p.id]: { product: p, qty: (c[p.id]?.qty ?? 0) + 1 } }));
  const remove = (id: number) => setCart(({ [id]: _, ...rest }) => rest);
  const setQty = (p: Product, qty: number) =>
    qty >= 1 ? setCart((c) => ({ ...c, [p.id]: { product: p, qty: Math.min(Math.floor(qty), 10_000) } })) : remove(p.id);

  const submit = () => run(async () => {
    const items = lines.map((l) => ({ productId: l.product.id, quantity: l.qty }));
    await api(`/stores/${store.id}/sales`, { method: 'POST', body: { paymentMethod: method, items } });
    router.back();
  });

  return (
    <Screen>
      <Field placeholder="Buscar produtos para adicionar…" value={q} onChangeText={setQ} autoCorrect={false} />
      <Err e={found.error} />
      <Card>
        {found.data?.items.map((p, i, a) => (
          <Row key={p.id} last={i === a.length - 1} onPress={() => add(p)}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontWeight: '600' }}>{p.name}</Text>
              <Muted>{money(p.price)} · estoque {p.stockQuantity}</Muted>
            </View>
            <Btn small variant="ghost" icon="add" label={`Adicionar ${p.name}`} onPress={() => add(p)} />
          </Row>
        ))}
        {found.data?.items.length === 0 && <Empty text="Nenhum produto encontrado." />}
        {found.data && found.data.total > found.data.items.length && <Muted>Mostrando {found.data.items.length} de {found.data.total}. Refine a busca para encontrar mais.</Muted>}
      </Card>

      <H3>Itens</H3>
      <Card>
        {lines.length === 0 && <Empty text="Nada adicionado ainda." />}
        {lines.map((l, i) => (
          <Row key={l.product.id} last={i === lines.length - 1}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontWeight: '600' }}>{l.product.name}</Text>
              <Muted>{money(l.product.price * l.qty)}</Muted>
            </View>
            <Btn small variant="ghost" icon="remove" label="Diminuir" onPress={() => setQty(l.product, l.qty - 1)} />
            <Text style={{ minWidth: 28, textAlign: 'center', fontWeight: '700', color: colors.ink }}>{l.qty}</Text>
            <Btn small variant="ghost" icon="add" label="Aumentar" onPress={() => setQty(l.product, l.qty + 1)} />
          </Row>
        ))}
      </Card>

      <H3>Forma de pagamento</H3>
      <Chips value={method} onChange={setMethod} options={(methods.data ?? [{ value: 'Pix', label: 'Pix' }]).map((m) => ({ value: m.value, label: m.label }))} />

      <Err e={error} />
      <Between>
        <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink }}>Total {money(total)}</Text>
      </Between>
      <Btn title="Registrar venda" disabled={lines.length === 0} loading={busy} onPress={submit} />
    </Screen>
  );
}
