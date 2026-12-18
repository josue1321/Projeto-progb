import { useMemo, useState, type FormEvent } from "react";
import Err from "../../components/Err";
import Modal from "../../components/Modal";
import { groupLabel, permDescription, permLabel } from "../../permissions";
import type { Permission } from "../../types";

export type RoleDraft = { id?: number; name?: string; permissions: string[] };

type Props = {
  role: RoleDraft;
  perms: Permission[] | null;
  error: string;
  saving?: boolean;
  onClose: () => void;
  onSave: (e: FormEvent<HTMLFormElement>) => void;
};

const NAME_MAX = 50;

type Group = {
  key: string;
  title: string;
  items: { perm: Permission; label: string }[];
};

function groupPermissions(perms: Permission[]): Group[] {
  const groups = new Map<string, Group>();
  for (const perm of perms) {
    const key = perm.name.split(".")[0];
    if (!groups.has(key))
      groups.set(key, { key, title: groupLabel(key), items: [] });
    groups.get(key)!.items.push({ perm, label: permLabel(perm.name) });
  }
  return [...groups.values()];
}

export default function RoleForm({
  role,
  perms,
  error,
  saving = false,
  onClose,
  onSave,
}: Props) {
  const isEdit = role.id !== undefined;
  const [name, setName] = useState(role.name ?? "");
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(role.permissions),
  );
  const groups = useMemo(() => (perms ? groupPermissions(perms) : []), [perms]);

  const toggle = (perm: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(perm)) next.add(perm);
      return next;
    });
  const setMany = (names: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      names.forEach((n) => (on ? next.add(n) : next.delete(n)));
      return next;
    });

  const total = perms?.length ?? 0;
  const count = perms?.filter((p) => selected.has(p.name)).length ?? 0;
  const dirty =
    name.trim() !== (role.name ?? "").trim() ||
    role.permissions.length !== selected.size ||
    role.permissions.some((p) => !selected.has(p));
  // Saving before permissions load would submit an empty list and wipe the role's permissions.
  const canSave =
    !saving && perms !== null && name.trim() !== "" && (!isEdit || dirty);

  return (
    <Modal
      title={isEdit ? "Editar cargo" : "Novo cargo"}
      onClose={onClose}
      className="modal-wide"
    >
      <form className="role-form" onSubmit={onSave}>
        <p className="muted">
          {isEdit
            ? "As alterações se aplicam a todos os membros que possuem este cargo."
            : "Dê um nome ao cargo e escolha o que os membros poderão fazer nesta loja."}
        </p>

        <label className="field">
          <span className="between">
            Nome
            <small className="muted">
              {name.length}/{NAME_MAX}
            </small>
          </span>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ex.: Caixa"
            maxLength={NAME_MAX}
            required
            autoFocus
          />
        </label>

        <section className="perm-section" aria-label="Permissões">
          <div className="between">
            <h3>
              Permissões{" "}
              {perms && (
                <span className="tag">
                  {count} de {total}
                </span>
              )}
            </h3>
            {perms && (
              <button
                type="button"
                className="link-button"
                onClick={() =>
                  setMany(
                    perms.map((p) => p.name),
                    count !== total,
                  )
                }
              >
                {count === total ? "Limpar tudo" : "Selecionar tudo"}
              </button>
            )}
          </div>

          {perms === null && <p className="muted">Carregando permissões…</p>}

          {groups.map((g) => {
            const names = g.items.map((i) => i.perm.name);
            const allOn = names.every((n) => selected.has(n));
            return (
              <fieldset className="perm-group" key={g.key}>
                <legend className="sr-only">{g.title}</legend>
                <div className="perm-group-head" aria-hidden="false">
                  <b>{g.title}</b>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setMany(names, !allOn)}
                  >
                    {allOn ? "Limpar" : "Selecionar tudo"}
                  </button>
                </div>
                {g.items.map(({ perm, label }) => (
                  <label className="perm" key={perm.name} title={perm.name}>
                    <input
                      type="checkbox"
                      name="perm"
                      value={perm.name}
                      checked={selected.has(perm.name)}
                      onChange={() => toggle(perm.name)}
                    />
                    <span>
                      <b>{label}</b>
                      <span className="muted">{permDescription(perm)}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            );
          })}

          {perms && count === 0 && (
            <p className="perm-note">
              Nenhuma permissão selecionada — membros com este cargo ainda não
              poderão fazer nada.
            </p>
          )}
        </section>

        <Err e={error} />

        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button disabled={!canSave}>
            {saving
              ? "Salvando…"
              : isEdit
                ? "Salvar alterações"
                : "Criar cargo"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
