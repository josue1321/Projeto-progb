import { useState, type FormEvent } from "react";
import { api } from "../../api";
import { useLoad } from "../../hooks/useLoad";
import { useAct } from "../../hooks/useAct";
import Err from "../../components/Err";
import { PlusIcon, PencilIcon, TrashIcon } from "../../components/icons";
import { date } from "../../lib/format";
import type { Invite, Member, Permission, Role } from "../../types";
import type { SectionProps } from "../store/types";
import { permFull } from "../../permissions";
import RoleForm, { type RoleDraft } from "./RoleForm";

export default function Team({
  store,
  can,
  isAdmin,
}: SectionProps & { isAdmin: boolean }) {
  const base = `/stores/${store.id}`;
  const manage = can("members.manage");
  const [members, loadM, e1] = useLoad(() => api<Member[]>(`${base}/members`));
  const [invites, loadI, e2] = useLoad(() => api<Invite[]>(`${base}/invites`));
  const [roles, loadR, e3] = useLoad(() => api<Role[]>(`${base}/roles`));
  const [perms] = useLoad(() => api<Permission[]>(`${base}/roles/permissions`));
  const [editRole, setEditRole] = useState<RoleDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [run, error] = useAct();

  const invite = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    void run(async () => {
      await api(`${base}/invites`, {
        method: "POST",
        body: {
          email: String(f.get("email")),
          roleId: Number(f.get("roleId")),
        },
      });
      form.reset();
      await loadI();
    });
  };
  const changeRole = (userId: number, roleId: string) =>
    run(async () => {
      await api(`${base}/members/${userId}`, {
        method: "PUT",
        body: { roleId: Number(roleId) },
      });
      await Promise.all([loadM(), loadR()]);
    });
  const removeMember = (m: Member) =>
    confirm(`Remover ${m.name}?`) &&
    run(async () => {
      await api(`${base}/members/${m.userId}`, { method: "DELETE" });
      await Promise.all([loadM(), loadR()]);
    });
  const revoke = (id: number) =>
    run(async () => {
      await api(`${base}/invites/${id}`, { method: "DELETE" });
      await loadI();
    });
  const saveRole = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: String(f.get("name")).trim(),
      permissions: f.getAll("perm").map(String),
    };
    const id = editRole?.id;
    setSaving(true);
    void run(async () => {
      await api(id ? `${base}/roles/${id}` : `${base}/roles`, {
        method: id ? "PUT" : "POST",
        body,
      });
      setEditRole(null);
      await Promise.all([loadR(), loadM()]);
    }).finally(() => setSaving(false));
  };
  const delRole = (r: Role) =>
    confirm(`Excluir o cargo "${r.name}"?`) &&
    run(async () => {
      await api(`${base}/roles/${r.id}`, { method: "DELETE" });
      await loadR();
    });

  return (
    <div className="stack">
      <Err e={e1 || e2 || e3 || error} />
      <div className="card">
        <h2>Membros</h2>
        {members?.map((m) => (
          <div className="row" key={m.userId}>
            <span>
              <b>{m.name}</b> <span className="muted">{m.email}</span>
            </span>
            {manage ? (
              <>
                <select
                  value={m.roleId}
                  onChange={(e) => changeRole(m.userId, e.target.value)}
                >
                  {roles?.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <button
                  className="danger ib"
                  title="Remover membro"
                  aria-label="Remover membro"
                  onClick={() => removeMember(m)}
                >
                  <TrashIcon />
                </button>
              </>
            ) : (
              <span className="tag">{m.role}</span>
            )}
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Convites pendentes</h2>
        {invites?.map((i) => (
          <div className="row" key={i.id}>
            <span>
              {i.email}{" "}
              <span className="muted">
                como {i.role} · expira em {date(i.expiresAt)}
              </span>
            </span>
            {manage && (
              <button
                className="danger ib"
                title="Revogar convite"
                aria-label="Revogar convite"
                onClick={() => revoke(i.id)}
              >
                <TrashIcon />
              </button>
            )}
          </div>
        ))}
        {invites?.length === 0 && <p className="muted">Nenhum.</p>}
        {manage && (
          <form className="row" onSubmit={invite}>
            <input
              name="email"
              type="email"
              placeholder="E-mail para convidar"
              required
            />
            <select name="roleId">
              {roles?.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <button>Convidar</button>
          </form>
        )}
      </div>

      <div className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>Cargos</h2>
          {isAdmin && (
            <button onClick={() => setEditRole({ permissions: [] })}>
              <PlusIcon /> Novo cargo
            </button>
          )}
        </div>
        {editRole && (
          <RoleForm
            role={editRole}
            perms={perms}
            error={error}
            saving={saving}
            onClose={() => setEditRole(null)}
            onSave={saveRole}
          />
        )}
        {roles?.map((r) => (
          <div className="row" key={r.id}>
            <span>
              <b>{r.name}</b>{" "}
              {r.isSystem && <span className="tag">sistema</span>}{" "}
              <span className="muted">
                {r.memberCount} {r.memberCount === 1 ? "membro" : "membros"} ·{" "}
                {r.isSystem
                  ? "todas as permissões"
                  : r.permissions.map((p) => permFull(p)).join(", ") ||
                    "sem permissões"}
              </span>
            </span>
            {isAdmin && !r.isSystem && (
              <>
                <button
                  className="ghost ib"
                  title="Editar"
                  aria-label="Editar"
                  onClick={() => setEditRole(r)}
                >
                  <PencilIcon />
                </button>
                <button
                  className="danger ib"
                  title="Excluir"
                  aria-label="Excluir"
                  onClick={() => delRole(r)}
                >
                  <TrashIcon />
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
