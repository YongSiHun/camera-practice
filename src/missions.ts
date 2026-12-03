import { analysis, outputStops, type Camera } from "./domain";

type Criterion = {
  label: string;
  tip: string;
  test: (camera: Camera) => boolean;
};
type Mission = {
  id: string;
  title: string;
  goal: string;
  scene: string;
  theory: string;
  alternative: string;
  initial: Partial<Camera>;
  criteria: Criterion[];
};

const balanced: Criterion = {
  label: "기준 밝기에서 ±0.8스톱 이내",
  tip: "노출계를 보고 셔터 시간, 조리개 또는 ISO를 한 단계씩 조정하세요.",
  test: (c) => Math.abs(outputStops(c)) <= 0.8,
};
const focused: Criterion = {
  label: "주 피사체가 허용 심도 안에 있음",
  tip: "뷰파인더에서 피사체를 선택하거나 피사체까지의 거리에 초점을 맞추세요.",
  test: (c) => analysis(c).inFocus,
};
const motionInFrame = (c: Camera) =>
  (Math.abs(c.speed) * c.time * c.focal * c.resolution) /
  (c.distance * c.width);
const scenarios: Mission[] = [
  {
    id: "portrait",
    title: "눈은 선명하게, 배경은 부드럽게",
    scene: "studio",
    theory: "focus",
    goal: "스튜디오 인물의 눈에 초점을 맞추고 초점면 뒤 3 m 이내에서 허용 심도가 끝나게 촬영하세요.",
    initial: {
      focal: 50,
      distance: 4,
      focus: 7,
      aperture: 11,
      time: 1 / 125,
      iso: 200,
    },
    alternative:
      "EV 10에서 50 mm · 4 m · f/2.8 · 1/125초 · ISO 100으로 시작하세요. 85 mm 인물 단렌즈로 바꾸고 거리를 늘려서도 배경을 분리할 수 있습니다.",
    criteria: [
      balanced,
      focused,
      {
        label: "피사체 뒤쪽 허용 심도 3 m 이하",
        tip: "조리개를 열거나 피사체에 다가가고 다시 초점을 맞추세요.",
        test: (c) => analysis(c).depth.far - c.distance <= 3,
      },
    ],
  },
  {
    id: "cyclist",
    title: "달리는 자전거 멈춰 찍기",
    scene: "bicycle",
    theory: "motion",
    goal: "빠르게 움직이는 자전거를 따라 돌리지 않고 기록하세요. 이 장면에서는 노출 중 이동 궤적 2 px 이하를 목표로 합니다.",
    initial: {
      focal: 50,
      distance: 8,
      focus: 8,
      speed: 6,
      time: 1 / 30,
      aperture: 8,
    },
    alternative:
      "EV 13과 8 m 거리에서 f/4 · 1/1000초 · ISO 200으로 시도하세요. f/2.8 · 1/1000초 · ISO 100도 비슷한 밝기를 줍니다.",
    criteria: [
      balanced,
      focused,
      {
        label: "주행 속도 4 m/s 이상에서 미추적 이동 궤적 2 px 이하",
        tip: "셔터를 짧게 열고 줄어든 광량을 조리개나 ISO로 보완하세요.",
        test: (c) =>
          Math.abs(c.speed) >= 4 && c.panning <= 0.1 && motionInFrame(c) <= 2,
      },
    ],
  },
  {
    id: "night",
    title: "낮은 ISO로 야간 도시 기록하기",
    scene: "city",
    theory: "exposure",
    goal: "고정된 건물을 주제로 주변광을 오래 모으세요. 움직이는 자동차의 궤적은 그대로 남겨도 좋습니다.",
    initial: { aperture: 8, time: 1 / 125, iso: 6400, distance: 10, focus: 10 },
    alternative:
      "EV 6에서 ISO 100 · f/8 · 1초, 또는 ISO 200 · f/8 · 1/2초를 비교하세요. 실제 촬영에서는 삼각대 등 안정된 지지대가 필요합니다.",
    criteria: [
      balanced,
      {
        label: "ISO 200 이하",
        tip: "ISO를 먼저 낮추고 셔터를 더 오래 열어보세요.",
        test: (c) => c.iso <= 200,
      },
      {
        label: "주변광으로 1/4초 이상 노출",
        tip: "플래시를 끄고 셔터 시간을 늘리세요.",
        test: (c) => c.time >= 0.25 && c.flash === 0,
      },
    ],
  },
  {
    id: "stream",
    title: "흐르는 물을 부드럽게",
    scene: "water",
    theory: "motion",
    goal: "주변은 알아볼 수 있게 유지하면서 물의 이동을 한 프레임 안에 10 px 이상 누적하세요.",
    initial: {
      time: 1 / 250,
      aperture: 4,
      iso: 200,
      focal: 35,
      distance: 5,
      focus: 5,
      speed: 1.5,
    },
    alternative:
      "EV 11에서는 ISO 100 · f/16 · 1/8초를 출발점으로 삼으세요. f/8 · ND 2스톱 · 1/8초도 비슷한 결과를 냅니다.",
    criteria: [
      balanced,
      {
        label: "물의 이동 궤적 10 px 이상",
        tip: "물의 이동을 한 장에 담도록 셔터 시간을 늘려보세요.",
        test: (c) => Math.abs(c.speed) >= 0.5 && analysis(c).blur >= 10,
      },
      {
        label: "카메라의 추적률 10% 이하",
        tip: "물결이 프레임을 가로질러 움직이도록 카메라 위치를 유지하세요.",
        test: (c) => c.panning <= 0.1,
      },
    ],
  },
  {
    id: "landscape",
    title: "가까운 바위부터 먼 산까지",
    scene: "landscape",
    theory: "focus",
    goal: "가까운 바위가 2 m, 산이 80 m에 있습니다. 두 거리 모두 허용 착란원 기준으로 선명하게 촬영하세요.",
    initial: { aperture: 2.8, focal: 50, focus: 2, distance: 5, time: 1 / 500 },
    alternative:
      "EV 14에서 24 mm · f/8 · 초점 3 m · 1/250초 · ISO 100으로 두 경계의 거리를 확인하세요. 28 mm라면 f/11로 조이고 셔터 시간을 약 두 배로 잡을 수 있습니다.",
    criteria: [
      balanced,
      {
        label: "근거리 초점 한계 2 m 이하",
        tip: "광각을 선택하고 조리개를 조인 뒤 초점 거리를 조절하세요.",
        test: (c) => analysis(c).depth.near <= 2,
      },
      {
        label: "원거리 초점 한계 80 m 이상",
        tip: "초점을 조금 더 멀리 옮기고 가까운 바위도 범위 안에 남는지 확인하세요.",
        test: (c) => analysis(c).depth.far >= 80,
      },
    ],
  },
  {
    id: "backlight",
    title: "역광 인물의 얼굴에 노출 맞추기",
    scene: "backlit",
    theory: "metering",
    goal: "이 장면에서는 배경보다 얼굴이 약 3스톱 어둡다고 가정합니다. 얼굴을 기준 밝기의 ±1스톱 이내로 올리세요.",
    initial: { aperture: 4, time: 1 / 500, iso: 100, distance: 4, focus: 4 },
    alternative:
      "EV 13의 역광에서 f/4 · 1/60초 · ISO 100 또는 f/4 · 1/125초 · ISO 200을 비교하세요. 얼굴을 스팟 측광하는 자동 모드도 실험해 보세요.",
    criteria: [
      focused,
      {
        label: "얼굴 기준 예측 노출 오차 ±1스톱 이내",
        tip: "중앙 인물을 스팟 측광하거나 수동 노출로 약 3스톱 밝게 기록하세요.",
        test: (c) =>
          Math.abs(outputStops(c) - 3 + Math.log2(1 + 1.3 * c.flash)) <= 1,
      },
    ],
  },
  {
    id: "panning",
    title: "패닝으로 속도 표현하기",
    scene: "car",
    theory: "motion",
    goal: "자동차를 따라 카메라를 돌려 피사체의 잔여 궤적은 4 px 이하, 배경 궤적은 12 px 이상으로 만드세요.",
    initial: {
      time: 1 / 500,
      aperture: 5.6,
      distance: 8,
      focus: 8,
      speed: 12,
      panning: 0,
    },
    alternative:
      "EV 14에서 35 mm · 8 m · f/16 · 1/30초 · ND 1스톱 · ISO 100으로 시작하세요. 추적률을 약 95%까지 올리고 배경과 자동차를 비교하세요.",
    criteria: [
      balanced,
      {
        label: "주행 속도 6 m/s 이상에서 피사체 궤적 4 px 이하",
        tip: "자동차를 따라가는 비율을 높여 상대적인 이동량을 줄이세요.",
        test: (c) => Math.abs(c.speed) >= 6 && analysis(c).blur <= 4,
      },
      {
        label: "카메라가 따라가며 생기는 배경 궤적 12 px 이상",
        tip: "셔터 시간을 늘려 배경의 움직임이 충분히 기록되게 하세요.",
        test: (c) => motionInFrame(c) * c.panning >= 12,
      },
    ],
  },
  {
    id: "neutral",
    title: "실내광 아래의 중립 회색",
    scene: "indoor",
    theory: "color",
    goal: "따뜻한 창가 조명 아래에서 회색 카드의 색 편차를 줄이세요. 광원과 WB의 역색온도 차이와 틴트 편차를 함께 봅니다.",
    initial: {
      light: 3500,
      wb: 6500,
      tint: 0.45,
      aperture: 4,
      time: 1 / 60,
      iso: 400,
    },
    alternative:
      "EV 8, 광원 3500 K에서 WB 약 3500 K · 틴트 0 · f/4 · 1/60초 · ISO 400으로 시작하세요. f/2.8과 ISO 200도 비슷한 밝기를 줍니다.",
    criteria: [
      balanced,
      {
        label: "광원과 카메라 WB 차이 15 미레드 이하",
        tip: "광원은 3000~4000 K 범위로 두고 카메라의 켈빈 값을 광원 쪽으로 옮기세요.",
        test: (c) =>
          c.light >= 3000 &&
          c.light <= 4000 &&
          Math.abs(1e6 / c.light - 1e6 / c.wb) <= 15,
      },
      {
        label: "중립 틴트와의 차이 0.12 이하",
        tip: "녹색·자홍색 보정을 중앙 부근으로 옮기세요.",
        test: (c) => Math.abs(c.tint) <= 0.12,
      },
    ],
  },
  {
    id: "filter",
    title: "ND 필터로 낮에 장노출하기",
    scene: "water",
    theory: "gear",
    goal: "ND 필터를 끼우고 1초 이상 노출해 물결을 이어 붙이세요. 낮은 ISO와 기준 노출을 함께 유지하세요.",
    initial: {
      aperture: 8,
      time: 1 / 125,
      iso: 100,
      nd: 0,
      distance: 5,
      focus: 5,
      speed: 1.5,
    },
    alternative:
      "EV 11에서 ISO 100 · f/8 · ND 5스톱 · 1초가 시작점입니다. ND를 한 스톱 더 짙게 하면 2초도 같은 노출입니다.",
    criteria: [
      balanced,
      {
        label: "ND 2스톱 이상, ISO 200 이하",
        tip: "필터로 입사광을 줄이고 낮은 ISO를 유지하세요.",
        test: (c) => c.nd >= 2 && c.iso <= 200,
      },
      {
        label: "1초 이상 셔터 개방",
        tip: "필터로 줄어든 빛만큼 셔터를 오래 열어보세요.",
        test: (c) => c.time >= 1,
      },
    ],
  },
  {
    id: "video",
    title: "러닝 영상의 프레임 간 움직임",
    scene: "runner",
    theory: "video",
    goal: "영상 모드에서 달리는 사람을 24~60 fps로 기록하세요. 프레임 간격의 약 절반 동안 움직임을 노출하는 표현을 연습합니다.",
    initial: {
      mode: "영상",
      angle: 45,
      fps: 24,
      aperture: 8,
      iso: 100,
      nd: 0,
      speed: 4,
    },
    alternative:
      "EV 13에서 24 fps · 180° · f/8 · ISO 100 · ND 1스톱으로 시작하세요. 30 fps에서도 180°를 유지하면 셔터 시간은 1/60초입니다.",
    criteria: [
      balanced,
      {
        label: "24~60 fps 영상 모드, 이동 피사체",
        tip: "영상 모드를 고르고 프레임레이트를 24~60 fps로 조절하세요.",
        test: (c) =>
          c.mode === "영상" &&
          c.fps >= 24 &&
          c.fps <= 60 &&
          Math.abs(c.speed) >= 2,
      },
      {
        label: "프레임 간격의 40~60% 동안 노출",
        tip: "셔터각을 180° 부근으로 옮겨 한 프레임의 노출 시간을 확인하세요.",
        test: (c) => c.time * c.fps >= 0.4 && c.time * c.fps <= 0.6,
      },
    ],
  },
];

export const missions: Mission[] = scenarios.map((m) => ({
  ...m,
  criteria: [
    {
      label: "미션의 지정 장면에서 촬영",
      tip: "미션을 다시 열어 지정된 장면에서 촬영하세요.",
      test: (c: Camera) => c.scene === m.scene,
    },
    ...m.criteria,
  ],
}));
