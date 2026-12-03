// Each plate uses a fixed logical coordinate system for screen and PNG output.
const W = 800,
  H = 320;
const ink = "#eff8f6",
  muted = "#a2bcb8",
  teal = "#6ce2c1",
  amber = "#ffcb84";
const range = (key, label, min, max, step, value, unit = "") => ({
  key,
  label,
  min,
  max,
  step,
  value,
  unit,
});
const select = (key, label, options, value = 0) => ({
  key,
  label,
  options,
  value,
});
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const fixed = (n, digits = 1) =>
  Number(n.toFixed(digits)).toLocaleString("ko-KR");

function line(c, x, y, x2, y2, color = muted, width = 2) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function box(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function disk(c, x, y, r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
function label(c, value, x, y, color = ink, size = 18) {
  c.font = "500 " + size + "px system-ui, sans-serif";
  c.fillStyle = color;
  c.fillText(String(value), x, y);
}
function triangle(c, points, color) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function grid(c) {
  box(c, 0, 0, W, H, "#112421");
  for (let x = 0; x < W; x += 40) line(c, x, 0, x, H, "#1d3732", 1);
  for (let y = 0; y < H; y += 40) line(c, 0, y, W, y, "#1d3732", 1);
}
function arrow(c, x, y, dy, col) {
  line(c, x, y, x, y + dy, col, 6);
  const s = Math.sign(dy);
  triangle(
    c,
    [
      [x - 9, y + dy - s * 13],
      [x + 9, y + dy - s * 13],
      [x, y + dy],
    ],
    col,
  );
}
function bars(c, entries, max) {
  entries.forEach(([name, value, col], i) => {
    const y = 72 + i * 66;
    label(c, name, 26, y + 20);
    box(c, 200, y, 380, 21, "#314742");
    box(c, 200, y, 380 * clamp(value / max, 0, 1), 21, col);
    label(c, fixed(value, 2), 605, y + 19, col);
  });
}
const labs = [
  {
    title: "핀홀을 통과한 빛",
    note: "핀홀을 넓히면서 센서에 맺힌 상의 경계와 통과 광량을 관찰하세요.",
    fields: [
      range("hole", "핀홀 지름", 0.1, 2, 0.1, 0.5, "mm"),
      range("back", "핀홀과 센서 사이", 20, 100, 1, 50, "mm"),
    ],
    draw(c, v) {
      const x = 365,
        end = x + v.back * 3,
        scale = (end - x) / (x - 90),
        r = v.hole * 5;
      const blur = v.hole * (1 + v.back / 92);
      line(c, 55, 160, 730, 160, muted, 1);
      arrow(c, 90, 160, -83, amber);
      box(c, x - 4, 48, 8, 112 - r, muted);
      box(c, x - 4, 160 + r, 8, 108 - r, muted);
      line(c, end, 48, end, 267, teal, 4);
      for (const tip of [77, 160])
        for (const opening of [160 - r, 160 + r]) {
          line(c, 90, tip, x, opening, amber, 1.5);
          line(
            c,
            x,
            opening,
            end,
            opening + (opening - tip) * scale,
            teal,
            1.5,
          );
        }
      arrow(c, end, 160, 83 * scale, teal);
      label(c, "물체", 65, 294);
      label(c, "핀홀", 342, 294);
      label(c, "센서", end - 20, 294);
      return (
        "0.5 mm 대비 통과 광량 " +
        fixed((v.hole / 0.5) ** 2, 2) +
        "배. 물체 거리 92 mm에서 기하학적 번짐 지름은 약 " +
        fixed(blur, 2) +
        " mm입니다. 구멍과 광선 폭은 확대 표시하며 아주 작은 구멍에서 나타나는 회절은 별도 효과입니다."
      );
    },
  },
  {
    title: "광량과 출력 신호",
    note: "조리개와 셔터를 고정하고 ISO만 올려 두 막대의 변화를 비교하세요.",
    fields: [
      select("n", "조리개", ["f/2", "f/2.8", "f/4", "f/5.6", "f/8"], 2),
      select(
        "t",
        "셔터 시간",
        ["1/500초", "1/250초", "1/125초", "1/60초", "1/30초"],
        2,
      ),
      select("iso", "ISO", ["100", "200", "400", "800"], 0),
    ],
    draw(c, v) {
      const n = [2, 2.8, 4, 5.6, 8][v.n],
        t = 1 / [500, 250, 125, 60, 30][v.t];
      const optical = (4 / n) ** 2 * 125 * t,
        signal = optical * 2 ** v.iso,
        max = Math.max(4, optical, signal);
      bars(
        c,
        [
          ["센서 노출량", optical, teal],
          ["출력 신호", signal, amber],
        ],
        max,
      );
      label(c, "기준  f/4   ·   1/125 s   ·   ISO 100  =  1", 28, 252, muted);
      return (
        "기준 대비 센서 노출량 " +
        fixed(optical, 2) +
        "배, 클리핑 전 선형 출력 " +
        fixed(signal, 2) +
        "배입니다. ISO는 센서에 도달한 광자의 수를 바꾸지 않습니다."
      );
    },
  },
  {
    title: "얇은 렌즈의 광선 추적",
    note: "물체를 렌즈 쪽으로 옮기고 센서가 놓여야 하는 위치를 확인하세요.",
    fields: [
      range("f", "초점거리", 25, 75, 1, 50, "mm"),
      range("u", "물체 거리", 100, 400, 5, 200, "mm"),
    ],
    draw(c, v) {
      const image = (v.f * v.u) / (v.u - v.f),
        mag = image / v.u;
      const s = Math.min(300 / v.u, 305 / image, 100 / (55 * mag)),
        x = 410,
        y = 146,
        obj = x - v.u * s,
        film = x + image * s;
      line(c, 24, y, 770, y, muted, 1);
      arrow(c, obj, y, -55, amber);
      c.beginPath();
      c.ellipse(x, y, 10, 91, 0, 0, Math.PI * 2);
      c.fillStyle = "#487e79";
      c.fill();
      line(c, obj, y - 55, x, y - 55, amber);
      line(c, x, y - 55, film, y + 55 * mag, teal);
      line(c, obj, y - 55, film, y + 55 * mag, amber);
      arrow(c, film, y, 55 * mag, teal);
      disk(c, x + v.f * s, y, 4, ink);
      label(c, "F", x + v.f * s + 4, y - 8);
      label(c, "렌즈", x - 18, 267, muted);
      label(c, "상 거리 " + fixed(image, 1) + " mm", 506, 294, teal);
      return (
        "1/f = 1/u + 1/v. 상 거리는 " +
        fixed(image, 1) +
        " mm이며, 뒤집힌 실상의 선형 배율은 " +
        fixed(mag, 2) +
        "배입니다. 렌즈 두께를 무시하는 근축광선 모형입니다."
      );
    },
  },
  {
    title: "센서 크기와 화각",
    note: "렌즈와 촬영 위치를 고정하고 센서가 받아들이는 범위를 겹쳐 보세요.",
    fields: [
      select(
        "sensor",
        "비교 센서",
        [
          "중형 44 × 33",
          "풀프레임 36 × 24",
          "APS-C 23.6 × 15.7",
          "MFT 17.3 × 13",
          "1인치형 13.2 × 8.8",
          "소형 7.6 × 5.7",
        ],
        2,
      ),
      range("f", "초점거리", 14, 135, 1, 35, "mm"),
    ],
    draw(c, v) {
      const [w, h] = [
          [44, 33],
          [36, 24],
          [23.6, 15.7],
          [17.3, 13],
          [13.2, 8.8],
          [7.6, 5.7],
        ][v.sensor],
        s = 6.2;
      for (const [width, height, col] of [
        [36, 24, muted],
        [w, h, teal],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = 3;
        c.strokeRect(
          270 - (width * s) / 2,
          147 - (height * s) / 2,
          width * s,
          height * s,
        );
      }
      label(c, "회색  풀프레임 기준", 40, 278, muted);
      label(c, "민트  선택 센서", 300, 278, teal);
      label(c, "수평 화각", 510, 103, muted);
      label(
        c,
        fixed((2 * Math.atan(w / (2 * v.f)) * 180) / Math.PI) + "°",
        510,
        156,
        ink,
        46,
      );
      const crop = Math.hypot(36, 24) / Math.hypot(w, h);
      return (
        "동일 위치 · 동일 초점거리 " +
        v.f +
        " mm. 대각선 기준 크롭팩터 " +
        fixed(crop, 2) +
        ", 환산 초점거리 " +
        fixed(v.f * crop, 1) +
        " mm입니다. 종횡비가 다르면 대각선 환산값이 같아도 수평 화각이 달라집니다."
      );
    },
  },
  {
    title: "초점면 앞뒤의 선명한 범위",
    note: "초점을 이동하거나 조리개를 조여 근거리와 원거리 한계의 비대칭을 관찰하세요.",
    fields: [
      range("d", "초점 맞춘 거리", 1, 20, 0.1, 4, "m"),
      range("f", "초점거리", 24, 135, 1, 50, "mm"),
      range("n", "조리개 F값", 1.4, 22, 0.1, 4),
    ],
    draw(c, v) {
      const d = v.d * 1000,
        h = (v.f * v.f) / (v.n * 0.03),
        near = (h * d) / (h + d - v.f) / 1000;
      const far = h <= d - v.f ? Infinity : (h * d) / (h - d + v.f) / 1000;
      const pos = (m) => 70 + (Math.min(m, 25) / 25) * 660;
      box(c, pos(near), 108, Math.max(2, pos(far) - pos(near)), 68, "#315f51");
      line(c, 70, 172, 730, 172, muted);
      for (let m = 0; m <= 25; m += 5) {
        line(c, pos(m), 166, pos(m), 179);
        label(c, m + " m", pos(m) - 14, 208, muted, 16);
      }
      line(c, pos(v.d), 76, pos(v.d), 182, amber, 4);
      label(c, "초점면", clamp(pos(v.d) - 25, 30, 700), 66, amber);
      return (
        "풀프레임 · 허용 착란원 0.03 mm. 근거리 " +
        fixed(near, 2) +
        " m, 원거리 " +
        (Number.isFinite(far) ? fixed(far, 2) + " m" : "무한대") +
        ", 과초점 거리 " +
        fixed((h + v.f) / 1000, 2) +
        " m입니다. 녹색 띠는 25 m까지 표시합니다."
      );
    },
  },
  {
    title: "역광에서의 반사식 측광",
    note: "얼굴과 배경의 밝기가 다른 장면에서 어떤 영역을 측정할지 선택하세요.",
    fields: [
      select("mode", "측광 영역", [
        "전체 평균",
        "중앙 중점",
        "얼굴 스팟",
        "하이라이트 중점",
      ]),
      range("face", "얼굴 밝기", 4, 14, 1, 8, "EV"),
      range("sky", "배경 밝기", 4, 16, 1, 13, "EV"),
      range("comp", "노출 보정", -3, 3, 0.5, 0, "EV"),
    ],
    draw(c, v) {
      const weights = [0.2, 0.65, 1, 0],
        weight = weights[v.mode];
      const metered = Math.log2(
        weight * 2 ** v.face + (1 - weight) * 2 ** v.sky,
      );
      const gray = (ev) =>
        Math.round(
          255 * Math.min(1, 0.18 * 2 ** (ev - metered + v.comp)) ** (1 / 2.2),
        );
      const fg = gray(v.face),
        bg = gray(v.sky);
      box(c, 70, 30, 660, 244, "rgb(" + [bg, bg, bg] + ")");
      const subject = "rgb(" + [fg, fg, fg] + ")";
      disk(c, 400, 128, 49, subject);
      triangle(
        c,
        [
          [307, 273],
          [400, 131],
          [493, 273],
        ],
        subject,
      );
      c.strokeStyle = teal;
      c.lineWidth = 3;
      const size = [218, 120, 35, 40][v.mode],
        x = v.mode === 3 ? 610 : 400;
      c.strokeRect(x - size / 2, 128 - size / 2, size, size);
      return (
        "측정한 밝기 " +
        fixed(metered, 1) +
        " EV. 기준 회색을 18%로 둔 모형에서 얼굴의 출력은 " +
        fg +
        "/255입니다. 하이라이트 중점은 이 실습에서 배경을 측정합니다."
      );
    },
  },
  {
    title: "셔터가 열린 동안의 이동",
    note: "피사체와 카메라의 이동을 일치시켜 패닝 효과를 살펴보세요.",
    fields: [
      range("speed", "피사체 횡방향 속도", 0, 20, 0.5, 8, "m/s"),
      select(
        "t",
        "셔터 시간",
        ["1/1000초", "1/250초", "1/60초", "1/15초", "1/4초"],
        2,
      ),
      range("pan", "카메라 추적률", 0, 100, 5, 0, "%"),
    ],
    draw(c, v) {
      const t = 1 / [1000, 250, 60, 15, 4][v.t],
        total = v.speed * t * 200,
        motion = total * (1 - v.pan / 100),
        back = (total * v.pan) / 100;
      for (let i = 0; i < 20; i++) {
        c.globalAlpha = 0.06;
        for (let j = 0; j < 9; j++)
          box(c, 45 + j * 90 - (back * i) / 19, 80, 12, 85, "#b9d8d2");
        const x = 320 + (motion * i) / 19;
        box(c, x, 155, 115, 39, teal);
        box(c, x + 23, 134, 58, 22, teal);
        disk(c, x + 23, 197, 12, ink);
        disk(c, x + 90, 197, 12, ink);
      }
      c.globalAlpha = 1;
      line(c, 12, 212, 786, 212);
      label(c, "가로 이동을 시간 순서로 중첩한 모형", 28, 280, muted);
      return (
        "노출 중 실제 이동 " +
        fixed(v.speed * t * 100, 2) +
        " cm. 피사체의 상대 이동 " +
        fixed(motion / 2, 2) +
        " cm, 배경의 환산 이동 " +
        fixed(back / 2, 2) +
        " cm입니다. 같은 거리 평면에서 나란히 움직이는 조건입니다."
      );
    },
  },
  {
    title: "광원의 위치와 그림자",
    note: "광원을 그림 위에서 끌거나 방향 입력을 조작하세요. 필라이트를 켜면 어두운 면에 빛이 더해집니다.",
    fields: [
      range("angle", "키라이트 방향", -85, 85, 1, -35, "°"),
      range("d", "광원 거리", 1, 6, 0.1, 2, "m"),
      range("size", "광원 지름", 0.1, 2, 0.1, 0.6, "m"),
      range("fill", "필라이트 세기", 0, 100, 5, 0, "%"),
    ],
    drag(v, x) {
      v.angle = Math.round(clamp((x - 400) / 3.4, -85, 85));
    },
    draw(c, v) {
      const a = (v.angle * Math.PI) / 180,
        lx = 400 + v.angle * 3.4;
      const g = c.createRadialGradient(
        400 + Math.sin(a) * 62,
        130 - 36,
        4,
        400,
        165,
        97,
      );
      const power = 1 / v.d ** 2,
        ambient = 0.035 + (v.fill / 100) * 0.22,
        softness = v.size / v.d;
      const tone = (x) =>
        "rgb(" +
        [1, 0.8, 0.58].map((k) =>
          Math.round(255 * Math.min(1, x * k) ** (1 / 2.2)),
        ) +
        ")";
      g.addColorStop(0, tone(ambient + power * 2));
      g.addColorStop(
        clamp(0.38 + softness * 0.27, 0.4, 0.9),
        tone(ambient + power * 0.8),
      );
      g.addColorStop(1, tone(ambient));
      c.save();
      c.filter = "blur(" + Math.round(2 + softness * 13) + "px)";
      c.beginPath();
      c.ellipse(400 - Math.sin(a) * 88, 255, 95, 13, 0, 0, Math.PI * 2);
      c.fillStyle = "#091411";
      c.fill();
      c.restore();
      disk(c, 400, 163, 92, g);
      disk(c, lx, 35, 7 + v.size * 8, amber);
      label(c, "키라이트", clamp(lx + 25, 0, 700), 40, amber, 16);
      return (
        "점광원 근사에서 1 m 대비 조도 " +
        fixed(power * 100, 1) +
        "%. 광원의 겉보기 각지름은 " +
        fixed((2 * Math.atan(v.size / (2 * v.d)) * 180) / Math.PI, 1) +
        "°입니다. 그림자의 경계와 구 표면은 교육용 그라데이션입니다."
      );
    },
  },
  {
    title: "회색 카드의 색 편차",
    note: "광원과 카메라의 켈빈 값을 맞추고 틴트를 바꿔 중립 회색의 조건을 찾아보세요.",
    fields: [
      range("source", "광원 색온도", 2500, 10000, 100, 3200, "K"),
      range("wb", "카메라 WB", 2500, 10000, 100, 5500, "K"),
      range("tint", "틴트", -50, 50, 1, 0),
    ],
    draw(c, v) {
      const delta = 2400 * (1 / v.source - 1 / v.wb);
      const rgb = [Math.exp(delta), Math.exp(-v.tint / 100), Math.exp(-delta)];
      [50, 100, 150, 200, 240].forEach((level, i) => {
        box(c, 50 + i * 140, 56, 133, 82, "rgb(" + [level, level, level] + ")");
        box(
          c,
          50 + i * 140,
          150,
          133,
          82,
          "rgb(" + rgb.map((k) => Math.round(clamp(level * k, 0, 255))) + ")",
        );
      });
      label(c, "위  중립 기준", 50, 273, muted);
      label(c, "아래  보정 결과", 295, 273, teal);
      return (
        "광원과 WB의 역색온도 차이 " +
        fixed(1e6 * (1 / v.source - 1 / v.wb), 1) +
        " 미레드. 아래 카드는 광원색과 카메라 보정값의 차이를 RGB 이득으로 근사합니다."
      );
    },
  },
  {
    title: "화면 안에서 피사체 배치하기",
    note: "피사체를 드래그해 시선 앞 여백을 만들고 다른 가이드에서도 의도가 유지되는지 확인하세요.",
    fields: [
      range("x", "가로 위치", 0, 100, 1, 34, "%"),
      range("y", "세로 위치", 0, 100, 1, 65, "%"),
      select("guide", "구도 가이드", [
        "삼분할",
        "중앙",
        "황금분할",
        "대각선",
        "가이드 끄기",
      ]),
      select("aspect", "화면비", ["3:2", "16:9", "1:1", "4:5"]),
    ],
    drag(v, x, y) {
      const w = [360, 427, 240, 192][v.aspect];
      v.x = Math.round(clamp(((x - (400 - w / 2)) / w) * 100, 0, 100));
      v.y = Math.round(clamp(((y - 40) / 240) * 100, 0, 100));
    },
    draw(c, v) {
      const w = [360, 427, 240, 192][v.aspect],
        left = 400 - w / 2,
        top = 40;
      c.save();
      c.beginPath();
      c.rect(left, top, w, 240);
      c.clip();
      box(c, left, top, w, 240, "#497c78");
      triangle(
        c,
        [
          [left, 220],
          [left + w * 0.42, 82],
          [left + w, 245],
        ],
        "#284e48",
      );
      box(c, left, 195, w, 85, "#678576");
      const x = left + (v.x * w) / 100,
        y = top + 2.4 * v.y;
      disk(c, x, y - 15, 10, amber);
      line(c, x, y - 5, x - 2, y + 20, amber, 9);
      line(c, x - 2, y + 18, x - 9, y + 35, ink, 5);
      line(c, x - 2, y + 18, x + 7, y + 35, ink, 5);
      for (const val of [[1 / 3, 2 / 3], [0.5], [0.382, 0.618], [], []][
        v.guide
      ]) {
        line(c, left + w * val, top, left + w * val, top + 240, ink, 1);
        line(c, left, top + 240 * val, left + w, top + 240 * val, ink, 1);
      }
      if (v.guide === 3) {
        line(c, left, top, left + w, top + 240, ink, 1);
        line(c, left + w, top, left, top + 240, ink, 1);
      }
      c.restore();
      return (
        "오른쪽을 바라보는 피사체 앞에 화면 너비의 " +
        (100 - v.x) +
        "%가 남습니다. 움직임을 예상하게 할지, 답답함을 표현할지에 따라 배치가 달라집니다."
      );
    },
  },
  {
    title: "비트 심도와 계조 손실",
    note: "정밀도를 낮출 때 그라데이션에 나타나는 띠와 디더링 효과를 확인하세요.",
    fields: [
      range("bits", "채널당 비트 수", 1, 8, 1, 3, "bit"),
      select("dither", "디더링", ["끄기", "순서 디더링"]),
    ],
    draw(c, v) {
      const levels = 2 ** v.bits,
        bayer = [0, 2, 3, 1];
      const ramp = c.createLinearGradient(50, 0, 750, 0);
      ramp.addColorStop(0, "black");
      ramp.addColorStop(1, "white");
      box(c, 50, 57, 700, 63, ramp);
      for (let x = 0; x < 700; x += 2) {
        const patches = v.dither ? 30 : 1;
        for (let i = 0; i < patches; i++) {
          const offset = v.dither
            ? (bayer[((x / 2) % 2) + 2 * (i % 2)] + 0.5) / 4 - 0.5
            : 0;
          const gray = Math.round(
            255 *
              clamp(
                Math.round((x / 698) * (levels - 1) + offset) / (levels - 1),
                0,
                1,
              ),
          );
          box(
            c,
            50 + x,
            147 + (i * 60) / patches,
            2,
            60 / patches,
            "rgb(" + [gray, gray, gray] + ")",
          );
        }
      }
      label(c, "위  화면 기준 그라데이션", 50, 260, muted);
      label(c, "아래  " + levels + "단계", 410, 260, teal);
      return (
        "채널당 " +
        v.bits +
        " bit는 " +
        levels +
        "개의 코드값을 표현합니다. 디더링은 이웃 픽셀의 배치로 중간 밝기처럼 보이게 합니다."
      );
    },
  },
  {
    title: "톤 커브로 중간톤 조절하기",
    note: "블랙과 화이트 끝점을 고정하고 중간톤을 이동해 입력과 출력의 관계를 읽어 보세요.",
    fields: [
      range("mid", "중간 회색의 출력값", 8, 247, 1, 128, "/255"),
      select("channel", "조절할 채널", ["RGB 전체", "빨강", "초록", "파랑"]),
    ],
    draw(c, v) {
      const exponent = Math.log(v.mid / 255) / Math.log(128 / 255);
      line(c, 60, 241, 275, 241);
      line(c, 60, 241, 60, 26);
      line(c, 60, 241, 275, 26, muted, 1);
      c.beginPath();
      for (let i = 0; i <= 215; i++) {
        const y = 241 - 215 * (i / 215) ** exponent;
        if (i) c.lineTo(60 + i, y);
        else c.moveTo(60, y);
      }
      c.lineWidth = 3;
      c.strokeStyle = teal;
      c.stroke();
      disk(c, 60 + (215 * 128) / 255, 241 - (215 * v.mid) / 255, 5, amber);
      label(c, "입력 → 출력", 84, 279, muted);
      for (let i = 0; i < 400; i++) {
        const before = Math.round((i * 255) / 399),
          after = Math.round(255 * (i / 399) ** exponent);
        box(c, 347 + i, 73, 1, 60, "rgb(" + [before, before, before] + ")");
        box(
          c,
          347 + i,
          155,
          1,
          60,
          "rgb(" +
            [1, 2, 3].map((k) =>
              !v.channel || k === v.channel ? after : before,
            ) +
            ")",
        );
      }
      label(c, "위  입력     아래  출력", 352, 277, muted);
      return (
        "입력 128을 출력 " +
        v.mid +
        "로 보냅니다. 이 곡선은 정규화한 입력 x에 대해 y = x^" +
        fixed(exponent, 2) +
        "이며, 기울기가 클수록 인접한 톤의 차이가 커집니다."
      );
    },
  },
  {
    title: "셔터각과 프레임 간 움직임",
    note: "프레임레이트와 셔터각을 바꾸며 노출 시간과 프레임 간격을 비교하세요.",
    fields: [
      select("fps", "프레임레이트", ["24 fps", "30 fps", "60 fps", "120 fps"]),
      range("angle", "셔터각", 15, 360, 5, 180, "°"),
      range("speed", "가로 이동 속도", 40, 500, 5, 240, "px/s"),
    ],
    draw(c, v) {
      const fps = [24, 30, 60, 120][v.fps],
        t = v.angle / (360 * fps),
        step = 110;
      for (let i = 0; i < 6; i++) {
        const x = 65 + i * step;
        box(c, x, 74, step - 2, 35, "#3e524d");
        box(c, x, 74, ((step - 2) * v.angle) / 360, 35, teal);
        label(c, String(i + 1), x, 140, muted);
        const objX = 90 + (v.speed / fps) * i * 5;
        c.globalAlpha = 0.18;
        for (let j = 0; j < 10; j++)
          disk(c, objX + (t * v.speed * 5 * j) / 9, 209, 7, amber);
      }
      c.globalAlpha = 1;
      label(c, "민트  프레임별 노출 구간", 55, 281, teal);
      label(c, "점 궤적은 5배 확대", 440, 281, amber);
      return (
        "프레임 간격 " +
        fixed(1000 / fps, 2) +
        " ms, 한 프레임의 노출 시간 " +
        fixed(t * 1000, 2) +
        " ms. 위치 간격은 " +
        fixed(v.speed / fps, 2) +
        " px이고 노출 중 번짐은 " +
        fixed(t * v.speed, 2) +
        " px입니다."
      );
    },
  },
  {
    title: "연사 버퍼와 카드 기록 속도",
    note: "셔터를 누르는 동안 파일이 만들어지는 속도와 카드가 비우는 속도를 비교하세요.",
    fields: [
      range("size", "사진 한 장 크기", 5, 100, 1, 32, "MB"),
      range("fps", "연사 속도", 1, 30, 1, 10, "장/s"),
      range("rate", "지속 쓰기 속도", 10, 500, 5, 120, "MB/s"),
      range("buffer", "버퍼 용량", 100, 2000, 50, 800, "MB"),
    ],
    draw(c, v) {
      const diff = v.size * v.fps - v.rate,
        duration = 10;
      const x = 72,
        y = 247,
        w = 650,
        h = 185;
      line(c, x, y, x + w, y);
      line(c, x, y, x, y - h);
      line(c, x, y - h, x + w, y - h, amber, 1);
      c.beginPath();
      for (let i = 0; i <= w; i++) {
        const level =
          clamp(diff * ((i / w) * duration), 0, v.buffer) / v.buffer;
        if (i) c.lineTo(x + i, y - level * h);
        else c.moveTo(x, y);
      }
      c.lineWidth = 4;
      c.strokeStyle = teal;
      c.stroke();
      label(c, "버퍼 " + v.buffer + " MB", x + 12, y - h - 12, amber);
      label(c, "0 s", x, y + 36, muted);
      label(c, "10 s", x + w - 40, y + 36, muted);
      return (
        "데이터 생성률 " +
        v.size * v.fps +
        " MB/s. " +
        (diff > 0
          ? "약 " +
            fixed(v.buffer / diff, 2) +
            "초 후 버퍼가 찹니다. 이후 지속 가능한 속도는 약 " +
            fixed(v.rate / v.size, 1) +
            "장/s입니다."
          : "이 조건에서는 카드가 생성되는 파일을 계속 기록할 수 있습니다.") +
        " 연속 기록과 일정한 파일 크기를 가정합니다."
      );
    },
  },
  {
    title: "별의 움직임과 점상 한계",
    note: "천구 적도 부근의 별을 고정 삼각대로 촬영할 때 별상이 얼마나 이동하는지 관찰하세요.",
    fields: [
      range("f", "초점거리", 10, 200, 1, 24, "mm"),
      range("t", "노출 시간", 1, 60, 1, 10, "s"),
      range("pitch", "픽셀 피치", 2, 10, 0.1, 4, "μm"),
      range("dec", "별의 적위", 0, 90, 1, 0, "°"),
    ],
    draw(c, v) {
      const angular =
        ((2 * Math.PI) / 86164) * v.t * Math.cos((v.dec * Math.PI) / 180);
      const pixels = (v.f * 1000 * angular) / v.pitch;
      for (let i = 0; i < 70; i++) {
        const x = ((i * i * 17 + 59 * i + 41) % 760) + 20,
          y = ((i * i * 11 + 7 * i + 39) % 237) + 25;
        line(
          c,
          x,
          y,
          x + Math.min(200, pixels),
          y,
          i % 6 ? "#a8c4c2" : amber,
          i % 6 ? 1 : 2.5,
        );
        disk(c, x, y, i % 6 ? 0.9 : 1.5, ink);
      }
      label(c, "한 도표 픽셀 = 센서 한 픽셀", 25, 289, muted);
      return (
        "별상의 이동량은 약 " +
        fixed(pixels, 2) +
        " px입니다. 고정 삼각대, 화면 중앙, 작은 회전각을 가정한 fωt cos δ / p 모형입니다. 허용 길이는 출력 크기와 감상 거리에 따라 달라집니다. 그림의 궤적은 200 px에서 잘라 표시합니다."
      );
    },
  },
];

const extraLabs = [
  {
    title: "DSLR과 미러리스의 광로",
    note: "촬영 주기 슬라이더를 움직여 구도 확인, 셔터 개방, 복귀 때의 광로를 따라가세요.",
    animation: { key: "phase", cycle: 3500 },
    fields: [
      select("body", "카메라 구조", [
        "DSLR · 광학 뷰파인더",
        "미러리스 · 전자 뷰파인더",
      ]),
      range("phase", "촬영 주기", 0, 100, 1, 0, "%"),
    ],
    draw(c, v) {
      const open = v.phase >= 35 && v.phase < 80,
        mirrorUp = v.body === 1 || open;
      const sensorOn = v.body === 1 || open;
      box(c, 160, 87, 450, 150, "#304742");
      box(c, 131, 107, 83, 111, "#405955");
      box(c, 300, 50, 133, 46, "#455a55");
      box(c, 581, 103, 9, 117, sensorOn ? teal : muted);
      line(c, 54, 166, 370, 166, amber, 4);
      if (!v.body) {
        if (mirrorUp) {
          line(c, 320, 99, 419, 99, ink, 6);
        } else {
          line(c, 322, 214, 416, 120, ink, 6);
          line(c, 370, 166, 370, 77, amber, 4);
          line(c, 370, 77, 536, 77, amber, 4);
        }
      }
      if (sensorOn) line(c, 370, 166, 577, 166, amber, 4);
      if (!v.body) {
        const first = clamp((v.phase - 25) / 12, 0, 1),
          second = clamp((v.phase - 73) / 12, 0, 1);
        box(c, 561, 101 + first * 119, 8, 119 * (1 - first), amber);
        box(c, 561, 101, 8, 119 * second, muted);
        label(c, "셔터막", 496, 239, muted, 14);
      }
      if (v.body && !open) {
        line(c, 584, 112, 584, 77, teal, 3);
        line(c, 584, 77, 491, 77, teal, 3);
      }
      label(c, "렌즈", 138, 270);
      label(c, "센서", 552, 270);
      label(c, "뷰파인더", 469, 55, muted);
      return (
        (open ? "기록 중. " : v.phase < 35 ? "구도 확인. " : "촬영 후 복귀. ") +
        (v.body
          ? "미러리스는 센서의 신호로 전자 뷰파인더 영상을 만듭니다."
          : "DSLR은 " +
            (open
              ? "미러가 올라가 센서에 빛이 도달하고 광학 뷰파인더가 잠시 어두워집니다."
              : "반사경과 펜타프리즘을 통해 눈으로 빛을 보냅니다.")) +
        " 도식은 반사와 신호 경로를 단순화했습니다."
      );
    },
  },
  {
    title: "세 장의 노출 브라케팅",
    note: "장면의 밝기 범위와 촬영 간격에 따라 각 장이 보존하는 밝기 구간을 비교하세요.",
    fields: [
      range("span", "장면 밝기 범위", 4, 18, 1, 12, "stop"),
      range("dr", "센서 범위", 4, 14, 1, 8, "stop"),
      range("step", "브라케팅 간격", 0, 4, 0.5, 2, "EV"),
    ],
    draw(c, v) {
      const left = 140,
        scale = 34;
      const pos = (ev) => left + scale * (ev + 9);
      for (let i = 0; i < 3; i++) {
        const comp = (i - 1) * v.step,
          low = -comp - v.dr / 2,
          high = -comp + v.dr / 2,
          y = 65 + i * 65;
        label(c, (comp > 0 ? "+" : "") + comp + " EV", 25, y + 18, ink);
        box(c, pos(-v.span / 2), y, scale * v.span, 21, "#5c4841");
        const lo = Math.max(low, -v.span / 2),
          hi = Math.min(high, v.span / 2);
        if (hi > lo) box(c, pos(lo), y, (hi - lo) * scale, 21, teal);
      }
      label(c, "어두운 영역", 135, 275, muted);
      label(c, "밝은 영역", 621, 275, muted);
      return (
        "갈색은 한 장에서 기록 범위를 벗어난 영역입니다. 세 장의 이상적 연속 커버 범위는 최대 " +
        fixed(Math.min(v.span, v.dr + 2 * v.step), 1) +
        "스톱입니다. 실제 합성에는 피사체 움직임, 정렬, 노이즈의 영향이 있습니다."
      );
    },
  },
  {
    title: "회절 한계와 MTF",
    note: "조리개를 조이고 같은 공간 주파수에서 얼마나 많은 대비가 전달되는지 확인하세요.",
    source: [
      "Edmund Optics · Modulation Transfer Function",
      "https://www.edmundoptics.com/knowledge-center/application-notes/optics/introduction-to-modulation-transfer-function/",
    ],
    fields: [
      range("n", "조리개 F값", 1.4, 22, 0.1, 8),
      range("wl", "파장", 400, 700, 5, 550, "nm"),
      range("freq", "시험 주파수", 5, 200, 5, 50, "lp/mm"),
    ],
    draw(c, v) {
      const cutoff = 1 / (v.wl * 1e-6 * v.n);
      const mtf = (fr) => {
        const a = clamp(fr / cutoff, 0, 1);
        return (2 / Math.PI) * (Math.acos(a) - a * Math.sqrt(1 - a * a));
      };
      const end = 200,
        left = 68,
        y = 240,
        w = 640,
        h = 170;
      line(c, left, y, left + w, y);
      line(c, left, y, left, y - h);
      c.beginPath();
      for (let i = 0; i <= w; i++) {
        const yy = y - h * mtf((end * i) / w);
        if (i) c.lineTo(left + i, yy);
        else c.moveTo(left, yy);
      }
      c.strokeStyle = teal;
      c.lineWidth = 3;
      c.stroke();
      const px = left + (w * v.freq) / end,
        py = y - h * mtf(v.freq);
      line(c, px, y, px, py, amber, 1);
      disk(c, px, py, 5, amber);
      label(c, "MTF 1.0", 32, 48);
      label(c, "0", 48, 260);
      label(c, "공간 주파수  200 lp/mm", 495, 281, muted);
      return (
        "이상적인 원형 동공, 단색 비간섭광에서 MTF는 " +
        fixed(mtf(v.freq) * 100, 1) +
        "%입니다. 차단 주파수 1/(λN) = " +
        fixed(cutoff, 1) +
        " lp/mm. 에어리 원반의 첫 영점 지름은 " +
        fixed(2.44 * v.wl * 0.001 * v.n, 2) +
        " μm입니다."
      );
    },
  },
  {
    title: "베이어 배열에서 RGB 복원하기",
    note: "경계의 위치를 옮기며 각 포토사이트의 단일 채널 측정값과 이웃 보간 결과를 비교하세요.",
    fields: [
      range("edge", "두 색의 경계 위치", 2, 10, 0.25, 5.5, "칸"),
      select("pattern", "경계 방향", ["세로", "대각선"]),
      select("preview", "오른쪽 패널", ["이웃 픽셀로 보간", "원래 장면"]),
    ],
    draw(c, v) {
      const size = 12,
        n = 16;
      const channel = (x, y) => (y % 2 ? (x % 2 ? 2 : 1) : x % 2 ? 1 : 0);
      const original = (x, y) =>
        x + (v.pattern ? (y - 6) * 0.7 : 0) < v.edge
          ? [225, 119, 67]
          : [72, 193, 193];
      const sample = (x, y) => original(x, y)[channel(x, y)];
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const ch = channel(x, y),
            mosaic = [0, 0, 0],
            rgb = [];
          mosaic[ch] = sample(x, y);
          for (let k = 0; k < 3; k++) {
            if (ch === k) {
              rgb[k] = mosaic[ch];
              continue;
            }
            let sum = 0,
              count = 0;
            for (let dy = -1; dy <= 1; dy++)
              for (let dx = -1; dx <= 1; dx++) {
                const xx = x + dx,
                  yy = y + dy;
                if (
                  xx >= 0 &&
                  yy >= 0 &&
                  xx < size &&
                  yy < size &&
                  channel(xx, yy) === k
                ) {
                  sum += sample(xx, yy);
                  count++;
                }
              }
            rgb[k] = Math.round(sum / count);
          }
          box(c, 122 + x * n, 52 + y * n, n - 1, n - 1, "rgb(" + mosaic + ")");
          box(
            c,
            476 + x * n,
            52 + y * n,
            n,
            n,
            "rgb(" + (v.preview ? original(x, y) : rgb) + ")",
          );
        }
      label(c, "RGGB 측정값", 136, 276, muted);
      label(c, v.preview ? "원래 장면" : "보간한 RGB", 481, 276, teal);
      return "12 × 12 표본에서 빨강 36개, 초록 72개, 파랑 36개를 측정합니다. 이웃의 같은 색 측정값을 평균하면 색 경계를 가로지르는 위치에서 원래 색과 달라질 수 있습니다.";
    },
  },
  {
    title: "초점 브라케팅과 스태킹",
    note: "거리 순으로 놓인 무늬를 각기 다른 초점에서 확인하고 여러 장의 선명한 영역을 합쳐 보세요.",
    fields: [
      range("start", "첫 초점 거리", 1, 6, 0.1, 2, "m"),
      range("step", "초점 이동 간격", 0.2, 4, 0.1, 1.5, "m"),
      range("count", "촬영 매수", 1, 6, 1, 3, "장"),
      select("stack", "결과", ["첫 프레임", "스태킹 합성"]),
    ],
    draw(c, v) {
      const shots = Array.from(
        { length: v.stack ? v.count : 1 },
        (_, i) => v.start + i * v.step,
      );
      for (let i = 0; i < 6; i++) {
        const d = 1.5 + i,
          blur = Math.min(
            ...shots.map((s) => Math.min(15, 48 * Math.abs(1 / s - 1 / d))),
          );
        const x = 52 + i * 117;
        c.save();
        c.beginPath();
        c.rect(x, 65, 103, 130);
        c.clip();
        c.filter = "blur(" + blur + "px)";
        box(c, x - 20, 52, 143, 155, "#255346");
        for (let j = -4; j < 22; j++)
          line(c, x + j * 9, 48, x + j * 9 + 47, 211, teal, 3);
        c.restore();
        label(c, d + " m", x + 12, 230);
      }
      label(
        c,
        "초점 위치  " + shots.map((s) => fixed(s, 1) + " m").join("  ·  "),
        42,
        280,
        muted,
        16,
      );
      return "각 무늬는 해당 거리에 가장 잘 맞는 촬영 프레임의 흐림 반경을 사용합니다. 피사체가 움직이지 않고 모든 프레임의 크기와 위치가 일치한다는 가정입니다.";
    },
  },
  {
    title: "프로그램 시프트의 상반칙",
    note: "같은 EV를 유지한 채 조리개와 셔터를 함께 이동해 모션 블러와 심도 경향을 비교하세요.",
    fields: [
      range("ev", "목표 설정 EV", 6, 17, 1, 12, "EV"),
      range("shift", "프로그램 이동", -3, 3, 0.5, 0, "stop"),
    ],
    draw(c, v) {
      const n = 5.6 * 2 ** (v.shift / 2),
        t = (n * n) / 2 ** v.ev;
      bars(
        c,
        [
          ["개구 면적 비율", 2 ** -v.shift, teal],
          ["시간 비율", 2 ** v.shift, amber],
          ["광학 노출 비율", 1, ink],
        ],
        Math.max(2, 2 ** Math.abs(v.shift)),
      );
      return (
        "ISO 100, 이상적인 렌즈에서 f/" +
        fixed(n, 2) +
        "와 " +
        fixed(t * 1000, 2) +
        " ms입니다. 프로그램 이동량이 0일 때와 비교해 조리개 면적과 노출 시간이 반대로 변합니다."
      );
    },
  },
  {
    title: "롤링 셔터와 조명 플리커",
    note: "전자 셔터의 판독 시간과 조명 변동 주파수를 바꾸어 이동 물체의 기울기와 가로 띠를 살펴보세요.",
    source: [
      "Basler · Electronic Shutter Types",
      "https://docs.baslerweb.com/electronic-shutter-types",
    ],
    fields: [
      select("mode", "셔터 방식", ["롤링 셔터", "글로벌 셔터"]),
      range("readout", "전체 판독 시간", 1, 60, 1, 24, "ms"),
      range("speed", "수평 이동", -4000, 4000, 100, 2000, "px/s"),
      select("freq", "조명 밝기 변동", ["일정한 조명", "100 Hz", "120 Hz"]),
      range("t", "노출 시간", 1, 20, 1, 3, "ms"),
    ],
    draw(c, v) {
      const hz = [0, 100, 120][v.freq],
        t = v.t / 1000;
      for (let y = 0; y < 180; y++) {
        const sec = v.mode ? 0 : (y / 179) * v.readout * 0.001;
        // Integral of sinusoidal intensity over the row exposure.
        const average = hz
          ? (Math.cos(2 * Math.PI * hz * sec) -
              Math.cos(2 * Math.PI * hz * (sec + t))) /
            (2 * Math.PI * hz * t)
          : 0;
        const gray = Math.round(125 + 85 * average);
        box(c, 74, 46 + y, 652, 1, "rgb(" + [gray, gray, gray] + ")");
        box(c, 386 + sec * v.speed, 46 + y, 22, 1, "#154c40");
      }
      label(c, "위쪽 행", 75, 27, muted, 15);
      label(c, "아래쪽 행", 75, 260, muted, 15);
      return (
        "첫 행과 마지막 행 사이 피사체 위치 차이 " +
        fixed(v.mode ? 0 : v.speed * v.readout * 0.001, 1) +
        " px. 띠의 밝기는 각 행의 노출 시간 동안 조명 파형을 적분한 값입니다. 막대 자체의 노출 중 번짐은 생략했습니다."
      );
    },
  },
  {
    title: "플래시 선막·후막 동조",
    note: "주변광에 남은 이동 궤적과 플래시가 선명하게 기록한 위치를 비교하세요.",
    fields: [
      select("when", "발광 시점", ["선막 동조", "후막 동조"]),
      range("t", "노출 시간", 0.1, 2, 0.1, 1, "s"),
      range("speed", "피사체 이동 속도", -2, 2, 0.1, 1, "m/s"),
      range("ambient", "주변광 상대 세기", 0, 100, 5, 50, "%"),
    ],
    draw(c, v) {
      const x = 400 - 64 * v.speed * v.t,
        d = 128 * v.speed * v.t;
      for (let i = 0; i <= 64; i++) {
        c.globalAlpha = 0.005 + (v.ambient / 100) * 0.06;
        disk(c, x + (d * i) / 64, 142, 24, amber);
      }
      c.globalAlpha = 1;
      disk(c, v.when ? x + d : x, 142, 24, teal);
      line(c, x, 225, x + d, 225, muted, 2);
      label(
        c,
        "노출 중 이동 " + fixed(v.speed * v.t, 2) + " m",
        270,
        269,
        muted,
      );
      return (
        "민트색 원은 " +
        (v.when ? "노출 종료 직전" : "노출 시작 직후") +
        "의 플래시상입니다. 주변광이 같은 피사체를 계속 기록하면 선명한 상의 " +
        (v.when ? "뒤쪽" : "진행 방향 쪽") +
        "으로 궤적이 이어집니다."
      );
    },
  },
  {
    title: "RGB 색역 비교",
    note: "색도도 위에서 RGB 기본색이 이루는 삼각형과 가산혼합 색의 위치를 확인하세요.",
    fields: [
      select("space", "RGB 색역", ["sRGB", "Display P3", "Adobe RGB"]),
      range("r", "선형 빨강", 1, 100, 1, 75, "%"),
      range("g", "선형 초록", 1, 100, 1, 45, "%"),
      range("b", "선형 파랑", 1, 100, 1, 20, "%"),
    ],
    draw(c, v) {
      const gamuts = [
        [
          [0.64, 0.33],
          [0.3, 0.6],
          [0.15, 0.06],
        ],
        [
          [0.68, 0.32],
          [0.265, 0.69],
          [0.15, 0.06],
        ],
        [
          [0.64, 0.33],
          [0.21, 0.71],
          [0.15, 0.06],
        ],
      ];
      const luma = [
        [0.2126, 0.7152, 0.0722],
        [0.22897, 0.69174, 0.07929],
        [0.29736, 0.62736, 0.07528],
      ][v.space];
      const pos = ([x, y]) => [110 + x * 650, 269 - y * 320];
      for (const i of [0, v.space]) {
        const pts = gamuts[i].map(pos);
        for (let k = 0; k < 3; k++)
          line(
            c,
            ...pts[k],
            ...pts[(k + 1) % 3],
            i === v.space ? teal : muted,
            2,
          );
      }
      const xyz = [0, 0, 0];
      gamuts[v.space].forEach(([x, y], k) => {
        const Y = [v.r, v.g, v.b][k] * luma[k];
        xyz[0] += (Y * x) / y;
        xyz[1] += Y;
        xyz[2] += (Y * (1 - x - y)) / y;
      });
      const total = xyz.reduce((a, b) => a + b),
        xy = [xyz[0] / total, xyz[1] / total];
      disk(c, ...pos(xy), 7, amber);
      label(c, "CIE xy", 610, 75, ink);
      label(c, "x " + fixed(xy[0], 3), 610, 117, muted);
      label(c, "y " + fixed(xy[1], 3), 610, 150, muted);
      label(
        c,
        "회색  sRGB 기준   ·   민트  선택 색역   ·   원  혼합색",
        68,
        305,
        muted,
        16,
      );
      return "색역을 정의하는 기본색의 색도와 D65 백색점 기준 휘도 가중치를 사용했습니다. 삼각형은 표현 가능한 색도의 범위를 나타냅니다.";
    },
  },
  {
    title: "같은 크기로 찍을 때의 원근감",
    note: "초점거리를 바꾸고 촬영 거리를 고정하거나 피사체 크기를 맞춰 비교하세요.",
    fields: [
      range("f", "초점거리", 24, 100, 1, 50, "mm"),
      select("lock", "비교 조건", ["촬영 위치 고정", "주 피사체 크기 유지"]),
      range("gap", "피사체와 배경 간격", 1, 15, 0.5, 5, "m"),
    ],
    draw(c, v) {
      const d = v.lock ? (4 * v.f) / 50 : 4,
        fg = (((140 * v.f) / 50) * 4) / d,
        bg = (((140 * v.f) / 50) * 4) / (d + v.gap);
      for (let i = 0; i < 5; i++) {
        const x = 400 + (i - 2) * bg * 1.6;
        box(c, x - bg * 0.4, 228 - bg, bg * 0.8, bg, "#477369");
        for (let j = 1; j < 5; j++)
          line(
            c,
            x - bg * 0.35,
            228 - (bg * j) / 5,
            x + bg * 0.35,
            228 - (bg * j) / 5,
            "#74998d",
            2,
          );
      }
      triangle(
        c,
        [
          [400 - fg * 0.25, 243],
          [400, 243 - fg * 0.8],
          [400 + fg * 0.25, 243],
        ],
        teal,
      );
      disk(c, 400, 243 - fg * 0.82, fg * 0.15, amber);
      label(c, "촬영 거리 " + fixed(d, 1) + " m", 38, 293, ink);
      return (
        "같은 높이인 물체의 배경상/주 피사체상 크기 비는 " +
        fixed(d / (d + v.gap), 2) +
        "입니다. 핀홀 투영에서 이 비는 촬영 위치에 의해 정해집니다."
      );
    },
  },
  {
    title: "리샘플링과 모아레",
    note: "미세한 줄무늬를 더 적은 표본으로 기록한 뒤 원래 크기로 확대해 보세요.",
    fields: [
      range("freq", "화면당 줄무늬 주기", 2, 60, 1, 32),
      range("samples", "가로 표본 수", 8, 120, 1, 40, "개"),
      select("filter", "픽셀 면적 적분", ["점 표본", "픽셀 폭 평균"]),
    ],
    draw(c, v) {
      const amplitude = v.filter
        ? Math.sin((Math.PI * v.freq) / v.samples) /
          ((Math.PI * v.freq) / v.samples)
        : 1;
      const gray = (value) =>
        "rgb(" + Array(3).fill(Math.round(127.5 * (1 + value))) + ")";
      for (let x = 0; x < 700; x++)
        box(
          c,
          50 + x,
          56,
          1,
          70,
          gray(Math.cos((2 * Math.PI * v.freq * x) / 700)),
        );
      for (let i = 0; i < v.samples; i++) {
        const start = Math.round((i * 700) / v.samples),
          stop = Math.round(((i + 1) * 700) / v.samples);
        box(
          c,
          50 + start,
          149,
          stop - start,
          70,
          gray(
            amplitude *
              Math.cos((2 * Math.PI * v.freq * (i + 0.5)) / v.samples),
          ),
        );
      }
      label(c, "위  원래 무늬", 50, 270, muted);
      label(c, "아래  표본 확대", 365, 270, teal);
      return (
        "나이퀴스트 한계는 화면당 " +
        fixed(v.samples / 2, 1) +
        "주기입니다. " +
        (v.freq >= v.samples / 2
          ? "한계 이상의 무늬에서 위상에 따른 소실이나 낮은 주파수로 접히는 현상이 나타납니다."
          : "현재 무늬의 주파수는 한계보다 낮습니다.") +
        " 픽셀 폭 평균은 고주파 대비를 낮춥니다."
      );
    },
  },
  {
    title: "레벨과 클리핑",
    note: "블랙·화이트 포인트를 안쪽으로 옮기고 계조가 소실되는 구간을 확인하세요.",
    fields: [
      range("black", "블랙 포인트", 0, 126, 1, 16),
      range("white", "화이트 포인트", 129, 255, 1, 235),
      range("gamma", "미드톤 감마", 0.3, 3, 0.1, 1),
    ],
    draw(c, v) {
      for (let i = 0; i < 256; i++) {
        const y =
            clamp((i - v.black) / (v.white - v.black), 0, 1) ** (1 / v.gamma),
          gray = Math.round(y * 255);
        const left = 64 + i * 2.6;
        box(c, left, 48, 2.7, 62, "rgb(" + [i, i, i] + ")");
        box(c, left, 126, 2.7, 62, "rgb(" + [gray, gray, gray] + ")");
        box(
          c,
          left,
          198,
          2.7,
          12,
          gray === 0 ? teal : gray === 255 ? amber : "#40554d",
        );
      }
      label(c, "위  원본   ·   아래  레벨 적용", 59, 267, muted);
      label(c, "민트  검정   ·   금색  흰색", 467, 267, ink, 16);
      return (
        "입력 0–" +
        v.black +
        "은 검정, " +
        v.white +
        "–255는 흰색으로 모입니다. 감마는 두 끝점 사이의 기울기를 조절합니다."
      );
    },
  },
  {
    title: "색차 서브샘플링과 색 경계",
    note: "같은 휘도 정보에 색차 표본의 간격만 바꾸어 작은 색 무늬가 어떻게 바뀌는지 확인하세요.",
    fields: [
      select("mode", "색차 표본", ["4:4:4", "4:2:2", "4:2:0"]),
      range("stripe", "줄무늬 폭", 1, 8, 1, 1, "px"),
      select("axis", "줄무늬 방향", ["수직", "수평", "체커보드"]),
    ],
    draw(c, v) {
      const shade = (x, y) => {
        const col = Math.floor(x / v.stripe),
          row = Math.floor(y / v.stripe);
        return [col, row, col + row][v.axis] % 2 ? 1 : -1;
      };
      const dx = v.mode ? 2 : 1,
        dy = v.mode === 2 ? 2 : 1;
      for (let y = 0; y < 14; y++)
        for (let x = 0; x < 24; x++) {
          let sum = 0;
          for (let j = 0; j < dy; j++)
            for (let i = 0; i < dx; i++)
              sum += shade(x - (x % dx) + i, y - (y % dy) + j);
          const color = (a) =>
            "rgb(" +
            [128 + 80 * a, 128 - 21 * a, 128 - 28 * a].map(Math.round) +
            ")";
          box(c, 72 + x * 10, 65 + y * 10, 10, 10, color(shade(x, y)));
          box(c, 482 + x * 10, 65 + y * 10, 10, 10, color(sum / (dx * dy)));
        }
      label(c, "원본", 140, 260, muted);
      label(c, "색차 축소 후 확대", 500, 260, teal);
      return (
        "24 × 14 영역에서 밝기 표본은 336개, 각 색차 성분은 " +
        336 / dx / dy +
        "개입니다. 인접 색차를 평균한 다음 같은 값으로 확대하는 근사입니다."
      );
    },
  },
  {
    title: "ND 필터와 장노출",
    note: "필터로 줄인 광량만큼 노출 시간을 늘리고 같은 밝기에서의 움직임 기록을 비교하세요.",
    fields: [
      range("nd", "ND 광량 감소", 0, 12, 1, 6, "stop"),
      select("t", "기준 셔터 시간", [
        "1/1000초",
        "1/250초",
        "1/60초",
        "1/15초",
      ]),
      range("speed", "물결 이동 속도", 0.1, 2, 0.1, 0.8, "m/s"),
    ],
    draw(c, v) {
      const base = 1 / [1000, 250, 60, 15][v.t],
        adjusted = base * 2 ** v.nd;
      [base, adjusted].forEach((t, i) => {
        const y = 62 + i * 90;
        for (let j = 0; j < 90; j++) {
          const x = 120 + ((j * 71) % 560),
            yy = y + ((j * 23) % 58);
          const extent = Math.min(140, 1 + v.speed * t * 55);
          line(c, x, yy, x + extent, yy, j % 4 ? "#539a90" : teal, 2);
        }
        label(c, i ? "ND 적용" : "기준", 25, y + 38, ink, 17);
      });
      label(c, "센서 노출량을 동일하게 유지한 조건", 35, 278, muted);
      return (
        "투과율 " +
        fixed(100 / 2 ** v.nd, 3) +
        "%, 보정한 셔터 시간 " +
        fixed(adjusted, 4) +
        "초, 노출 중 물결 이동 거리 " +
        fixed(v.speed * adjusted, 3) +
        " m입니다. 궤적 길이는 도표 안에서 잘라 표시합니다."
      );
    },
  },
];

function element(tag, text) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
}

/** Attach a chapter's self-contained experiment and return its lifecycle cleanup. */
function mountPlate(container, lab) {
  const controller = new AbortController();
  const listen = (el, name, cb) =>
    el.addEventListener(name, cb, { signal: controller.signal });
  const root = element("section"),
    title = element("h3", lab.title),
    note = element("p", lab.note);
  root.className = "card chapter-lab";
  const canvas = element("canvas");
  canvas.width = W * 1.5;
  canvas.height = H * 1.5;
  canvas.style.cssText =
    "display:block;width:100%;height:auto;border-radius:.75rem";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", lab.title);
  const result = element("p"),
    controls = element("div"),
    actions = element("div");
  controls.style.cssText =
    "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:1rem;margin:1rem 0";
  actions.className = "row";
  const state = {},
    sync = [];
  let frame = 0,
    pending = false,
    disposed = false;
  const context = canvas.getContext("2d");
  function paint() {
    if (disposed) return;
    pending = false;
    context.save();
    context.setTransform(1.5, 0, 0, 1.5, 0, 0);
    grid(context);
    result.textContent = lab.draw(context, state);
    context.restore();
  }
  function update() {
    sync.forEach((fn) => fn());
    if (!pending) {
      pending = true;
      frame = requestAnimationFrame(paint);
    }
  }
  for (const f of lab.fields) {
    state[f.key] = f.value;
    const wrap = element("div"),
      caption = element("label", f.label);
    wrap.append(caption);
    caption.style.display = "block";
    if (f.options) {
      const input = element("select");
      input.setAttribute("aria-label", f.label);
      f.options.forEach((text, i) => {
        const option = element("option", text);
        option.value = i;
        input.append(option);
      });
      caption.append(input);
      sync.push(() => {
        input.value = state[f.key];
      });
      listen(input, "change", () => {
        state[f.key] = Number(input.value);
        update();
      });
    } else {
      const row = element("div"),
        slider = element("input"),
        number = element("input");
      slider.type = "range";
      number.type = "number";
      row.style.cssText = "display:flex;align-items:center;gap:.35rem";
      slider.style.cssText = "flex:1;min-width:1rem";
      number.style.width = "5.25rem";
      for (const input of [slider, number]) {
        input.min = f.min;
        input.max = f.max;
        input.step = f.step;
        input.setAttribute(
          "aria-label",
          f.label +
            " " +
            (f.unit || "") +
            (input === number ? " 직접 입력" : " 슬라이더"),
        );
      }
      caption.append(slider);
      row.append(number, element("span", f.unit));
      wrap.append(row);
      const read = (input) => {
        if (!input.value || !input.validity.valid) return;
        state[f.key] = input.valueAsNumber;
        update();
      };
      listen(slider, "input", () => read(slider));
      listen(number, "input", () => read(number));
      listen(number, "blur", () => {
        number.value = state[f.key];
      });
      sync.push(() => {
        slider.value = state[f.key];
        number.value = state[f.key];
        slider.setAttribute("aria-valuetext", state[f.key] + " " + f.unit);
      });
    }
    controls.append(wrap);
  }
  if (lab.drag) {
    canvas.style.touchAction = "none";
    canvas.style.cursor = "crosshair";
    const drag = (event) => {
      const bounds = canvas.getBoundingClientRect();
      lab.drag(
        state,
        ((event.clientX - bounds.left) * W) / bounds.width,
        ((event.clientY - bounds.top) * H) / bounds.height,
      );
      update();
    };
    listen(canvas, "pointerdown", (event) => {
      canvas.setPointerCapture(event.pointerId);
      drag(event);
    });
    listen(canvas, "pointermove", (event) => {
      if (canvas.hasPointerCapture(event.pointerId)) drag(event);
    });
  }
  const reset = element("button", "기본값 복원"),
    download = element("button", "실습 도표 PNG 저장");
  reset.type = download.type = "button";
  listen(reset, "click", () => {
    lab.fields.forEach((f) => {
      state[f.key] = f.value;
    });
    update();
  });
  listen(download, "click", () => {
    if (pending) {
      cancelAnimationFrame(frame);
      paint();
    }
    const output = element("canvas");
    output.width = 1200;
    const probe = output.getContext("2d");
    const lines = [],
      contents = [
        lab.fields
          .map(
            (f) =>
              f.label +
              " " +
              (f.options
                ? f.options[state[f.key]]
                : state[f.key] + " " + f.unit),
          )
          .join("   ·   "),
        result.textContent,
      ];
    probe.font = "22px system-ui, sans-serif";
    for (const paragraph of contents) {
      let row = "";
      for (const word of paragraph.split(" ")) {
        const next = row ? row + " " + word : word;
        if (row && probe.measureText(next).width > 1110) {
          lines.push(row);
          row = word;
        } else row = next;
      }
      lines.push(row);
    }
    output.height = 600 + lines.length * 36;
    const c = output.getContext("2d");
    box(c, 0, 0, output.width, output.height, "#112421");
    label(c, lab.title, 42, 50, ink, 32);
    c.drawImage(canvas, 0, 72);
    lines.forEach((t, i) => label(c, t, 42, 585 + i * 36, i ? ink : teal, 22));
    output.toBlob((blob) => {
      if (!blob || disposed) return;
      const link = element("a"),
        url = URL.createObjectURL(blob);
      link.href = url;
      link.download = "Camera Practice - " + lab.title + ".png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, "image/png");
  });
  actions.append(reset, download);
  if (lab.source) {
    const source = element("a", lab.source[0]);
    source.href = lab.source[1];
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    actions.append(source);
  }
  root.append(title, note, canvas, controls, result, actions);
  container.append(root);
  sync.forEach((fn) => fn());
  paint();
  return () => {
    disposed = true;
    controller.abort();
    cancelAnimationFrame(frame);
    root.remove();
  };
}

export function mountLab(container, index) {
  if (!labs[index]) throw new RangeError("존재하지 않는 실습 단원입니다.");
  const choices = [labs[index], extraLabs[index]].filter(Boolean);
  const host = element("div"),
    selectLabel = element("label", "실습 선택 "),
    picker = element("select");
  choices.forEach((lab, i) => {
    const opt = element("option", lab.title);
    opt.value = String(i);
    picker.append(opt);
  });
  if (choices.length > 1) {
    selectLabel.append(picker);
    host.append(selectLabel);
  }
  container.append(host);
  let cleanup = mountPlate(host, choices[0]);
  const change = () => {
    cleanup();
    cleanup = mountPlate(host, choices[Number(picker.value)]);
  };
  picker.addEventListener("change", change);
  return () => {
    picker.removeEventListener("change", change);
    cleanup();
    host.remove();
  };
}
