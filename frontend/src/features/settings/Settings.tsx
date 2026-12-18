import { useState, type FormEvent } from "react";
import { useLoad } from "../../hooks/useLoad";
import { api } from "../../api";
import { useAct } from "../../hooks/useAct";
import Err from "../../components/Err";
import { TrashIcon } from "../../components/icons";
import type { MyStore, StoreInfo } from "../../types";

function StockSettings({ store }: { store: MyStore }) {
  const [info, reload, e1] = useLoad(
    () => api<StoreInfo>(`/stores/${store.id}`),
    [store.id],
  );
  const [saved, setSaved] = useState(false);
  const [run, error] = useAct();

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const lowStockThreshold = Number(
      new FormData(e.currentTarget).get("threshold"),
    );
    setSaved(false);
    void run(async () => {
      await api(`/stores/${store.id}/settings`, {
        method: "PUT",
        body: { lowStockThreshold },
      });
      await reload();
      setSaved(true);
    });
  };

  return (
    <div className="card">
      <h2>Estoque baixo</h2>
      <p className="muted">
        Produtos com essa quantidade ou menos são listados como estoque baixo no
        painel.
      </p>
      <Err e={e1 || error} />
      {info && (
        <form className="row" onSubmit={save}>
          <input
            name="threshold"
            type="number"
            min="0"
            max="1000000"
            step="1"
            aria-label="Quantidade de estoque baixo"
            defaultValue={info.lowStockThreshold}
            onChange={() => setSaved(false)}
            required
          />
          <button>Salvar</button>
          {saved && <span className="muted">Salvo</span>}
        </form>
      )}
    </div>
  );
}

export default function Settings({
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
    <div className="stack">
      <StockSettings store={store} />
      <div className="card danger-zone">
        <h2>Excluir loja</h2>
        <p>
          Isso exclui permanentemente <b>{store.name}</b> junto com seus
          produtos, histórico de vendas, membros, cargos e convites. Essa ação
          não pode ser desfeita.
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
    </div>
  );
}
