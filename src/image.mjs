// Browser-local, non-destructive processing of decoded, straight-alpha sRGB pixels.
// Inputs are display-referred. Highlight and shadow edits redistribute available
// values and cannot recover sensor samples missing from a JPEG.
const controls = [
  ["빛", "exposure", "노출", -4, 4, 0.1, "EV", 0],
  ["빛", "contrast", "대비", -100, 100, 1, "%", 0],
  ["빛", "shadows", "섀도우", -100, 100, 1, "%", 0],
  ["빛", "highlights", "하이라이트", -100, 100, 1, "%", 0],
  ["빛", "blacks", "블랙", -100, 100, 1, "%", 0],
  ["빛", "whites", "화이트", -100, 100, 1, "%", 0],
  ["빛", "curve", "톤 커브 중간점", 1, 99, 1, "%", 50],
  ["색", "temperature", "색온도 보정", -100, 100, 1, "%", 0],
  ["색", "tint", "틴트", -100, 100, 1, "%", 0],
  ["색", "hue", "색상 회전", -180, 180, 1, "°", 0],
  ["색", "saturation", "채도", -100, 100, 1, "%", 0],
  ["색", "lightness", "HSL 명도", -100, 100, 1, "%", 0],
  ["RGB 레벨", "redBlack", "빨강 입력 블랙", 0, 254, 1, "", 0],
  ["RGB 레벨", "redWhite", "빨강 입력 화이트", 1, 255, 1, "", 255],
  ["RGB 레벨", "greenBlack", "초록 입력 블랙", 0, 254, 1, "", 0],
  ["RGB 레벨", "greenWhite", "초록 입력 화이트", 1, 255, 1, "", 255],
  ["RGB 레벨", "blueBlack", "파랑 입력 블랙", 0, 254, 1, "", 0],
  ["RGB 레벨", "blueWhite", "파랑 입력 화이트", 1, 255, 1, "", 255],
  ["디테일", "denoise", "노이즈 감소", 0, 100, 1, "%", 0],
  ["디테일", "sharpen", "샤프닝", 0, 100, 1, "%", 0],
  ["디테일", "clarity", "부분 대비", -100, 100, 1, "%", 0],
  ["디테일", "dehaze", "디헤이즈", 0, 100, 1, "%", 0],
  ["부분 보정", "localExposure", "원형 마스크 노출", -4, 4, 0.1, "EV", 0],
  ["부분 보정", "maskX", "마스크 중심 가로", 0, 100, 1, "%", 50],
  ["부분 보정", "maskY", "마스크 중심 세로", 0, 100, 1, "%", 50],
  ["부분 보정", "maskRadius", "마스크 반경 · 짧은 변 기준", 1, 100, 1, "%", 35],
];

export const fields = controls.map(
  ([group, key, label, min, max, step, unit]) => ({
    group,
    key,
    label,
    min,
    max,
    step,
    unit,
  }),
);
export const editDefaults = Object.fromEntries(
  controls.map((row) => [row[1], row[7]]),
);

const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
function decode(n) {
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}
const encode = Uint8ClampedArray.from({ length: 16385 }, (_, i) => {
  const n = i / 16384;
  return 255 * (n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055);
});
const toByte = (v) => encode[clamp(Math.round(v * 16384), 0, 16384)];
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function normalize(settings) {
  const result = { ...editDefaults };
  for (const field of fields) {
    const value = settings?.[field.key];
    if (typeof value === "number" && Number.isFinite(value))
      result[field.key] = clamp(value, field.min, field.max);
  }
  return result;
}

function channelTable(black, white, gain) {
  // Coincident or reversed control points create a threshold at the black point.
  const interval = Math.max(1, white - black);
  return Float64Array.from(
    { length: 256 },
    (_, v) => decode(clamp((v - black) / interval)) * gain,
  );
}

function neighbors(x, y, w, h, radius, scratch) {
  scratch[0] = (y * w + Math.max(0, x - radius)) * 4;
  scratch[1] = (y * w + Math.min(w - 1, x + radius)) * 4;
  scratch[2] = (Math.max(0, y - radius) * w + x) * 4;
  scratch[3] = (Math.min(h - 1, y + radius) * w + x) * 4;
}
function localDetails(source, s) {
  const { width: w, height: h, data } = source;
  if (!s.denoise && !s.sharpen && !s.clarity) return data;
  const adjusted = new Uint8ClampedArray(data);
  const near = new Int32Array(4),
    far = new Int32Array(4);
  const radius = Math.max(2, Math.round(Math.min(w, h) * 0.012));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = (y * w + x) * 4;
      if (!data[at + 3]) continue;
      neighbors(x, y, w, h, 1, near);
      neighbors(x, y, w, h, radius, far);
      const center = luma(data[at], data[at + 1], data[at + 2]);
      let weightedR = data[at],
        weightedG = data[at + 1],
        weightedB = data[at + 2],
        totalWeight = 1;
      let nearSum = 0,
        nearCount = 0,
        farSum = 0,
        farCount = 0;
      for (let j = 0; j < 4; j++) {
        const n = near[j],
          f = far[j];
        if (data[n + 3]) {
          const neighborY = luma(data[n], data[n + 1], data[n + 2]);
          const difference = (neighborY - center) / 18;
          const weight = 1 / (1 + difference * difference);
          weightedR += weight * data[n];
          weightedG += weight * data[n + 1];
          weightedB += weight * data[n + 2];
          totalWeight += weight;
          nearSum += neighborY;
          nearCount++;
        }
        if (data[f + 3]) {
          farSum += luma(data[f], data[f + 1], data[f + 2]);
          farCount++;
        }
      }
      const correction =
        (nearCount ? (center - nearSum / nearCount) * s.sharpen * 0.017 : 0) +
        (farCount ? (center - farSum / farCount) * s.clarity * 0.009 : 0);
      const mix = s.denoise / 100;
      adjusted[at] =
        data[at] * (1 - mix) + (weightedR / totalWeight) * mix + correction;
      adjusted[at + 1] =
        data[at + 1] * (1 - mix) + (weightedG / totalWeight) * mix + correction;
      adjusted[at + 2] =
        data[at + 2] * (1 - mix) + (weightedB / totalWeight) * mix + correction;
    }
  }
  return adjusted;
}
function hsl(data, index, shift, saturation, lightness) {
  const r = data[index] / 255,
    g = data[index + 1] / 255,
    b = data[index + 2] / 255;
  const hi = Math.max(r, g, b),
    lo = Math.min(r, g, b),
    chroma = hi - lo;
  const light = (hi + lo) / 2;
  let hue = 0;
  if (chroma) {
    if (hi === r) hue = (g - b) / chroma;
    else if (hi === g) hue = 2 + (b - r) / chroma;
    else hue = 4 + (r - g) / chroma;
  }
  hue = (hue + shift / 60 + 12) % 6;
  const sat = chroma
    ? clamp((chroma / (1 - Math.abs(2 * light - 1))) * (1 + saturation / 100))
    : 0;
  const L = light + (lightness / 100) * (lightness >= 0 ? 1 - light : light);
  const amplitude = sat * Math.min(L, 1 - L);
  const channel = (n) => {
    const k = (n + hue * 2) % 12;
    return 255 * (L - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  data[index] = channel(0);
  data[index + 1] = channel(8);
  data[index + 2] = channel(4);
}

export function processImage(source, settings = {}) {
  const { width: w, height: h } = source;
  const s = normalize(settings),
    data = localDetails(source, s);
  const result = new ImageData(w, h),
    out = result.data;
  const hist = Array.from({ length: 3 }, () => Array(256).fill(0));
  const exposure = 2 ** s.exposure;
  const red = channelTable(
    s.redBlack,
    s.redWhite,
    exposure * Math.exp(s.temperature * 0.005 + s.tint * 0.002),
  );
  const green = channelTable(
    s.greenBlack,
    s.greenWhite,
    exposure * Math.exp(-s.tint * 0.003),
  );
  const blue = channelTable(
    s.blueBlack,
    s.blueWhite,
    exposure * Math.exp(-s.temperature * 0.005 + s.tint * 0.002),
  );
  const curve = Math.log(s.curve / 100) / Math.log(0.5);
  const contrast = 2 ** (s.contrast / 65);
  const maskRadius = Math.max(1, (Math.min(w, h) * s.maskRadius) / 100);
  const centerX = ((w - 1) * s.maskX) / 100,
    centerY = ((h - 1) * s.maskY) / 100;
  const hasTonal = s.shadows || s.highlights || s.blacks || s.whites;
  const hasHsl = s.hue || s.saturation || s.lightness;
  const neutral = fields.every(
    ({ key }) => s[key] === editDefaults[key] || key.startsWith("mask"),
  );
  let count = 0,
    black = 0,
    white = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = (y * w + x) * 4;
      out[at + 3] = data[at + 3];
      if (neutral || !data[at + 3]) {
        out[at] = data[at];
        out[at + 1] = data[at + 1];
        out[at + 2] = data[at + 2];
      } else {
        let r = red[data[at]],
          g = green[data[at + 1]],
          b = blue[data[at + 2]];
        if (s.dehaze) {
          // Approximate a neutral airlight veil from the darkest channel.
          const veil = Math.min(r, g, b, 0.65) * s.dehaze * 0.0065;
          r = (r - veil) / (1 - veil);
          g = (g - veil) / (1 - veil);
          b = (b - veil) / (1 - veil);
        }
        let gain = 1,
          lift = 0;
        if (s.localExposure) {
          const t = clamp(
            1 - Math.hypot(x - centerX, y - centerY) / maskRadius,
          );
          gain = 2 ** (s.localExposure * t * t * (3 - 2 * t));
        }
        if (hasTonal) {
          const luminance = clamp(luma(r, g, b) * gain);
          gain *=
            2 **
            (s.shadows * 0.014 * (1 - luminance) ** 4 +
              s.highlights * 0.014 * luminance ** 2 +
              s.whites * 0.012 * luminance ** 5);
          lift = s.blacks * 0.001 * (1 - luminance) ** 7;
        }
        out[at] = toByte(r * gain + lift);
        out[at + 1] = toByte(g * gain + lift);
        out[at + 2] = toByte(b * gain + lift);
        if (s.contrast || s.curve !== 50) {
          for (let i = 0; i < 3; i++) {
            const v = clamp((out[at + i] / 255 - 0.5) * contrast + 0.5);
            out[at + i] = 255 * v ** curve;
          }
        }
        if (hasHsl) hsl(out, at, s.hue, s.saturation, s.lightness);
      }
      if (!out[at + 3]) continue;
      count++;
      for (let i = 0; i < 3; i++) hist[i][out[at + i]]++;
      if (!out[at] && !out[at + 1] && !out[at + 2]) black++;
      if (out[at] === 255 && out[at + 1] === 255 && out[at + 2] === 255)
        white++;
    }
  }
  return {
    image: result,
    hist,
    black: (100 * black) / (count || 1),
    white: (100 * white) / (count || 1),
  };
}

// The APP1 segment bounds limit all TIFF offsets, including indirect ASCII and
// rational values. Only photography tags are exposed, with no GPS or maker notes.
const tiffTypes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
const fmt = (number, digits = 2) => String(Number(number.toFixed(digits)));
function extractTiff(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length;
  if (end < 8) return [];
  const endian = view.getUint16(0);
  if (endian !== 0x4949 && endian !== 0x4d4d) return [];
  const little = endian === 0x4949;
  const u16 = (offset) => view.getUint16(offset, little);
  const u32 = (offset) => view.getUint32(offset, little);
  if (u16(2) !== 42) return [];
  const values = new Map();
  const visited = new Set();
  const tags = new Set([
    0x010f, 0x0110, 0x0112, 0x0132, 0x829a, 0x829d, 0x8827, 0x8833, 0x9003,
    0x9204, 0x9209, 0x920a, 0xa002, 0xa003, 0xa405, 0xa433, 0xa434, 0x8769,
  ]);
  function directory(start, depth) {
    if (depth > 1 || start < 8 || start + 2 > end || visited.has(start)) return;
    visited.add(start);
    const entries = u16(start);
    if (start + 2 + 12 * entries > end) return;
    for (let i = 0; i < entries; i++) {
      const at = start + 2 + i * 12,
        tag = u16(at),
        type = u16(at + 2),
        length = u32(at + 4);
      if (!tags.has(tag) || !tiffTypes[type] || length < 1) continue;
      const size = tiffTypes[type] * length;
      const pos = size <= 4 ? at + 8 : u32(at + 8);
      if (pos + size > end) continue;
      if (tag === 0x8769) {
        if (type === 4 && length === 1) directory(u32(pos), depth + 1);
        continue;
      }
      let value;
      switch (type) {
        case 2: {
          const slice = bytes.subarray(pos, pos + Math.min(length, 256));
          const nul = slice.indexOf(0);
          value = new TextDecoder()
            .decode(nul === -1 ? slice : slice.subarray(0, nul))
            .replace(/[\u0000-\u001f\u007f]/g, "")
            .trim();
          break;
        }
        case 3:
          value = u16(pos);
          break;
        case 4:
          value = u32(pos);
          break;
        case 5:
        case 10: {
          const read = type === 5 ? u32 : (off) => view.getInt32(off, little);
          const denominator = read(pos + 4);
          if (denominator) value = read(pos) / denominator;
          break;
        }
        default:
          break;
      }
      if (value !== undefined && value !== "") values.set(tag, value);
    }
  }
  directory(u32(4), 0);
  const result = [];
  function textTag(tag, label) {
    const v = values.get(tag);
    if (typeof v === "string") result.push([label, v]);
  }
  function numberTag(tag, label, format) {
    const v = values.get(tag);
    if (typeof v === "number" && Number.isFinite(v))
      result.push([label, format(v)]);
  }
  textTag(0x010f, "카메라 제조사");
  textTag(0x0110, "카메라 모델");
  textTag(0xa433, "렌즈 제조사");
  textTag(0xa434, "렌즈 모델");
  numberTag(0x829a, "노출 시간", (v) =>
    v > 0 && v < 1 ? "1/" + fmt(1 / v, 1) + "초" : fmt(v, 4) + "초",
  );
  numberTag(0x829d, "조리개", (v) => "f/" + fmt(v));
  numberTag(values.has(0x8833) ? 0x8833 : 0x8827, "ISO", String);
  numberTag(0x9204, "노출 보정", (v) => fmt(v) + " EV");
  numberTag(0x920a, "초점거리", (v) => fmt(v) + " mm");
  numberTag(0xa405, "35mm 환산 초점거리", (v) =>
    v ? fmt(v) + " mm" : "미기록",
  );
  numberTag(0x9209, "플래시", (v) => (v & 1 ? "발광" : "미발광"));
  numberTag(0x0112, "EXIF 방향", String);
  numberTag(0xa002, "EXIF 가로", (v) => v + " px");
  numberTag(0xa003, "EXIF 세로", (v) => v + " px");
  textTag(values.has(0x9003) ? 0x9003 : 0x0132, "기록 시각");
  return result;
}

export async function readExif(file) {
  const bytes = async (start, end) =>
    new Uint8Array(await file.slice(start, end).arrayBuffer());
  const head = await bytes(0, 8);
  if (head.length < 8) return [];
  if (head[0] === head[1] && (head[0] === 0x49 || head[0] === 0x4d)) {
    return extractTiff(await bytes(0, 4 * 1024 * 1024));
  }
  if (head[0] !== 0xff || head[1] !== 0xd8) return [];
  // One bounded read avoids allocating a second copy of a large source photo.
  // Metadata usually precedes the first compressed scan.
  const header = await bytes(0, 4 * 1024 * 1024);
  let cursor = 2;
  while (cursor + 1 < header.length && header[cursor] === 0xff) {
    while (cursor < header.length && header[cursor] === 0xff) cursor++;
    const marker = header[cursor++];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (cursor + 2 > header.length) break;
    const size = header[cursor] * 256 + header[cursor + 1];
    const end = cursor + size,
      payload = cursor + 2;
    if (size < 2 || end > header.length) break;
    if (
      marker === 0xe1 &&
      size >= 16 &&
      header[payload] === 69 &&
      header[payload + 1] === 120 &&
      header[payload + 2] === 105 &&
      header[payload + 3] === 102 &&
      header[payload + 4] === 0 &&
      header[payload + 5] === 0
    ) {
      const tags = extractTiff(header.subarray(payload + 6, end));
      if (tags.length) return tags;
    }
    cursor = end;
  }
  return [];
}
