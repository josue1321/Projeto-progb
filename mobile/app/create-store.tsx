import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Between, Btn, Card, Err, Field, H3, Muted, Screen, Select } from '../src/components/ui';
import { api } from '../src/lib/api';
import { useAct } from '../src/lib/hooks';
import { PERMISSIONS } from '../src/lib/permissions';
import { colors, space } from '../src/lib/theme';
import type { MyStore, Role } from '../src/lib/types';

type DraftRole = { key: number; name: string; permissions: string[] };
type DraftMember = { key: number; email: string; role: 'admin' | number | '' };
let nextKey = 1;

export default function CreateStore() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [roles, setRoles] = useState<DraftRole[]>([]);
  const [members, setMembers] = useState<DraftMember[]>([]);
  const [localError, setLocalError] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const [created, setCreated] = useState<MyStore | null>(null);
  const { run, error, busy } = useAct();

  const patchRole = (key: number, patch: Partial<DraftRole>) => setRoles((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const togglePerm = (r: DraftRole, p: string) =>
    patchRole(r.key, { permissions: r.permissions.includes(p) ? r.permissions.filter((x) => x !== p) : [...r.permissions, p] });
  const removeRole = (key: number) => {
    setRoles((rs) => rs.filter((r) => r.key !== key));
    setMembers((ms) => ms.map((m) => (m.role === key ? { ...m, role: '' } : m)));
  };
  const patchMember = (key: number, patch: Partial<DraftMember>) => setMembers((ms) => ms.map((m) => (m.key === key ? { ...m, ...patch } : m)));

  const openStore = (s: MyStore) => router.replace(`/store/${s.id}`);

  const submit = () => {
    if (!name.trim()) { setLocalError('Dê um nome à loja.'); return; }
    if (roles.some((r) => !r.name.trim()) || members.some((m) => !m.email.trim() || m.role === '')) {
      setLocalError('Preencha o nome de cada função, o e-mail e a função de cada membro (ou remova as linhas vazias).');
      return;
    }
    const names = roles.map((r) => r.name.trim().toLowerCase());
    if (new Set([...names, 'admin']).size !== names.length + 1) {
      setLocalError('Os nomes das funções devem ser únicos e diferentes de "Admin".');
      return;
    }
    setLocalError('');
    void run(async () => {
      const store = await api<MyStore>('/stores', { method: 'POST', body: { name: name.trim() } });
      const found: string[] = [];
      const ids = new Map<number, number>();

      for (const r of roles) {
        try {
          const made = await api<Role>(`/stores/${store.id}/roles`, { method: 'POST', body: { name: r.name.trim(), permissions: r.permissions } });
          ids.set(r.key, made.id);
        } catch (err) {
          found.push(`Função "${r.name}": ${(err as Error).message}`);
        }
      }

      let adminId: number | undefined;
      if (members.length) {
        try { adminId = (await api<Role[]>(`/stores/${store.id}/roles`)).find((r) => r.isSystem)?.id; } catch { /* reported below */ }
      }
      for (const m of members) {
        const roleId = m.role === 'admin' ? adminId : typeof m.role === 'number' ? ids.get(m.role) : undefined;
        if (roleId === undefined) { found.push(`Convite para ${m.email}: não foi possível configurar a função.`); continue; }
        try {
          await api(`/stores/${store.id}/invites`, { method: 'POST', body: { email: m.email.trim(), roleId } });
        } catch (err) {
          found.push(`Convite para ${m.email}: ${(err as Error).message}`);
        }
      }

      if (found.length === 0) openStore(store);
      else { setProblems(found); setCreated(store); }
    });
  };

  if (created)
    return (
      <Screen>
        <Card>
          <H3>"{created.name}" foi criada</H3>
          <Muted>Alguns itens opcionais não puderam ser configurados. Você pode refazê-los na aba Equipe da loja.</Muted>
          {problems.map((p) => <Err key={p} e={p} />)}
          <Btn title="Abrir loja" onPress={() => openStore(created)} />
        </Card>
      </Screen>
    );

  const roleOptions = [
    { value: 'admin' as const, label: 'Admin' },
    ...roles.filter((r) => r.name.trim()).map((r) => ({ value: r.key, label: r.name.trim() })),
  ];

  return (
    <Screen>
      <Field label="Nome" value={name} onChangeText={setName} placeholder="ex.: Mercado Central" maxLength={200} />

      <Between>
        <H3>Funções <Muted>opcional</Muted></H3>
        <Btn small variant="ghost" icon="add" title="Adicionar função" onPress={() => setRoles([...roles, { key: nextKey++, name: '', permissions: [] }])} />
      </Between>
      <Muted>Você será o Admin da loja. Defina funções extras (ex.: Caixa) e escolha o que cada uma pode fazer.</Muted>
      {roles.map((r) => (
        <Card key={r.key}>
          <Field value={r.name} onChangeText={(t) => patchRole(r.key, { name: t })} placeholder="Nome da função" maxLength={50} />
          {PERMISSIONS.map((p) => (
            <View key={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.ink }}>{p.name}</Text>
                <Muted>{p.description}</Muted>
              </View>
              <Switch value={r.permissions.includes(p.name)} onValueChange={() => togglePerm(r, p.name)} trackColor={{ true: colors.brand }} />
            </View>
          ))}
          <Btn small variant="danger" title="Remover função" onPress={() => removeRole(r.key)} />
        </Card>
      ))}

      <Between>
        <H3>Membros <Muted>opcional</Muted></H3>
        <Btn small variant="ghost" icon="add" title="Convidar" onPress={() => setMembers([...members, { key: nextKey++, email: '', role: '' }])} />
      </Between>
      <Muted>Os convites são enviados depois que a loja for criada. Cada pessoa aceita pela própria conta.</Muted>
      {members.map((m) => (
        <Card key={m.key}>
          <Field value={m.email} onChangeText={(t) => patchMember(m.key, { email: t })} placeholder="E-mail" keyboardType="email-address" autoCapitalize="none" maxLength={255} />
          <Select<'admin' | number> value={m.role} options={roleOptions} onChange={(v) => patchMember(m.key, { role: v })} placeholder="Escolher função…" title="Função" />
          <Btn small variant="danger" title="Remover" onPress={() => setMembers(members.filter((x) => x.key !== m.key))} />
        </Card>
      ))}

      <Err e={localError || error} />
      <Btn title={busy ? 'Criando…' : 'Criar loja'} onPress={submit} loading={busy} />
      <View style={{ height: space.md }} />
    </Screen>
  );
}
