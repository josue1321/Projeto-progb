import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Btn, Card, Err, Loading, Screen, Muted } from '../../../src/components/ui';
import { api } from '../../../src/lib/api';
import { useLoad } from '../../../src/lib/hooks';
import { StoreProvider } from '../../../src/lib/store';
import { colors } from '../../../src/lib/theme';
import type { MyStore } from '../../../src/lib/types';

export default function StoreLayout() {
  const { storeId } = useLocalSearchParams<{ storeId: string }>();
  const router = useRouter();
  const { data, error, loading, reload } = useLoad(() => api<MyStore[]>('/stores'), [storeId]);
  const store = data?.find((s) => String(s.id) === storeId);

  if (loading && !data) return <Screen><Loading /></Screen>;
  if (!store)
    return (
      <Screen>
        <Card>
          <Err e={error} />
          <Muted>{error ? '' : "Esta loja não existe ou você não é mais membro."}</Muted>
          <Btn title="Voltar às lojas" onPress={() => router.replace('/')} />
        </Card>
      </Screen>
    );

  return (
    <StoreProvider store={store} reloadStore={reload}>
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.surface }, headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '800' }, headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.paper },
      }}>
        <Stack.Screen name="(tabs)" options={{ title: store.name, headerBackTitle: 'Lojas' }} />
        <Stack.Screen name="new-sale" options={{ title: 'Nova venda', presentation: 'modal' }} />
      </Stack>
    </StoreProvider>
  );
}
