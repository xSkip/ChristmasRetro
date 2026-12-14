/**
 * Secret Santa draw using Sattolo's algorithm: the result is a single cycle,
 * so nobody draws themselves, everyone gives and receives exactly once,
 * and the handover can follow the chain (A → B → C → … → A).
 * Returns assignment[giver] = receiver.
 */
export function drawSecretSanta(n: number, rng: () => number = Math.random): number[] {
  if (n < 2) throw new Error('Secret Santa needs at least 2 elves');
  const perm = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * i); // 0 <= j < i  (Sattolo)
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  // perm as a cyclic permutation: i -> perm[i]
  return perm;
}

export function isValidAssignment(assignment: number[]): boolean {
  const n = assignment.length;
  if (n < 2) return false;
  const seen = new Set<number>();
  for (let i = 0; i < n; i++) {
    const r = assignment[i];
    if (!Number.isInteger(r) || r < 0 || r >= n || r === i || seen.has(r)) return false;
    seen.add(r);
  }
  return true;
}

/** Handover order following the chain, starting with elf 0. */
export function handoverOrder(assignment: number[]): number[] {
  const order: number[] = [];
  const visited = new Set<number>();
  for (let startIdx = 0; startIdx < assignment.length; startIdx++) {
    let g = startIdx;
    while (!visited.has(g)) {
      visited.add(g);
      order.push(g);
      g = assignment[g];
    }
  }
  return order;
}
