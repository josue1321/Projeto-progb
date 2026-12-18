const pad = (n: number) => String(n).padStart(2, '0');

/** BRL, formatted by hand so it doesn't depend on Intl support in the JS engine. */
export const money = (n: number) => {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '-' : ''}R$ ${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${dec}`;
};

export const date = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const dateOnly = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

/** yyyy-mm-dd in local time. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Accepts "12,50" or "12.50". Returns NaN when it isn't a number. */
/** Rótulo em português para os status de venda (os valores da API continuam em inglês). */
export const statusLabel = (s: string) =>
  ({ Pending: 'Pendente', Paid: 'Paga', Cancelled: 'Cancelada' } as Record<string, string>)[s] ?? s;

export const parseDecimal = (s: string) => Number(s.trim().replace(',', '.'));
