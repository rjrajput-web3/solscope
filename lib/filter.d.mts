export const STABLES: Set<string>;
export const WRAPPED: Set<string>;
export const SOL_DERIVATIVES: Set<string>;
export const OTHER_CHAIN: Set<string>;
export function excludeReason(c: unknown, minVolumeUsd?: number): string | null;
export function explainExclude(
  c: unknown,
  minVolumeUsd?: number
): { rule: string; detail: string } | null;
export function isLongTailSolana(c: unknown): boolean;
