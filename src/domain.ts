export const apertures = [1.4, 1.8, 2, 2.8, 4, 5.6, 8, 11, 16, 22];
export const times = [
  1 / 8000,
  1 / 4000,
  1 / 2000,
  1 / 1000,
  1 / 500,
  1 / 250,
  1 / 125,
  1 / 60,
  1 / 30,
  1 / 15,
  1 / 8,
  1 / 4,
  1 / 2,
  1,
  2,
  4,
  8,
  15,
  30,
];
export const isos = [100, 200, 400, 800, 1600, 3200, 6400, 12800];
export const sensors = [
  [36, 24],
  [23.6, 15.7],
  [17.3, 13],
  [44, 33],
  [13.2, 8.8],
  [9.6, 7.2],
] as const;
export const sensorNames = [
  "풀프레임",
  "APS-C",
  "마이크로포서드",
  "중형",
  "1인치형",
  "스마트폰",
];
export const lenses = [
  { name: "표준 줌", min: 24, max: 70, open: 2.8 },
  { name: "광각 줌", min: 14, max: 35, open: 4 },
  { name: "망원 줌", min: 70, max: 200, open: 4 },
  { name: "인물 단렌즈", min: 85, max: 85, open: 1.4 },
  { name: "매크로", min: 100, max: 100, open: 2.8 },
];
export const defaults = {
  scene: "landscape",
  mode: "M",
  meter: "평가",
  aperture: 8,
  time: 1 / 125,
  iso: 100,
  autoISO: false,
  maxISO: 6400,
  minTime: 1 / 60,
  comp: 0,
  nd: 0,
  focal: 35,
  width: 36,
  lens: 0,
  distance: 5,
  focus: 5,
  wb: 5500,
  light: 5500,
  tint: 0,
  ev: 13,
  speed: 0,
  position: 0.5,
  stabilization: true,
  cpl: 0,
  flash: 0,
  distortion: 0,
  aberration: 0,
  vignette: 0,
  rolling: 0,
  seed: 13,
  af: "MF",
  aspect: "3:2",
  resolution: 960,
  fps: 24,
  angle: 180,
  panning: 0,
  tilt: 0,
};
export type Camera = typeof defaults;
export const ev100 = (n: number, t: number) => Math.log2((n * n) / t);
export const opticalStops = (c: Camera) =>
  c.ev - ev100(c.aperture, c.time) - c.nd;
export const outputStops = (c: Camera) =>
  opticalStops(c) + Math.log2(c.iso / 100);
export const angleOfView = (size: number, f: number) =>
  (2 * Math.atan(size / (2 * f)) * 180) / Math.PI;
export const crop = (width: number, height: number) =>
  Math.hypot(36, 24) / Math.hypot(width, height);
export const ndTime = (seconds: number, stops: number) => seconds * 2 ** stops;
export const videoTime = (fps: number, degrees: number) =>
  degrees / (360 * fps);
export const shutter = (t: number) =>
  t >= 1 ? t + " s" : "1/" + Math.round(1 / t) + " s";
export const fmt = (n: number, digits = 2) =>
  Number.isFinite(n) ? Number(n.toFixed(digits)).toLocaleString("ko-KR") : "∞";
export function optics(f: number, n: number, sMeters: number, coc: number) {
  const s = sMeters * 1000,
    h = (f * f) / (n * coc) + f,
    k = h - f;
  return {
    hyper: h / 1000,
    near: (s * k) / (k + s - f) / 1000,
    far: s >= h ? Infinity : (s * k) / (k - s + f) / 1000,
    image: (f * s) / (s - f),
    magnification: f / (s - f),
    diameter: f / n,
    airy: 2.44 * 0.55 * n,
  };
}
export function normalize(input: unknown): Camera {
  const c = { ...defaults };
  if (!input || typeof input !== "object") return c;
  const data = input as Record<string, unknown>;
  const ranges: Record<string, number[]> = {
    ev: [-6, 20],
    time: [1 / 8000, 120],
    aperture: [1.4, 22],
    iso: [100, 12800],
    maxISO: [100, 12800],
    minTime: [1 / 8000, 1],
    comp: [-5, 5],
    nd: [0, 16],
    lens: [0, 4],
    focal: [14, 200],
    focus: [0.25, 100],
    distance: [0.25, 100],
    speed: [-30, 30],
    wb: [2000, 12000],
    light: [2000, 12000],
    tint: [-1, 1],
    position: [0, 1],
    flash: [0, 1],
    cpl: [0, 1],
    panning: [0, 1],
    rolling: [0, 1],
    distortion: [0, 1],
    aberration: [0, 1],
    vignette: [0, 1],
    seed: [1, 99999],
    fps: [1, 120],
    angle: [1, 360],
    tilt: [-30, 30],
  };
  for (const key of Object.keys(c) as (keyof Camera)[]) {
    const v = data[key];
    if (
      typeof v === "number" &&
      typeof c[key] === "number" &&
      Number.isFinite(v)
    ) {
      const [min, max] = ranges[key] ?? [-Infinity, Infinity];
      Object.assign(c, { [key]: Math.max(min, Math.min(max, v)) });
    } else if (
      typeof v === typeof c[key] &&
      (typeof v === "string" || typeof v === "boolean")
    )
      Object.assign(c, { [key]: v });
  }
  c.lens = Math.round(c.lens);
  const lens = lenses[c.lens];
  c.focal = Math.min(lens.max, Math.max(lens.min, c.focal));
  c.aperture = Math.max(lens.open, c.aperture);
  if (!sensors.some((s) => s[0] === c.width)) c.width = 36;
  if (![640, 960, 1440].includes(c.resolution)) c.resolution = 960;
  if (!["3:2", "16:9", "1:1", "4:3"].includes(c.aspect)) c.aspect = "3:2";
  if (!["M", "A", "S", "P", "AUTO", "Bulb", "영상"].includes(c.mode))
    c.mode = "M";
  return c;
}
export function meteredEV(c: Camera) {
  const contrast =
    c.scene === "backlit"
      ? 3
      : c.scene === "stars" || c.scene === "city"
        ? -2
        : 0;
  return (
    c.ev +
    ({
      평가: 0,
      "중앙 중점": -0.3 * contrast,
      스팟: -contrast,
      "하이라이트 중점": 1,
    }[c.meter] ?? 0)
  );
}
export function autoExposure(raw: Camera, meter = meteredEV(raw)): Camera {
  const c = normalize(raw),
    auto = c.autoISO || c.mode === "AUTO",
    target = meter - c.nd - c.comp;
  if (c.mode === "영상") c.time = videoTime(c.fps, c.angle);
  const candidates = (list: number[], fixed: number, enabled: boolean) =>
    enabled ? list : [fixed];
  const aa = candidates(
    apertures.filter((n) => n >= lenses[c.lens].open),
    c.aperture,
    ["P", "AUTO", "S"].includes(c.mode),
  );
  const tt = candidates(times, c.time, ["P", "AUTO", "A"].includes(c.mode));
  const ii = candidates(
    isos.filter((i) => i <= c.maxISO),
    c.iso,
    auto,
  );
  let best = Infinity,
    result = c;
  for (const aperture of aa)
    for (const time of tt)
      for (const iso of ii) {
        const error = Math.abs(
          ev100(aperture, time) - Math.log2(iso / 100) - target,
        );
        const score =
          error +
          0.025 * Math.abs(Math.log2(aperture / c.aperture)) +
          0.012 * Math.log2(iso / 100) +
          (auto ? 0.09 * Math.max(0, Math.log2(time / c.minTime)) : 0);
        if (score < best) {
          best = score;
          result = { ...c, aperture, time, iso };
        }
      }
  return result;
}
export function analysis(c: Camera) {
  const sensor = sensors.find((s) => s[0] === c.width) ?? sensors[0];
  const depth = optics(
    c.focal,
    c.aperture,
    c.focus,
    0.03 / crop(...([sensor[0], sensor[1]] as [number, number])),
  );
  const blur =
    ((Math.abs(c.speed) * (1 - c.panning) * c.time * c.focal) /
      c.distance /
      c.width) *
    c.resolution;
  return {
    depth,
    blur,
    stops: outputStops(c),
    inFocus: c.distance >= depth.near && c.distance <= depth.far,
  };
}
