export const money = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const date = (d: string) => new Date(d).toLocaleString();
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const dayKey = (d: Date) => d.toLocaleDateString("pt-BR");
