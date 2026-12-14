// Shared by Node ESM and Vite; keep this module dependency-free.
/**
 * #512: the canonical (order-independent) cache/request key for a pair of
 * ids -- sorted so that `FB-07`/`FB-08` and `FB-08`/`FB-07` (and the
 * query-less default, which always resolves to the same default pair)
 * land on the exact same server-side bucket/cache entry.
 */
export function canonicalPairKey(idX, idY) {
  return [idX, idY].sort().join("|");
}
