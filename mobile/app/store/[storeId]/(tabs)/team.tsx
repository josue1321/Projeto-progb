import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Between, Btn, Card, Empty, Err, Field, H2, Muted, Row, Screen, Select, Sheet, Tag, confirmAction } from '../../../../src/components/ui';
import { api } from '../../../../src/lib/api';
import { date } from '../../../../src/lib/format';
import { useAct, useLoad } from '../../../../src/lib/hooks';
import { useStore } from '../../../../src/lib/store';
import { permissionText } from '../../../../src/lib/permissions';
import { colors, space } from '../../../../src/lib/theme';
import type { Invite, Member, Permission, Role } from '../../../../src/lib/types';

type RoleDraft = { id?: number; name?: string; permissions: string[] };

function RoleForm({ initial, perms, onSave, onClose, busy, error }: {
  initial: RoleDraft; perms: Permission[]; onSave: (body: object) => void; onClose: () => void; busy: boolean; error: string;
}) {
  const [name, setName] = useState(initial.name ?? '');
  const [held, setHeld] = useState<string[]>(initial.permissions);
  const [local, setLocal] = useState('');
  const toggle = (p: string) => setHeld((h) => (h.includes(p) ? h.filter((x) => x !== p) : [...h, p]));
  const submit = () => {
    if (!name.trim()) return setLocal('O nome da função é obrigatório.');
    setLocal('');
    onSave({ name: name.trim(), permissions: held });
  };
  return (
    <Sheet title={initial.id ? 'Editar função' : 'Nova função'} onClose={onClose}>
      <Field label="Nome" value={name} onChangeText={setName} maxLength={50} />
      {perms.map((p) => (
        <View key={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.ink }}>{p.name}</Text>
            <Muted>{permissionText(p.name, p.description)}</Muted>
          </View>
          <Switch value={held.includes(p.name)} onValueChange={() => toggle(p.name)} trackColor={{ true: colors.brand }} />
        </View>
      ))}
      <Err e={local || error} />
      <Btn title="Salvar" onPress={submit} loading={busy} />
    </Sheet>
  );
}

export default function Team() {
  const { store, can, isAdmin } = useStore();
  const base = `/stores/${store.id}`;
  const manage = can('members.manage');
  const members = useLoad(() => api<Member[]>(`${base}/members`), [store.id]);
  const invites = useLoad(() => api<Invite[]>(`${base}/invites`), [store.id]);
  const roles = useLoad(() => api<Role[]>(`${base}/roles`), [store.id]);
  const perms = useLoad(() => api<Permission[]>(`${base}/roles/permissions`), [store.id]);
  const [editRole, setEditRole] = useState<RoleDraft | null>(null);
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<number | ''>('');
  const { run, error, busy, clear } = useAct();

  const roleOptions = (roles.data ?? []).map((r) => ({ value: r.id, label: r.name }));
  const reloadAll = () => Promise.all([members.reload(), invites.reload(), roles.reload()]);

  const invite = () => {
    if (!email.trim() || inviteRole === '') return;
    void run(async () => {
      await api(`${base}/invites`, { method: 'POST', body: { email: email.trim(), roleId: inviteRole } });
      setEmail('');
      await invites.reload();
    });
  };
  const changeRole = (userId: number, roleId: number) =>
    run(async () => { await api(`${base}/members/${userId}`, { method: 'PUT', body: { roleId } }); await Promise.all([members.reload(), roles.reload()]); });
  const removeMember = (m: Member) =>
    confirmAction(`Remover ${m.name}?`, 'A pessoa perderá o acesso a esta loja.', () =>
      void run(async () => { await api(`${base}/members/${m.userId}`, { method: 'DELETE' }); await Promise.all([members.reload(), roles.reload()]); }), 'Remover');
  const revoke = (id: number) => run(async () => { await api(`${base}/invites/${id}`, { method: 'DELETE' }); await invites.reload(); });
  const saveRole = (body: object) => {
    const id = editRole?.id;
    void run(async () => {
      await api(id ? `${base}/roles/${id}` : `${base}/roles`, { method: id ? 'PUT' : 'POST', body });
      setEditRole(null);
      await Promise.all([roles.reload(), members.reload()]);
    });
  };
  const delRole = (r: Role) =>
    confirmAction(`Excluir função "${r.name}"?`, 'Os membros precisam ser realocados antes.', () =>
      void run(async () => { await api(`${base}/roles/${r.id}`, { method: 'DELETE' }); await roles.reload(); }), 'Excluir');

  return (
    <Screen onRefresh={reloadAll} edges={[]}>
      <Err e={members.error || invites.error || roles.error || (editRole ? '' : error)} />

      <Card>
        <H2>Membros</H2>
        {members.data?.map((m, i, a) => (
          <Row key={m.userId} last={i === a.length - 1} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
            <Between>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.ink }}>{m.name}</Text>
                <Muted>{m.email}</Muted>
              </View>
              {!manage && <Tag text={m.role} tone="brand" />}
            </Between>
            {manage && (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Select value={m.roleId} options={roleOptions} title={`Função de ${m.name}`} onChange={(v) => v !== m.roleId && void changeRole(m.userId, v)} />
                </View>
                <Btn variant="danger" icon="trash" label="Remover membro" onPress={() => removeMember(m)} />
              </View>
            )}
          </Row>
        ))}
      </Card>

      <Card>
        <H2>Convites pendentes</H2>
        {invites.data?.map((i, idx, a) => (
          <Row key={i.id} last={idx === a.length - 1}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontWeight: '600' }}>{i.email}</Text>
              <Muted>como {i.role} · expira em {date(i.expiresAt)}</Muted>
            </View>
            {manage && <Btn small variant="danger" icon="close" label="Revogar convite" onPress={() => revoke(i.id)} />}
          </Row>
        ))}
        {invites.data?.length === 0 && <Empty text="Nenhum." />}
        {manage && (
          <View style={{ gap: space.sm, marginTop: space.sm }}>
            <Field placeholder="E-mail para convidar" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            <Select value={inviteRole} options={roleOptions} onChange={setInviteRole} placeholder="Escolher função…" title="Convidar como" />
            <Btn title="Enviar convite" disabled={!email.trim() || inviteRole === ''} loading={busy} onPress={invite} />
          </View>
        )}
      </Card>

      <Card>
        <Between>
          <H2>Funções</H2>
          {isAdmin && <Btn small icon="add" title="Nova função" onPress={() => { clear(); setEditRole({ permissions: [] }); }} />}
        </Between>
        {roles.data?.map((r, i, a) => (
          <Row key={r.id} last={i === a.length - 1} style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Text style={{ fontWeight: '700', color: colors.ink }}>{r.name}</Text>
                {r.isSystem && <Tag text="sistema" />}
              </View>
              <Muted>{r.memberCount} membro(s) · {r.isSystem ? 'todas as permissões' : r.permissions.join(', ') || 'sem permissões'}</Muted>
            </View>
            {isAdmin && !r.isSystem && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Btn small variant="ghost" icon="pencil" label="Editar função" onPress={() => { clear(); setEditRole(r); }} />
                <Btn small variant="danger" icon="trash" label="Excluir função" onPress={() => delRole(r)} />
              </View>
            )}
          </Row>
        ))}
      </Card>

      {editRole && <RoleForm initial={editRole} perms={perms.data ?? []} onSave={saveRole} onClose={() => setEditRole(null)} busy={busy} error={error} />}
    </Screen>
  );
}
