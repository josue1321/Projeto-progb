import { useState } from 'react';
import { Text, View } from 'react-native';
import { Btn, Card, Empty, Err, Field, Loading, Muted, Pager, Row, Screen, Sheet, Tag, Between, confirmAction } from '../../../../src/components/ui';
import { api } from '../../../../src/lib/api';
import { money, parseDecimal } from '../../../../src/lib/format';
import { useAct, useDebounced, useLoad } from '../../../../src/lib/hooks';
import { useStore } from '../../../../src/lib/store';
import { colors } from '../../../../src/lib/theme';
import type { Paged, Product } from '../../../../src/lib/types';

function ProductForm({ initial, onSave, onClose, busy, error }: {
  initial: Partial<Product>; onSave: (body: object) => void; onClose: () => void; busy: boolean; error: string;
}) {
  const [name, setName] = useState(initial.name ?? '');
  const [price, setPrice] = useState(initial.price !== undefined ? String(initial.price).replace('.', ',') : '');
  const [stock, setStock] = useState(initial.stockQuantity !== undefined ? String(initial.stockQuantity) : '');
  const [description, setDescription] = useState(initial.description ?? '');
  const [local, setLocal] = useState('');

  const submit = () => {
    const p = parseDecimal(price), st = Number(stock);
    if (!name.trim()) return setLocal('O nome é obrigatório.');
    if (!Number.isFinite(p) || p < 0) return setLocal('Informe um preço válido.');
    if (!Number.isInteger(st) || st < 0) return setLocal('O estoque deve ser um número inteiro, 0 ou mais.');
    setLocal('');
    onSave({ name: name.trim(), description: description.trim(), price: p, stockQuantity: st });
  };

  return (
    <Sheet title={initial.id ? 'Editar produto' : 'Novo produto'} onClose={onClose}>
      <Field label="Nome" value={name} onChangeText={setName} maxLength={200} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Field label="Preço" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0,00" /></View>
        <View style={{ flex: 1 }}><Field label="Estoque" value={stock} onChangeText={setStock} keyboardType="number-pad" placeholder="0" /></View>
      </View>
      <Field label="Descrição" value={description} onChangeText={setDescription} multiline maxLength={2000} />
      <Err e={local || error} />
      <Btn title="Salvar" onPress={submit} loading={busy} />
    </Sheet>
  );
}

export default function Products() {
  const { store, can } = useStore();
  const [q, setQ] = useState('');
  const search = useDebounced(q.trim(), 300);
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<Partial<Product> | null>(null);
  const base = `/stores/${store.id}/products`;
  const { data: d, error: e1, loading, reload } = useLoad(
    () => api<Paged<Product>>(`${base}?search=${encodeURIComponent(search)}&page=${page}&pageSize=10`), [store.id, search, page]);
  const { run, error, busy, clear } = useAct();
  const manage = can('products.manage');

  const save = (body: object) => {
    const id = edit?.id;
    void run(async () => {
      await api(id ? `${base}/${id}` : base, { method: id ? 'PUT' : 'POST', body });
      setEdit(null);
      await reload();
    });
  };
  const remove = (p: Product) =>
    confirmAction(`Excluir "${p.name}"?`, 'Esta ação não pode ser desfeita.', () => void run(async () => { await api(`${base}/${p.id}`, { method: 'DELETE' }); await reload(); }), 'Excluir');

  return (
    <Screen onRefresh={reload} edges={[]}>
      <Field placeholder="Buscar produtos…" value={q} onChangeText={(t) => { setQ(t); setPage(1); }} autoCorrect={false} />
      {manage && <Btn icon="add" title="Novo produto" onPress={() => { clear(); setEdit({}); }} />}
      <Err e={e1 || (edit ? '' : error)} />
      <Card>
        {loading && !d && <Loading />}
        {d?.items.map((p, i) => (
          <Row key={p.id} last={i === d.items.length - 1} style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontWeight: '700', fontSize: 15, color: colors.ink }}>{p.name}</Text>
              {p.description ? <Muted>{p.description}</Muted> : null}
              <Between style={{ justifyContent: 'flex-start', gap: 8, marginTop: 4 }}>
                <Text style={{ color: colors.ink, fontWeight: '600' }}>{money(p.price)}</Text>
                <Tag text={`estoque ${p.stockQuantity}`} tone={p.stockQuantity === 0 ? 'Cancelled' : p.stockQuantity <= 5 ? 'Pending' : undefined} />
              </Between>
            </View>
            {manage && (
              <View style={{ gap: 8 }}>
                <Btn small variant="ghost" icon="pencil" label="Editar" onPress={() => { clear(); setEdit(p); }} />
                <Btn small variant="danger" icon="trash" label="Excluir" onPress={() => remove(p)} />
              </View>
            )}
          </Row>
        ))}
        {d?.items.length === 0 && <Empty text={search ? 'Nenhum produto corresponde à busca.' : 'Nenhum produto ainda.'} />}
        {d && <Pager {...d} label="produtos" onPage={setPage} />}
      </Card>
      {edit && <ProductForm initial={edit} onSave={save} onClose={() => setEdit(null)} busy={busy} error={error} />}
    </Screen>
  );
}
