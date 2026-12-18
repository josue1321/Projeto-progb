import { useState } from 'react';
import { Text, View } from 'react-native';
import { BrandMark, Btn, Err, Field, H1, Muted, PasswordField, Screen } from '../src/components/ui';
import { useAct } from '../src/lib/hooks';
import { useAuth } from '../src/lib/auth';
import { colors, space } from '../src/lib/theme';

export default function Login() {
  const { signIn } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [local, setLocal] = useState('');
  const { run, error, busy } = useAct();
  const register = mode === 'register';

  const submit = () => {
    if (!email.trim() || password.length < 8 || (register && !name.trim())) {
      setLocal(register && !name.trim() ? 'Informe seu nome.' : 'Informe um e-mail válido e uma senha de pelo menos 8 caracteres.');
      return;
    }
    if (register && confirm !== password) { setLocal('As senhas não coincidem.'); return; }
    setLocal('');
    void run(() => signIn(mode, register ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password }));
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ gap: space.xl, paddingTop: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <BrandMark size={40} />
          <Text style={{ fontSize: 26, fontWeight: '800', letterSpacing: -1, color: colors.ink }}>Giro</Text>
        </View>
        <View style={{ gap: 6 }}>
          <H1>{register ? 'Crie sua conta' : 'Entrar no Giro'}</H1>
          <Muted>{register ? 'Configure seu perfil e comece a montar sua loja.' : 'Informe seus dados para continuar para o seu espaço de trabalho.'}</Muted>
        </View>

        <View style={{ gap: space.md }}>
          {register && <Field placeholder="Nome completo" value={name} onChangeText={setName} maxLength={50} autoComplete="name" />}
          <Field placeholder="Endereço de e-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          <PasswordField placeholder="Senha (mín. 8)" value={password} onChangeText={setPassword} autoComplete={register ? 'new-password' : 'current-password'} />
          {register && <PasswordField placeholder="Confirmar senha" value={confirm} onChangeText={setConfirm} />}
        </View>

        <Err e={local || error} />
        <Btn title={register ? 'Criar conta' : 'Entrar'} onPress={submit} loading={busy} />
        <Btn variant="ghost" title={register ? 'Já tem uma conta? Entrar' : 'Novo no Giro? Crie uma conta'}
          onPress={() => { setMode(register ? 'login' : 'register'); setLocal(''); }} />
      </View>
    </Screen>
  );
}
