import { useState } from "react";
import { api } from "../../api";
import { useLoad } from "../../hooks/useLoad";
import { useAct } from "../../hooks/useAct";
import Err from "../../components/Err";
import Pager from "../../components/Pager";
import { PlusIcon } from "../../components/icons";
import { money, date } from "../../lib/format";
import type { Paged, Sale, SaleStatus } from "../../types";
import type { SectionProps } from "../store/types";
import NewSale from "./NewSale";

const STATUS_LABEL: Record<SaleStatus, string> = {
  Pending: "Pendente",
  Paid: "Paga",
  Cancelled: "Cancelada",
};

const PAYMENT_LABEL: Record<string, string> = {
  Pix: "Pix",
  Cash: "Dinheiro",
  CreditCard: "Cartão de crédito",
  DebitCard: "Cartão de débito",
  BankTransfer: "Transferência bancária",
  Boleto: "Boleto",
};

export default function Sales({ store, can }: SectionProps) {
  const base = `/stores/${store.id}/sales`;
  const [status, setStatus] = useState<SaleStatus | "">("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<{ sale?: Sale } | null>(null);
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
          <button onClick={() => setForm({})}>
            <PlusIcon /> Nova venda
          </button>
        )}
      </div>
      <Err e={e1 || error} />
      {form && (
        <NewSale
          store={store}
          sale={form.sale}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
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
          <span>
            {money(s.totalPrice)}
            {s.adjustment !== 0 && (
              <>
                <br />
                <span className="muted">
                  {s.adjustment < 0 ? "Desconto" : "Acréscimo"}{" "}
                  {money(Math.abs(s.adjustment))}
                </span>
              </>
            )}
          </span>
          <span className="muted">
            {PAYMENT_LABEL[s.paymentMethod] ?? s.paymentMethod}
          </span>
          <span className={`tag ${s.status}`}>{STATUS_LABEL[s.status]}</span>
          {s.status === "Pending" && can("sales.create") && (
            <>
              <button className="ghost" onClick={() => setForm({ sale: s })}>
                Editar
              </button>
              <button onClick={() => setSt(s.id, "Paid")}>Pagar</button>
              <button
                className="danger"
                onClick={() => setSt(s.id, "Cancelled")}
              >
                Cancelar
              </button>
            </>
          )}
          {s.status === "Paid" &&
            can("sales.create") &&
            can("sales.cancel_paid") && (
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
