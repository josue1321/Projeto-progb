import type { MyStore } from "../../types";

export type Can = (permission: string) => boolean;
export type SectionProps = { store: MyStore; can: Can };
