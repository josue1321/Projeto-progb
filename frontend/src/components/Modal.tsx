import { useEffect, useId, type ReactNode } from 'react';
import { XIcon } from './icons';

type Props = { title: string; onClose: () => void; children: ReactNode; className?: string };

/** Centered dialog over a dimmed backdrop. Closes on Esc, on the X button, or on a backdrop click. Locks page scroll while open. */
export default function Modal({ title, onClose, children, className = '' }: Props) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="between">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="ghost ib" onClick={onClose} aria-label="Close" title="Close"><XIcon /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
