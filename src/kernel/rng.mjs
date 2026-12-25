/**
 * Deterministic Namespace-Forkable Seeded PRNG (FNV-1a + Mulberry32)
 * Guarantees sub-stream orthogonality: adding random calls in one domain
 * NEVER shifts random rolls in any other domain or phase.
 */

function fnv1aHash(str, basis = 0x811c9dc5) {
  let h = basis >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function mixSeed(seed) {
  let z = (seed + 0x9e3779b9) >>> 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
  return (z ^ (z >>> 16)) >>> 0;
}

export class SeededRng {
  #state;
  #baseSeed;

  constructor(seed) {
    const numeric = typeof seed === 'number' && Number.isInteger(seed)
      ? (seed >>> 0)
      : fnv1aHash(String(seed));
    this.#baseSeed = mixSeed(numeric) || 0x6d2b79f5;
    this.#state = this.#baseSeed;
  }

  get baseSeed() {
    return this.#baseSeed;
  }

  /**
   * Creates an isolated child PRNG stream derived purely from baseSeed + namespace.
   * Independent of how many times the parent stream has been consumed!
   */
  fork(namespace) {
    const childSeed = fnv1aHash(`${this.#baseSeed}::${namespace}`);
    return new SeededRng(childSeed);
  }

  /** Returns float in [0, 1) */
  nextFloat() {
    let t = (this.#state += 0x6d2b79f5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns integer in [min, max] inclusive */
  nextInt(min, max) {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError(`Invalid integer range [${min}, ${max}]`);
    }
    return min + Math.floor(this.nextFloat() * (max - min + 1));
  }

  /** Returns true with probability p in [0, 1] */
  chance(probability) {
    if (probability <= 0) return false;
    if (probability >= 1) return true;
    return this.nextFloat() < probability;
  }

  /** Picks one element deterministically from a non-empty array */
  pick(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new RangeError('Cannot pick from an empty array');
    }
    return items[this.nextInt(0, items.length - 1)];
  }
}
