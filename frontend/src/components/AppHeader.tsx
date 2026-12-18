import BrandMark from './BrandMark';

type Props = { name: string; storeName?: string; onHome: () => void; onLogout: () => void };

export default function AppHeader({ name, storeName, onHome, onLogout }: Props) {
  return (
    <header className="app-header">
        <div className="header-inner">
          <button className="brand-button" onClick={onHome} aria-label="Ir para as lojas">
            <BrandMark />
            <span>Giro</span>
            {storeName && <><i /><small>{storeName}</small></>}
          </button>
          <div className="user-menu">
            <span className="avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
            <span className="user-name">{name}</span>
          <button className="ghost" onClick={onLogout}>
            Sair
          </button>
          </div>
        </div>
</header>
  );
}
