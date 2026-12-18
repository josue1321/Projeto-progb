import type { Permission } from "./types";

// Mirrors Permissions.Descriptions in the API (needed before a store exists, when /roles/permissions isn't reachable yet).
export const PERMISSIONS = [
  { name: "products.view", description: "View products and stock" },
  {
    name: "products.manage",
    description: "Create, edit and delete products (includes viewing)",
  },
  {
    name: "sales.create",
    description: "Register sales and mark your own sales as paid or cancelled",
  },
  {
    name: "sales.view_all",
    description: "See and update every sale in the store, not only your own",
  },
  {
    name: "sales.cancel_paid",
    description: "Cancel a paid sale (stock is restored)",
  },
  {
    name: "members.view",
    description: "View the store's members, roles and pending invites",
  },
  {
    name: "members.manage",
    description:
      "Invite people, revoke invites, change members' roles and remove members (includes viewing)",
  },
];

// Portuguese texts for the permissions. Unknown (new) permissions fall back to the API's text.
const GROUPS_PT: Record<string, string> = {
  products: "Produtos",
  sales: "Vendas",
  members: "Membros",
};

const PT: Record<string, { label: string; description: string }> = {
  "products.view": { label: "Ver", description: "Ver produtos e estoque" },
  "products.manage": {
    label: "Gerenciar",
    description: "Criar, editar e excluir produtos (inclui visualizar)",
  },
  "sales.create": {
    label: "Registrar",
    description:
      "Registrar vendas e marcar as próprias vendas como pagas ou canceladas",
  },
  "sales.view_all": {
    label: "Ver todas",
    description: "Ver e atualizar todas as vendas da loja, não apenas as suas",
  },
  "sales.cancel_paid": {
    label: "Cancelar pagas",
    description: "Cancelar uma venda paga (o estoque é restaurado)",
  },
  "members.view": {
    label: "Ver",
    description: "Ver os membros, as funções e os convites pendentes da loja",
  },
  "members.manage": {
    label: "Gerenciar",
    description:
      "Convidar pessoas, revogar convites, alterar a função dos membros e removê-los (inclui visualizar)",
  },
};

const humanize = (s: string) => {
  const t = s.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export const groupLabel = (key: string) => GROUPS_PT[key] ?? humanize(key);

export const permLabel = (name: string) =>
  PT[name]?.label ?? humanize(name.split(".").slice(1).join(".") || name);

export const permDescription = (p: Permission) =>
  PT[p.name]?.description ?? p.description;

/** e.g. "products.view" -> "Produtos · Ver" */
export const permFull = (name: string) =>
  `${groupLabel(name.split(".")[0])} · ${permLabel(name)}`;
