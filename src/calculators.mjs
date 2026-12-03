import {
  angleOfView,
  crop,
  ev100,
  fmt,
  ndTime,
  optics,
  videoTime,
} from "./domain.ts";

const field = (key, label, unit, min, max, step, value) => ({
  key,
  label,
  unit,
  min,
  max,
  step,
  value,
});
const focal = field("f", "렌즈 초점거리", "mm", 4, 800, 1, 50);
const aperture = field("n", "조리개", "F", 1, 64, 0.1, 8);
const reciprocal = field("r", "셔터 분모 (1/n초)", "", 1, 8000, 1, 125);
const width = field("w", "센서 너비", "mm", 1, 100, 0.1, 36);
const height = field("h", "센서 높이", "mm", 1, 100, 0.1, 24);
const coc = field("c", "허용 착란원", "mm", 0.001, 0.1, 0.001, 0.03);
const distance = field("s", "초점 맞춘 거리", "m", 1, 200, 0.1, 5);
const fps = field("fps", "프레임레이트", "fps", 1, 240, 0.01, 24);
const cameraCrop = field("crop", "대각선 크롭팩터", "배", 0.5, 8, 0.01, 1.5);
const iso = field("iso", "ISO 감도", "", 25, 25600, 1, 100);
const distanceText = (n) => (Number.isFinite(n) ? fmt(n) + " m" : "무한대");
const idealLens =
  "공기 중 얇은 렌즈의 주평면을 기준으로 계산한다. 실제 다군 렌즈는 근거리에서 유효 초점거리가 달라질 수 있다.";
const empirical =
  "경험적 시작값이다. 실제 사진을 원하는 출력 크기로 확대해 허용할 흔들림을 판단한다.";

export const calculators = [
  {
    title: "노출 및 EV",
    en: "Exposure value",
    fields: [aperture, reciprocal, iso],
    calculate: ({ n, r, iso }) =>
      `설정 EV ${fmt(ev100(n, 1 / r))} · ISO 100 환산 측광값 ${fmt(ev100(n, 1 / r) - Math.log2(iso / 100))} EV`,
    formula:
      "EV = log₂(N²/t). 주어진 ISO에서 적정 노출이라고 가정한 장면의 EV₁₀₀ = EV − log₂(ISO/100).",
    example:
      "f/8, 1/125초는 설정 EV 약 12.97이다. ISO 400이라면 같은 출력에 해당하는 장면은 약 EV₁₀₀ 10.97이다.",
    note: "측광값 환산은 카메라가 보통 밝기로 재현한다고 가정한다. 설정값만으로 실제 장면의 휘도를 확정할 수 없다.",
  },
  {
    title: "노출 스톱 차이",
    en: "Stop difference",
    fields: [
      aperture,
      reciprocal,
      { ...aperture, key: "n2", label: "변경 후 조리개", value: 4 },
      { ...reciprocal, key: "r2", label: "변경 후 셔터 분모", value: 250 },
    ],
    calculate: ({ n, r, n2, r2 }) => {
      const ratio = (r / r2) * (n / n2) ** 2;
      return `센서면 광량 ${fmt(ratio, 4)}배 · ${fmt(Math.log2(ratio))} 스톱`;
    },
    formula: "H₂/H₁ = (t₂/t₁)(N₁/N₂)², 스톱 차이 = log₂(H₂/H₁).",
    example:
      "f/8 · 1/125초에서 f/4 · 1/250초로 바꾸면 조리개로 두 스톱 늘고 셔터로 한 스톱 줄어 합계 +1스톱이다.",
    note: "같은 장면과 렌즈 투과율을 가정한다. ISO 변경은 입사광량 계산에 들어가지 않는다.",
  },
  {
    title: "환산 초점거리",
    en: "Equivalent focal length",
    fields: [focal, cameraCrop],
    calculate: ({ f, crop }) => `풀프레임 환산 ${fmt(f * crop)} mm`,
    formula: "풀프레임 환산 초점거리 = 실제 초점거리 × 대각선 크롭팩터.",
    example:
      "크롭팩터 1.5배 포맷의 50 mm 렌즈는 풀프레임 75 mm와 대각선 화각이 유사하다.",
    note: "실제 렌즈 초점거리는 유지된다. 화면비가 다르면 수평·수직 화각은 각각 다를 수 있다.",
  },
  {
    title: "크롭팩터",
    en: "Crop factor",
    fields: [width, height],
    calculate: ({ w, h }) =>
      `대각선 ${fmt(Math.hypot(w, h))} mm · 크롭팩터 ${fmt(crop(w, h), 3)}배`,
    formula: "C = √(36²+24²) / √(w²+h²). 센서 치수는 mm로 입력한다.",
    example: "36×24 mm이면 1배, 18×12 mm이면 2배다.",
    note: "실제 기록에 사용하는 유효 센서 영역을 입력한다.",
  },
  {
    title: "수평·수직·대각선 화각",
    en: "Angle of view",
    fields: [focal, width, height],
    calculate: ({ f, w, h }) =>
      `수평 ${fmt(angleOfView(w, f))}° · 수직 ${fmt(angleOfView(h, f))}° · 대각선 ${fmt(angleOfView(Math.hypot(w, h), f))}°`,
    formula:
      "θ = 2 atan(d/(2f)). d에 각각 너비, 높이, 대각선 길이를 대입하고 라디안을 도로 바꾼다.",
    example: "50 mm와 36×24 mm에서는 수평 39.60°, 수직 26.99°다.",
    note: "무한대 초점과 직선 투영을 가정한다. 어안 투영과 근접 촬영은 다른 모델이 필요하다.",
  },
  {
    title: "입사동공 지름",
    en: "Aperture diameter",
    fields: [focal, aperture],
    calculate: ({ f, n }) => `입사동공 지름 ${fmt(f / n)} mm`,
    formula:
      "D = f/N. 입사동공은 피사체 쪽에서 렌즈를 통해 보이는 조리개의 광학상이다.",
    example: "50 mm f/2의 입사동공 지름은 25 mm다.",
    note: "실제 조리개 날이 만드는 물리적 구멍이나 필터 나사 지름과 다를 수 있다.",
  },
  {
    title: "피사계 심도",
    en: "Depth of field",
    fields: [focal, aperture, distance, coc],
    calculate: ({ f, n, s, c }) => {
      const { near, far } = optics(f, n, s, c);
      return `근점 ${distanceText(near)} · 원점 ${distanceText(far)} · 심도 폭 ${distanceText(far - near)}`;
    },
    formula:
      "h = f²/(Nc), 근점 = sh/(h+s−f), 원점 = sh/(h−s+f). s ≥ h+f이면 원점은 무한대다. 계산에는 모두 mm를 쓴다.",
    example:
      "50 mm, f/8, 초점 5 m, 착란원 0.03 mm는 약 3.39~9.53 m를 허용 범위로 본다.",
    note: idealLens,
  },
  {
    title: "과초점 거리",
    en: "Hyperfocal distance",
    fields: [focal, aperture, coc],
    calculate: ({ f, n, c }) =>
      `과초점 거리 ${distanceText(optics(f, n, 1, c).hyper)}`,
    formula: "H = f²/(Nc)+f. f와 c가 mm이면 H도 mm로 나온다.",
    example:
      "50 mm f/8과 착란원 0.03 mm에서 약 10.47 m에 맞추면 무한대 흐림 원이 허용 크기에 도달한다.",
    note: idealLens,
  },
  {
    title: "화면을 채우는 촬영 거리",
    en: "Framing distance",
    fields: [
      focal,
      width,
      field("subject", "가로로 담을 실제 폭", "m", 0.01, 200, 0.01, 2),
    ],
    calculate: ({ f, w, subject }) =>
      `물체 쪽 주평면에서 ${distanceText((f * (1 + (subject * 1000) / w)) / 1000)}`,
    formula:
      "배율 m = 센서 너비/실제 폭. 물체거리 u = f(1+1/m). 길이 단위를 먼저 맞춘다.",
    example:
      "50 mm 렌즈와 36 mm 센서로 폭 2 m를 가득 담으려면 주평면에서 약 2.83 m 떨어진다.",
    note: idealLens,
  },
  {
    title: "접사 촬영 배율",
    en: "Macro magnification",
    fields: [
      width,
      field("span", "화면을 채운 실제 너비", "mm", 1, 1000, 0.1, 36),
    ],
    calculate: ({ w, span }) =>
      `촬영 배율 ${fmt(w / span, 3)}배 · 1 : ${fmt(span / w, 3)}`,
    formula:
      "배율 m = 센서상 상의 크기 / 피사체 실제 크기. 자의 눈금이 화면을 가득 채운 폭을 측정한다.",
    example: "폭 36 mm 센서에 자의 18 mm가 화면 전체로 찍히면 2배 접사다.",
    note: "크롭하지 않은 원본 유효 화각에서 계산한다. 모니터 표시 배율과 구분한다.",
  },
  {
    title: "회절과 에어리 디스크",
    en: "Diffraction",
    fields: [aperture, field("lambda", "파장", "nm", 380, 780, 1, 550)],
    calculate: ({ n, lambda }) =>
      `에어리 디스크 지름 ${fmt((2.44 * n * lambda) / 1000, 3)} μm`,
    formula:
      "첫 번째 어두운 고리까지의 지름 d = 2.44 λ N. nm로 구한 뒤 1000으로 나누면 μm다.",
    example: "550 nm와 f/8에서 약 10.74 μm다.",
    note: "단색광, 원형 개구, 무한대 초점의 이상적인 회절 모델이다. 실제 해상도는 수차·센서·처리의 영향도 받는다.",
  },
  {
    title: "ND 필터 장노출",
    en: "Neutral density",
    fields: [reciprocal, field("stops", "필터 감광량", "스톱", 0, 20, 0.1, 6)],
    calculate: ({ r, stops }) =>
      `보상 셔터 ${fmt(ndTime(1 / r, stops), 5)}초 · 투과율 ${fmt(100 / 2 ** stops, 4)}%`,
    formula:
      "보상 노출 시간 = 기준 시간 × 2ᵏ, 투과율 = 2⁻ᵏ. k는 감광 스톱이다.",
    example: "1/125초에 6스톱 ND를 더하면 약 0.512초로 같은 노출량을 얻는다.",
    note: "ISO, 조리개와 장면 밝기를 고정한다. 필터의 실제 감쇠와 색 편차는 제품별로 다르다.",
  },
  {
    title: "손떨림 방지 셔터",
    en: "Handheld shutter",
    fields: [
      focal,
      cameraCrop,
      field("stops", "유효 보정량", "스톱", 0, 8, 0.5, 0),
    ],
    calculate: ({ f, crop, stops }) =>
      `시작 셔터 시간 ${fmt(2 ** stops / (f * crop), 5)}초 (약 1/${fmt((f * crop) / 2 ** stops, 1)}초)`,
    formula:
      "기준 시간 ≈ 1/(f × C)초. 유효 보정량 k스톱을 가정하면 허용 시간 ≈ 2ᵏ/(f × C)초.",
    example:
      "50 mm와 크롭팩터 1.5배에서 약 1/75초로 시작한다. 피사체가 움직이면 더 짧은 시간이 필요하다.",
    note: empirical,
  },
  {
    title: "별 촬영 셔터",
    en: "Star-trail limit",
    fields: [
      focal,
      cameraCrop,
      field("factor", "경험 계수", "", 100, 600, 10, 300),
    ],
    calculate: ({ f, crop, factor }) =>
      `점상 별 촬영의 시작값 ${fmt(factor / (f * crop))}초`,
    formula:
      "추적 없는 삼각대에서 t ≈ 계수/(초점거리 mm × 크롭팩터). 계수 300 또는 500 등을 쓰는 경험식이다.",
    example:
      "풀프레임 24 mm에서 300 규칙은 12.5초다. 적도 부근 별이나 고해상도 확대 관찰에서는 더 짧게 시험한다.",
    note: empirical,
  },
  {
    title: "플래시 가이드 넘버",
    en: "Flash guide number",
    fields: [
      field("gn", "ISO 100 가이드 넘버", "m", 1, 150, 1, 32),
      aperture,
      iso,
    ],
    calculate: ({ gn, n, iso }) =>
      `직사 플래시 거리 약 ${distanceText((gn * Math.sqrt(iso / 100)) / n)}`,
    formula:
      "거리(m) = GN₁₀₀ × √(ISO/100) / N. 가이드 넘버는 지정 조사각과 최대 출력 조건을 따른다.",
    example: "GN 32 m, ISO 100, f/8이면 약 4 m다.",
    note: "직사 기준 근사다. 바운스, 디퓨저, HSS와 광량 감쇠를 추가하면 결과가 달라진다.",
  },
  {
    title: "영상 셔터각",
    en: "Shutter angle",
    fields: [fps, field("angle", "셔터각", "°", 1, 360, 0.5, 180)],
    calculate: ({ fps, angle }) => {
      const t = videoTime(fps, angle);
      return `노출 시간 ${fmt(t * 1000, 3)} ms (1/${fmt(1 / t, 2)}초)`;
    },
    formula: "t = θ/(360 × fps)초. 한 프레임 간격은 1/fps초다.",
    example:
      "24 fps와 180°는 1/48초다. 60 fps를 유지하고 같은 각도를 쓰면 1/120초다.",
    note: "180°는 움직임 표현을 위한 관례다. 조명 플리커나 의도에 따라 다른 값도 적합하다.",
  },
  {
    title: "영상 비트레이트와 저장 용량",
    en: "Video storage",
    fields: [
      field("rate", "총 비트레이트", "Mb/s", 0.1, 4000, 0.1, 100),
      field("minutes", "녹화 시간", "분", 1, 1440, 1, 10),
    ],
    calculate: ({ rate, minutes }) =>
      `예상 데이터 ${fmt((rate * minutes * 60) / 8000, 3)} GB · 초당 ${fmt(rate / 8)} MB`,
    formula: "GB = Mb/s × 분 × 60 / 8000. 1 byte = 8 bit, 1 GB = 1000 MB.",
    example: "100 Mb/s로 10분 촬영하면 약 7.5 GB다.",
    note: "평균 총 비트레이트를 사용한다. 가변 비트레이트, 파일 헤더와 실제 오디오 설정에 따라 달라진다.",
  },
  {
    title: "메모리카드 촬영 가능 매수",
    en: "Photo capacity",
    fields: [
      field("gb", "남은 카드 용량", "GB", 0.1, 4000, 0.1, 64),
      field("mb", "평균 사진 크기", "MB", 0.1, 1000, 0.1, 25),
    ],
    calculate: ({ gb, mb }) => `예상 ${fmt(Math.floor((gb * 1000) / mb), 0)}장`,
    formula: "매수 = 내림(남은 용량 GB × 1000 / 사진당 평균 MB).",
    example: "남은 64 GB에 평균 25 MB 파일을 기록하면 약 2560장이다.",
    note: "십진 용량 기준이다. RAW+JPEG이면 두 파일 크기를 더하고 실제 포맷 후 남은 용량을 입력한다.",
  },
  {
    title: "타임랩스 촬영",
    en: "Time lapse",
    fields: [
      fps,
      field("seconds", "원하는 재생 길이", "초", 1, 600, 1, 10),
      field("interval", "촬영 시작 간격", "초", 0.1, 3600, 0.1, 5),
    ],
    calculate: ({ fps, seconds, interval }) => {
      const frames = Math.ceil(fps * seconds);
      return `필요 ${fmt(frames, 0)}장 · 첫 촬영부터 마지막 촬영 시작까지 ${fmt((frames - 1) * interval)}초`;
    },
    formula:
      "장수 = 올림(재생 길이 × fps). 첫 프레임부터 마지막 프레임 시작까지의 시간 = (장수−1) × 촬영 간격.",
    example:
      "24 fps, 10초 영상에는 240장이 필요하다. 5초 간격이면 마지막 촬영은 시작 후 1195초다.",
    note: "마지막 프레임이 끝나는 시간에는 실제 노출 시간을 추가한다.",
  },
  {
    title: "이미지 해상도와 인쇄 크기",
    en: "Print dimensions",
    fields: [
      field("px", "가로 해상도", "px", 1, 50000, 1, 6000),
      field("py", "세로 해상도", "px", 1, 50000, 1, 4000),
      field("ppi", "출력 밀도", "ppi", 30, 1200, 1, 300),
    ],
    calculate: ({ px, py, ppi }) =>
      `인쇄 ${fmt((px / ppi) * 2.54)} × ${fmt((py / ppi) * 2.54)} cm · ${fmt((px * py) / 1e6)} MP`,
    formula:
      "인쇄 길이(cm) = 픽셀 수/ppi × 2.54. 총 화소수(MP) = 가로 × 세로 / 1,000,000.",
    example: "6000×4000 px를 300 ppi로 출력하면 약 50.8×33.87 cm다.",
    note: "크롭이나 리샘플링 없이 계산한다. 이미지의 ppi와 프린터가 잉크 점을 찍는 dpi는 서로 다른 단위다.",
  },
];
