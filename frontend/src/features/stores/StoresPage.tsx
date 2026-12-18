import { api } from "../../api";
import { useLoad } from "../../hooks/useLoad";
import { useAct } from "../../hooks/useAct";
import Err from "../../components/Err";
import { PlusIcon } from "../../components/icons";
import { date } from "../../lib/format";
import StoreCard from "./StoreCard";
import type { MyInvite, MyStore } from "../../types";

export default function StoresPage({
  onPick,
  onCreate,
}: {
  onPick: (s: MyStore) => void;
  onCreate: () => void;
}) {
  const [stores, reload, e1] = useLoad(() => api<MyStore[]>("/stores"));
  const [invites, reloadInv, e2] = useLoad(() => api<MyInvite[]>("/invites"));
  const [run, error] = useAct();

  const answer = (id: number, verb: "accept" | "decline") =>
    run(async () => {
      const s = await api<MyStore | undefined>(`/invites/${id}/${verb}`, {
        method: "POST",
      });
      await Promise.all([reloadInv(), reload()]);
      if (s) onPick(s);
    });

  return (
    <section className="stack">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1>Suas lojas</h1>
          <p className="muted">
            Escolha uma loja para continuar ou crie uma nova.
          </p>
        </div>
        <button onClick={onCreate}>
          <PlusIcon size={20} strokeWidth={2.5} /> Nova loja
        </button>
      </div>
      <div className="cols">
        <div className="card">
          <div className="between">
            <h2>Todas as lojas</h2>
            <button
              className="plus"
              onClick={onCreate}
              aria-label="Criar loja"
              title="Criar loja"
            >
              <PlusIcon size={20} strokeWidth={2.5} />
            </button>
          </div>
          <Err e={e1 || error} />
          {stores?.map((s) => (
            <StoreCard key={s.id} store={s} onPick={onPick} />
          ))}
          {stores?.length === 0 && (
            <p className="muted">
              Nenhuma loja ainda. Use o botão + para criar uma.
            </p>
          )}
        </div>
        <div className="card">
          <h2>Convites</h2>
          <Err e={e2} />
          {invites?.map((i) => (
            <div className="invite" key={i.id}>
              <b>{i.storeName}</b>
              <span className="muted">
                como {i.role} · por {i.invitedBy}
                <br />
                expira em {date(i.expiresAt)}
              </span>
              <div className="row">
                <button onClick={() => answer(i.id, "accept")}>Aceitar</button>
                <button
                  className="ghost"
                  onClick={() => answer(i.id, "decline")}
                >
                  Recusar
                </button>
              </div>
            </div>
          ))}
          {invites?.length === 0 && (
            <p className="muted">Nenhum convite pendente.</p>
          )}
        </div>
      </div>
    </section>
  );
}
