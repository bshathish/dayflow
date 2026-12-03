// Deterministic image helpers. Picsum returns a stable image for a given seed.
export const picsum = (seed: string | number, w = 800, h = 600): string =>
  `https://picsum.photos/seed/${encodeURIComponent(String(seed))}/${w}/${h}`;

// Avatar uses dicebear for neutral monochrome portraits (no network-heavy call).
export const avatar = (seed: string, size = 64): string =>
  `https://api.dicebear.com/9.x/notionists-neutral/svg?seed=${encodeURIComponent(seed)}&size=${size}&backgroundColor=ecda6b,f6e474,feddbe,86e8f2`;
