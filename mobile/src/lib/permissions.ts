// Mirrors Permissions.Descriptions in the API (needed before a store exists, when /roles/permissions isn't reachable yet).
export const PERMISSIONS = [
  { name: "products.view", description: "Ver produtos e estoque" },
  {
    name: "products.manage",
    description: "Criar, editar e excluir produtos (inclui visualizar)",
  },
  {
    name: "sales.create",
    description: "Registrar vendas e marcar as próprias vendas como pagas ou canceladas",
  },
  {
    name: "sales.view_all",
    description: "Ver e atualizar todas as vendas da loja, não apenas as próprias",
  },
  {
    name: "sales.cancel_paid",
    description: "Cancelar uma venda paga (o estoque é restaurado)",
  },
  {
    name: "members.view",
    description: "Ver os membros, funções e convites pendentes da loja",
  },
  {
    name: "members.manage",
    description:
      "Convidar pessoas, revogar convites, alterar funções dos membros e remover membros (inclui visualizar)",
  },
];

/** Descrição traduzida de uma permissão; usa o texto da API se não houver tradução local. */
export const permissionText = (name: string, fallback = "") =>
  PERMISSIONS.find((p) => p.name === name)?.description ?? fallback;
