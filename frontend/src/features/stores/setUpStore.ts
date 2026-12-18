import { api } from "../../api";
import type { MyStore, Role } from "../../types";
import type { DraftMember, DraftRole } from "./draft";

export async function setUpStore(
  name: string,
  roles: DraftRole[],
  members: DraftMember[],
) {
  const store = await api<MyStore>("/stores", {
    method: "POST",
    body: { name: name.trim() },
  });
  const found: string[] = [];
  const ids = new Map<number, number>();

  for (const role of roles) {
    try {
      const made = await api<Role>(`/stores/${store.id}/roles`, {
        method: "POST",
        body: { name: role.name.trim(), permissions: role.permissions },
      });
      ids.set(role.key, made.id);
    } catch (err) {
      found.push(`Role "${role.name}": ${(err as Error).message}`);
    }
  }

  let adminId: number | undefined;
  if (members.length) {
    try {
      adminId = (await api<Role[]>(`/stores/${store.id}/roles`)).find(
        (r) => r.isSystem,
      )?.id;
    } catch {}
  }
  for (const m of members) {
    const roleId =
      m.role === "admin"
        ? adminId
        : typeof m.role === "number"
          ? ids.get(m.role)
          : undefined;
    if (roleId === undefined) {
      found.push(`Invite ${m.email}: its role could not be set up.`);
      continue;
    }
    try {
      await api(`/stores/${store.id}/invites`, {
        method: "POST",
        body: { email: m.email.trim(), roleId },
      });
    } catch (err) {
      found.push(`Invite ${m.email}: ${(err as Error).message}`);
    }
  }

  return { store, problems: found };
}
