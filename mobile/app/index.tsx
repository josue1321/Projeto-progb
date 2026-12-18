import { Pressable, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Between, Btn, Card, Empty, Err, H1, H2, Loading, Muted, Row, Screen, Tag } from '../src/components/ui';
import { api } from '../src/lib/api';
import { useAct, useLoad, useReloadOnFocus } from '../src/lib/hooks';
import { useAuth } from '../src/lib/auth';
import { date, dateOnly } from '../src/lib/format';
import { colors, space } from '../src/lib/theme';
import type { MyInvite, MyStore, StoreInfo } from '../src/lib/types';

function StoreCard({ store, onPick }: { store: MyStore; onPick: () => void }) {
  const { data: info } = useLoad(() => api<StoreInfo>(`/stores/${store.id}`), [store.id]);
  const isAdmin = store.role === 'Admin';
  return (
    <Pressable onPress={onPick} style={({ pressed }) => [{
      padding: space.lg, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fbfcf8', gap: 10,
    }, pressed && { opacity: 0.7 }]}>
      <Between>
        <Text style={{ fontSize: 17, fontWeight: '700', color: colors.ink, flexShrink: 1 }}>{store.name}</Text>
        <Tag text={store.role} tone="brand" />
      </Between>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 4 }}>
        <Muted>Membros <Text style={{ color: colors.ink, fontWeight: '600' }}>{info?.memberCount ?? '…'}</Text></Muted>
        <Muted>Criada em <Text style={{ color: colors.ink, fontWeight: '600' }}>{info ? dateOnly(info.createdAt) : '…'}</Text></Muted>
        <Muted>Acesso <Text style={{ color: colors.ink, fontWeight: '600' }}>{isAdmin ? 'Total' : `${store.permissions.length} permissão(ões)`}</Text></Muted>
      </View>
    </Pressable>
  );
}

export default function Home() {
  const router = useRouter();
  const { auth, signOut } = useAuth();
  const stores = useLoad(() => api<MyStore[]>('/stores'));
  const invites = useLoad(() => api<MyInvite[]>('/invites'));
  const { run, error } = useAct();

  const reloadAll = async () => { await Promise.all([stores.reload(), invites.reload()]); };
  useReloadOnFocus(reloadAll);

  const open = (s: MyStore) => router.push(`/store/${s.id}`);
  const answer = (id: number, verb: 'accept' | 'decline') =>
    run(async () => {
      const s = await api<MyStore | undefined>(`/invites/${id}/${verb}`, { method: 'POST' });
      await reloadAll();
      if (s) open(s);
    });

  return (
    <>
      <Stack.Screen options={{
        headerRight: () => (
          <Pressable onPress={() => void signOut()} accessibilityLabel="Sair" hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Muted>{auth?.name.split(' ')[0]}</Muted>
            <Ionicons name="log-out-outline" size={22} color={colors.ink} />
          </Pressable>
        ),
      }} />
      <Screen onRefresh={reloadAll}>
        <View style={{ gap: 6 }}>
          <H1>Suas lojas</H1>
          <Muted>Escolha uma loja para continuar ou crie uma nova.</Muted>
        </View>
        <Btn title="Nova loja" icon="add" onPress={() => router.push('/create-store')} />

        <Card>
          <H2>Todas as lojas</H2>
          <Err e={stores.error || error} />
          {stores.loading && !stores.data && <Loading />}
          {stores.data?.map((s) => <StoreCard key={s.id} store={s} onPick={() => open(s)} />)}
          {stores.data?.length === 0 && <Empty text="Nenhuma loja ainda. Crie uma para começar." />}
        </Card>

        <Card>
          <H2>Convites</H2>
          <Err e={invites.error} />
          {invites.data?.map((i, idx) => (
            <Row key={i.id} last={idx === invites.data!.length - 1} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
              <Text style={{ fontWeight: '700', fontSize: 16, color: colors.ink }}>{i.storeName}</Text>
              <Muted>como {i.role} · por {i.invitedBy}{'\n'}expira em {date(i.expiresAt)}</Muted>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Btn small title="Aceitar" onPress={() => answer(i.id, 'accept')} style={{ flex: 1 }} />
                <Btn small variant="ghost" title="Recusar" onPress={() => answer(i.id, 'decline')} style={{ flex: 1 }} />
              </View>
            </Row>
          ))}
          {invites.data?.length === 0 && <Empty text="Nenhum convite pendente." />}
        </Card>
      </Screen>
    </>
  );
}
