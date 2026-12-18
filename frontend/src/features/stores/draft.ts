export type DraftRole = { key: number; name: string; permissions: string[] };
export type DraftMember = {
  key: number;
  email: string;
  role: "admin" | number | "";
};
