import { useState, type FormEvent } from 'react';
import { useAct } from '../../hooks/useAct';
import Err from '../../components/Err';
import { PERMISSIONS, permDescription, permFull } from '../../permissions';
import type { MyStore } from '../../types';
import type { DraftMember, DraftRole } from './draft';
import { setUpStore } from './setUpStore';

let nextKey = 1;

export default function CreateStore({
  onCreated,
  onBack,
}: {
  onCreated: (s: MyStore) => void;
  onBack: () => void;
}) {
  const [name, setName] = useState("");
  const [roles, setRoles] = useState<DraftRole[]>([]);
  const [members, setMembers] = useState<DraftMember[]>([]);
  const [localError, setLocalError] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [created, setCreated] = useState<MyStore | null>(null);
  const [busy, setBusy] = useState(false);
  const [run, error] = useAct();

  const patchRole = (key: number, patch: Partial<DraftRole>) =>
    setRoles((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const togglePerm = (r: DraftRole, p: string) =>
    patchRole(r.key, {
      permissions: r.permissions.includes(p)
        ? r.permissions.filter((x) => x !== p)
        : [...r.permissions, p],
    });
  const removeRole = (key: number) => {
    setRoles((rs) => rs.filter((r) => r.key !== key));
    setMembers((ms) =>
      ms.map((m) => (m.role === key ? { ...m, role: "" } : m)),
    );
  };
  const patchMember = (key: number, patch: Partial<DraftMember>) =>
    setMembers((ms) => ms.map((m) => (m.key === key ? { ...m, ...patch } : m)));

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const names = roles.map((r) => r.name.trim().toLowerCase());
    if (new Set([...names, "admin"]).size !== names.length + 1) {
      setLocalError('Os nomes dos cargos devem ser únicos e diferentes de "Admin".');
      return;
    }
    setLocalError("");
    setBusy(true);
    void run(async () => {
      const { store, problems: found } = await setUpStore(name, roles, members);

      if (found.length === 0) onCreated(store);
      else {
        setProblems(found);
        setCreated(store);
      }
    }).finally(() => setBusy(false));
  };

  if (created)
    return (
      <div className="card create">
        <h2>"{created.name}" foi criada</h2>
        <p>
          Alguns itens opcionais não puderam ser configurados (você pode refazê-los
          na aba Equipe da loja):
        </p>
        <ul>
          {problems.map((p) => (
            <li key={p} className="err">
              {p}
            </li>
          ))}
        </ul>
        <button onClick={() => onCreated(created)}>Abrir loja</button>
      </div>
    );

  return (
    <form className="card create" onSubmit={submit}>
      <div className="between">
        <h2>Nova loja</h2>
        <button type="button" className="ghost" onClick={onBack}>
          Voltar
        </button>
      </div>
      <label>
        Nome
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="ex.: Mercado Central"
          maxLength={200}
          required
          autoFocus
        />
      </label>

      <div className="between">
        <h3>
          Cargos <span className="tag">opcional</span>
        </h3>
        <button
          type="button"
          className="ghost"
          onClick={() =>
            setRoles([...roles, { key: nextKey++, name: "", permissions: [] }])
          }
        >
          + Adicionar cargo
        </button>
      </div>
      <p className="muted">
        Você se torna o Admin da loja. Defina cargos extras (ex.: Caixa) e
        escolha o que eles podem fazer.
      </p>
      {roles.map((r) => (
        <div className="draft" key={r.key}>
          <div className="row">
            <input
              value={r.name}
              onChange={(e) => patchRole(r.key, { name: e.target.value })}
              placeholder="Nome do cargo"
              maxLength={50}
              required
            />
            <button
              type="button"
              className="danger"
              onClick={() => removeRole(r.key)}
            >
              Remover
            </button>
          </div>
          <div className="perms">
            {PERMISSIONS.map((p) => (
              <label key={p.name} className="check">
                <input
                  type="checkbox"
                  checked={r.permissions.includes(p.name)}
                  onChange={() => togglePerm(r, p.name)}
                />
                <span>
                  <b>{permFull(p.name)}</b>
                  <br />
                  <span className="muted">{permDescription(p)}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      ))}

      <div className="between">
        <h3>
          Membros <span className="tag">opcional</span>
        </h3>
        <button
          type="button"
          className="ghost"
          onClick={() =>
            setMembers([...members, { key: nextKey++, email: "", role: "" }])
          }
        >
          + Convidar membro
        </button>
      </div>
      <p className="muted">
        Os convites são enviados assim que a loja é criada. Cada pessoa aceita
        pela própria conta.
      </p>
      {members.map((m) => (
        <div className="row" key={m.key}>
          <input
            type="email"
            value={m.email}
            onChange={(e) => patchMember(m.key, { email: e.target.value })}
            placeholder="E-mail"
            maxLength={255}
            required
          />
          <select
            required
            value={String(m.role)}
            onChange={(e) =>
              patchMember(m.key, {
                role:
                  e.target.value === ""
                    ? ""
                    : e.target.value === "admin"
                      ? "admin"
                      : Number(e.target.value),
              })
            }
          >
            <option value="">Escolher cargo…</option>
            <option value="admin">Admin</option>
            {roles
              .filter((r) => r.name.trim())
              .map((r) => (
                <option key={r.key} value={r.key}>
                  {r.name.trim()}
                </option>
              ))}
          </select>
          <button
            type="button"
            className="danger"
            onClick={() => setMembers(members.filter((x) => x.key !== m.key))}
          >
            Remover
          </button>
        </div>
      ))}

      <Err e={localError || error} />
      <button disabled={busy}>{busy ? "Criando…" : "Criar loja"}</button>
    </form>
  );
}
