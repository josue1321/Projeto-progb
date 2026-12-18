import { createContext, useContext, type ReactNode } from 'react';
import type { MyStore } from './types';

type Ctx = { store: MyStore; isAdmin: boolean; can: (permission: string) => boolean; reloadStore: () => Promise<unknown> };
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ store, reloadStore, children }: { store: MyStore; reloadStore: () => Promise<unknown>; children: ReactNode }) {
  const isAdmin = store.role === 'Admin';
  const can = (p: string) => isAdmin || store.permissions.includes(p);
  return <StoreCtx.Provider value={{ store, isAdmin, can, reloadStore }}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const v = useContext(StoreCtx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}
