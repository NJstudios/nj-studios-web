import sharp from "sharp";
// Deterministic panoramic sky and eight independent depth planes
const w = 2400,
  h = 1200,
  raw = Buffer.alloc(w * h * 3);
let seed = 35291;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t));
const stops = [
  [0, [13, 14, 24]],
  [0.28, [39, 40, 72]],
  [0.52, [96, 87, 153]],
  [0.69, [179, 140, 192]],
  [0.8, [252, 167, 139]],
  [0.89, [255, 213, 160]],
  [1, [255, 208, 175]],
];
const ns = Array.from({ length: 4096 }, rand);
const noise = (x) => {
  const a = Math.floor(x),
    t = x - a;
  return ns[a & 4095] * (1 - t) + ns[(a + 1) & 4095] * t - 0.5;
};
const fb = (x, n, p = 0.53) => {
  let y = 0,
    f = 1;
  for (let i = 0; i < n; i++) {
    y += noise(x) * f;
    x = x * 2.07 + 129;
    f *= p;
  }
  return y;
};
const ink = [
  [158, 114, 157],
  [133, 94, 145],
  [100, 77, 131],
  [76, 58, 103],
  [52, 44, 81],
  [37, 32, 61],
  [23, 22, 40],
  [14, 15, 23],
];
const hills = ink.map((col, i) =>
  Array.from({ length: w }, (_, x) => {
    const u = x / w,
      edge = Math.abs(u - 0.54) * 2;
    return (
      h *
      (0.718 +
        i * 0.039 -
        (0.21 + 0.015 * Math.sin(i)) * edge ** 1.55 +
        (0.08 + 0.07 * edge) * fb(30 * i + u * (5 - i * 0.32), 10, 0.56) +
        0.028 * Math.sin(11 * u + i * 3.6))
    );
  }),
);
for (let x = 0; x < w; x++) {
  const u = x / w,
    depth = hills.map((a) => a[x]);
  for (let y = 0; y < h; y++) {
    const v = y / h,
      edge = Math.abs(u - 0.54) * 2;
    const k = clamp(v - 0.17 * edge ** 1.75 + 0.009 * fb(v * 23 + u * 0.81, 5));
    let j = 1;
    while (stops[j][0] < k) j++;
    let c = mix(
      stops[j - 1][1],
      stops[j][1],
      (k - stops[j - 1][0]) / (stops[j][0] - stops[j - 1][0]),
    );
    c = mix(
      c,
      [255, 189, 147],
      0.58 * Math.exp(-((u - 0.54) ** 2 * 12 + (v - 0.734) ** 2 * 60)),
    );
    for (let i = 7; i >= 0; i--)
      if (y >= depth[i]) {
        const fog =
          0.35 *
          Math.exp(-((u - 0.54) ** 2 * 9 + (v - 0.74) ** 2 * 70)) *
          (1 - i / 8);
        c = mix(
          ink[i],
          [255, 182, 153],
          fog + 0.06 * Math.min(1, (y - depth[i]) / 65) * (1 - i / 8),
        );
        break;
      }
    const t = (rand() - 0.5) * 11;
    const star = rand() < 0.00084 && v < 0.54 ? rand() * 145 : 0;
    c = mix(c, [14, 15, 23], (v - 0.77) / 0.21);
    for (let l = 0; l < 3; l++)
      raw[(y * w + x) * 3 + l] = Math.max(0, Math.min(255, c[l] + t + star));
  }
}
await sharp(raw, { raw: { width: w, height: h, channels: 3 } })
  .webp({ quality: 91 })
  .toFile("public/horizon.webp");
