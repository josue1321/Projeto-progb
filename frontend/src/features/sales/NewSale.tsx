import { useState, useEffect, useRef } from 'react';
import { api } from '../../api';
import { useLoad } from '../../hooks/useLoad';
import { useAct } from '../../hooks/useAct';
import Err from '../../components/Err';
import Modal from '../../components/Modal';
import { PlusIcon, TrashIcon } from '../../components/icons';
import { money } from '../../lib/format';
import type { MyStore, Paged, PaymentMethod, Product, Sale } from '../../types';

type Item = Pick<Product, 'id' | 'name' | 'price'>;
type CartLine = { product: Item; qty: number };

const PAYMENT_LABEL: Record<string, string> = {
  Pix: 'Pix',
  Cash: 'Dinheiro',
  CreditCard: 'Cartão de crédito',
  DebitCard: 'Cartão de débito',
  BankTransfer: 'Transferência bancária',
  Boleto: 'Boleto',
};

export default function NewSale({ store, sale, onClose, onSaved }: { store: MyStore; sale?: Sale; onClose: () => void; onSaved: () => void }) {
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [cart, setCart] = useState<Record<number, CartLine>>(() => Object.fromEntries(
    (sale?.items ?? []).map((i) => [i.productId, { product: { id: i.productId, name: i.productName, price: i.unitPrice }, qty: i.quantity }]),
  ));
  const [kind, setKind] = useState(sale && sale.adjustment > 0 ? 'increase' : 'discount');
  const [unit, setUnit] = useState(sale?.adjustment ? 'amount' : 'percent');
  const [value, setValue] = useState(sale?.adjustment ? String(Math.abs(sale.adjustment)) : '');
  const [method, setMethod] = useState(sale?.paymentMethod ?? 'Pix');
  const [run, error] = useAct();

  useEffect(() => { const t = setTimeout(() => setSearch(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!pickerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);
  const [found, , e1] = useLoad(
    () => (search ? api<Paged<Product>>(`/stores/${store.id}/products?search=${encodeURIComponent(search)}&pageSize=8`) : Promise.resolve(null)),
    [search],
  );
  const [methods] = useLoad(() => api<PaymentMethod[]>('/payment-methods'));

  const lines = Object.values(cart);
  const subtotal = lines.reduce((t, l) => t + l.product.price * l.qty, 0);
  const change = Math.round((unit === 'percent' ? (subtotal * Number(value)) / 100 : Number(value)) * 100) / 100;
  const adjustment = kind === 'discount' ? -change : change;
  const total = Math.round((subtotal + adjustment) * 100) / 100;
  const add = (p: Product) => {
    const price = sale?.items.find((i) => i.productId === p.id)?.unitPrice ?? p.price;
    setCart((c) => ({ ...c, [p.id]: { product: { ...p, price }, qty: (c[p.id]?.qty ?? 0) + 1 } }));
    setQ('');
    setSearch('');
    setOpen(false);
  };
  const remove = (id: number) => setCart(({ [id]: _, ...rest }) => rest);
  const setQty = (p: Item, qty: number) => (qty >= 1 ? setCart((c) => ({ ...c, [p.id]: { product: p, qty: Math.min(Math.floor(qty), 10_000) } })) : remove(p.id));

  const submit = () => run(async () => {
    const items = lines.map((l) => ({ productId: l.product.id, quantity: l.qty }));
    const base = `/stores/${store.id}/sales`;
    await api(sale ? `${base}/${sale.id}` : base, { method: sale ? 'PUT' : 'POST', body: { paymentMethod: method, items, adjustment } });
    onSaved();
  });

  const showDropdown = open && q.trim().length > 0;

  return (
    <Modal title={sale ? `Editar venda #${sale.id}` : 'Nova venda'} onClose={onClose}>
      <div className="autocomplete" ref={pickerRef}>
        <input
          placeholder="Buscar produtos para adicionar…"
          value={q}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          autoFocus
        />
        <Err e={e1} />
        {showDropdown && (
          <div className="autocomplete-list" role="listbox">
            {found?.items.map((p) => (
              <button
                type="button"
                className="row autocomplete-item"
                role="option"
                key={p.id}
                onClick={() => add(p)}
              >
                <span>{p.name} <span className="muted">{money(p.price)} · estoque {p.stockQuantity}</span></span>
                <PlusIcon />
              </button>
            ))}
            {found?.items.length === 0 && <p className="muted">Nenhum produto encontrado.</p>}
            {found && found.total > found.items.length && <p className="muted">Exibindo {found.items.length} de {found.total}. Refine a busca para ver mais.</p>}
          </div>
        )}
      </div>

      <h3 style={{ margin: 0 }}>Itens</h3>
      {lines.length === 0 && <p className="muted">Nenhum item adicionado.</p>}
      {lines.map((l) => (
        <div className="row" key={l.product.id}>
          <span>{l.product.name}</span>
          <input type="number" min="1" max="10000" style={{ width: 80 }} value={l.qty} onChange={(e) => setQty(l.product, Number(e.target.value))} />
          <span>{money(l.product.price * l.qty)}</span>
          <button type="button" className="danger ib" title="Remover" aria-label={`Remover ${l.product.name}`} onClick={() => remove(l.product.id)}><TrashIcon /></button>
        </div>
      ))}

      <div className="row">
        <select aria-label="Tipo de ajuste" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="discount">Desconto</option><option value="increase">Acréscimo</option>
        </select>
        <input type="number" min="0" step="0.01" placeholder="0" aria-label="Valor do ajuste" value={value} onChange={(e) => setValue(e.target.value)} />
        <select aria-label="Unidade do ajuste" value={unit} onChange={(e) => setUnit(e.target.value)}>
          <option value="percent">%</option><option value="amount">R$</option>
        </select>
      </div>
      {adjustment !== 0 && <p className="muted">Subtotal {money(subtotal)}</p>}

      <Err e={total < 0 ? "O desconto não pode ser maior que o valor da venda." : error} />
      <div className="row">
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          {methods?.map((m) => (
            <option key={m.value} value={m.value}>
              {PAYMENT_LABEL[m.value] ?? m.label}
            </option>
          ))}
        </select>
        <b>Total {money(total)}</b>
        <button disabled={lines.length === 0 || total < 0 || change < 0} onClick={submit}>{sale ? 'Salvar alterações' : 'Registrar venda'}</button>
      </div>
    </Modal>
  );
}
