import { useState } from "react";
import type { MyStore } from "../../types";
import type { Can } from "./types";
import Dashboard from "../dashboard/Dashboard";
import Products from "../products/Products";
import Sales from "../sales/Sales";
import Team from "../team/Team";
import Settings from "../settings/Settings";

type Tab = "Dashboard" | "Products" | "Sales" | "Team" | "Settings";

const TAB_LABEL: Record<Tab, string> = {
  Dashboard: "Painel",
  Products: "Produtos",
  Sales: "Vendas",
  Team: "Equipe",
  Settings: "Configurações",
};

export default function StoreView({
  store,
  onDeleted,
}: {
  store: MyStore;
  onDeleted: () => void;
}) {
  const isAdmin = store.role === "Admin";
  const can: Can = (p) => isAdmin || store.permissions.includes(p);
  const tabs: Tab[] = ["Dashboard"];
  if (can("products.view") || can("sales.create")) tabs.push("Products");
  if (can("sales.create") || can("sales.view_all")) tabs.push("Sales");
  if (can("members.view")) tabs.push("Team");
  if (isAdmin) tabs.push("Settings");
  const [tab, setTab] = useState<Tab | undefined>(tabs[0]);

  if (!tab)
    return (
      <div className="card">
        Seu cargo ainda não tem permissões nesta loja. Peça para um Admin
        atualizá-lo.
      </div>
    );
  return (
    <>
      <div className="tabs">
        {tabs.map((t) => (
          <button
            key={t}
            className={t === tab ? "on" : ""}
            onClick={() => setTab(t)}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>
      {tab === "Dashboard" && <Dashboard store={store} can={can} />}
      {tab === "Products" && <Products store={store} can={can} />}
      {tab === "Sales" && <Sales store={store} can={can} />}
      {tab === "Team" && <Team store={store} can={can} isAdmin={isAdmin} />}
      {tab === "Settings" && <Settings store={store} onDeleted={onDeleted} />}
    </>
  );
}
