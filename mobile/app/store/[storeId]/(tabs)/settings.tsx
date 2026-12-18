import { useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Btn, Card, Err, Field, H2, Screen } from '../../../../src/components/ui';
import { api } from '../../../../src/lib/api';
import { useAct } from '../../../../src/lib/hooks';
import { useStore } from '../../../../src/lib/store';
import { colors } from '../../../../src/lib/theme';

export default function Settings() {
  const { store } = useStore();
  const router = useRouter();
  const [typed, setTyped] = useState('');
  const { run, error, busy } = useAct();
  const remove = () => run(async () => {
    await api(`/stores/${store.id}`, { method: 'DELETE' });
    router.dismissAll();
    router.replace('/');
  });

  return (
    <Screen edges={[]}>
      <Card danger style={{ gap: 12 }}>
        <H2>Excluir loja</H2>
        <Text style={{ color: colors.ink, lineHeight: 21 }}>
          Isto exclui permanentemente <Text style={{ fontWeight: '700' }}>{store.name}</Text> com seus produtos, histórico de vendas, membros, funções e convites. Não é possível desfazer.
        </Text>
        <Err e={error} />
        <Field placeholder={`Digite "${store.name}" para confirmar`} value={typed} onChangeText={setTyped} autoCapitalize="none" autoCorrect={false} />
        <Btn variant="danger" icon="trash" title="Excluir loja" disabled={typed !== store.name} loading={busy} onPress={remove} />
      </Card>
    </Screen>
  );
}
