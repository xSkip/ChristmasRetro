import { ELF_NAME_PARTS } from '../content/content';

export function randomElfName(rng: () => number = Math.random): string {
  const pick = (arr: string[]) => arr[Math.floor(rng() * arr.length)];
  const a = pick(ELF_NAME_PARTS.first) + pick(ELF_NAME_PARTS.second);
  let b = pick(ELF_NAME_PARTS.first) + pick(ELF_NAME_PARTS.second);
  if (b === a) b = pick(ELF_NAME_PARTS.first) + 'licht';
  return `${a} ${b.charAt(0).toUpperCase()}${b.slice(1)}`;
}

/** Validation for the elf list: 3–12 unique, non-empty names. Returns an error text or null. */
export function validateElves(elves: string[]): string | null {
  const cleaned = elves.map((e) => e.trim()).filter(Boolean);
  if (cleaned.length < 3) return 'Mindestens 3 Elfen nötig.';
  if (cleaned.length > 12) return 'Höchstens 12 Elfen möglich.';
  const lower = cleaned.map((e) => e.toLocaleLowerCase('de'));
  if (new Set(lower).size !== lower.length) return 'Jeder Elfenname darf nur einmal vorkommen.';
  return null;
}
