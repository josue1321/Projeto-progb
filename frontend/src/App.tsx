import { useState } from 'react';
import { getAuth, setAuth } from './api';
import type { Auth as AuthData, MyStore } from './types';
import AppHeader from './components/AppHeader';
import AuthForm from './features/auth/AuthForm';
import StoresPage from './features/stores/StoresPage';
import CreateStore from './features/stores/CreateStore';
import StoreView from './features/store/StoreView';

export default function App() {
  const [auth, setAuthState] = useState<AuthData | null>(getAuth());
  const [store, setStore] = useState<MyStore | null>(null);
  const [creating, setCreating] = useState(false);
  const login = (a: AuthData) => {
    setAuth(a);
    setAuthState(a);
  };
  const logout = () => {
    setAuth(null);
    setAuthState(null);
    setStore(null);
    setCreating(false);
  };
  const home = () => {
    setStore(null);
    setCreating(false);
  };

  if (!auth) return <AuthForm onAuth={login} />;
  return (
    <>
      <AppHeader name={auth.name} storeName={store?.name} onHome={home} onLogout={logout} />
      <main>
        {store ? (
          <StoreView store={store} onDeleted={home} />
        ) : creating ? (
          <CreateStore
            onBack={() => setCreating(false)}
            onCreated={(s) => {
              setCreating(false);
              setStore(s);
            }}
          />
        ) : (
          <StoresPage onPick={setStore} onCreate={() => setCreating(true)} />
        )}
      </main>
    </>
  );
}
