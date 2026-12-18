import { api } from "../../api";
import { useLoad } from "../../hooks/useLoad";
import type { MyStore, StoreInfo } from "../../types";

export default function StoreCard({
  store,
  onPick,
}: {
  store: MyStore;
  onPick: (s: MyStore) => void;
}) {
  const [info] = useLoad(
    () => api<StoreInfo>(`/stores/${store.id}`),
    [store.id],
  );
  const isAdmin = store.role === "Admin";
  return (
    <div className="store" onClick={() => onPick(store)}>
      <div className="between">
        <h3>{store.name}</h3>
        <span className="tag">{store.role}</span>
      </div>
      <div className="details">
        <span>
          Membros <b>{info?.memberCount ?? "…"}</b>
        </span>
        <span>
          Criada em{" "}
          <b>
            {info ? new Date(info.createdAt).toLocaleDateString("pt-BR") : "…"}
          </b>
        </span>
        <span>
          Acesso{" "}
          <b>
            {isAdmin ? "Total" : `${store.permissions.length} permissão(ões)`}
          </b>
        </span>
      </div>
    </div>
  );
}
