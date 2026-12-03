// Original layered illustrations. Coordinates refer to a 960 × 540 reference frame.
// World distances are in metres, optical dimensions in millimetres and time in seconds.
const W = 960;
const H = 540;
const PAD = 220;
/** @type {Array<[string,string,number,number,number,string,string]>} */
const definitions = [
  ["landscape", "맑은 날 산정호수", 14, 5500, 0, "lake", "cabin"],
  ["overcast", "흐린 날의 산책로", 12, 6800, 0, "cloud", "tree"],
  ["sunset", "해 질 무렵의 호수", 11, 3900, 0, "dusk", "boat"],
  ["city", "야간 도시", 6, 4200, 8, "night", "car"],
  ["stars", "별이 보이는 밤하늘", -3, 4500, 0, "stars", "camp"],
  ["backlit", "역광 인물", 13, 4600, 0, "dusk", "portrait"],
  ["indoor", "창가의 인물", 8, 3500, 0, "room", "portrait"],
  ["studio", "스튜디오 인물", 10, 5500, 0, "studio", "portrait"],
  ["runner", "트랙을 달리는 사람", 13, 5500, 4, "track", "runner"],
  ["car", "도로 위 자동차", 14, 5500, 12, "road", "car"],
  ["bicycle", "자전거 도로", 13, 5600, 6, "road", "bicycle"],
  ["water", "계곡의 물결", 11, 6300, 1.5, "river", "current"],
  ["food", "창가의 감귤", 8, 4100, 0, "table", "citrus"],
  ["product", "제품 스틸 라이프", 10, 5200, 0, "still", "bottle"],
  ["architecture", "아치 회랑", 13, 5400, 0, "plaza", "arcade"],
  ["macro", "꽃 위의 무당벌레", 12, 5600, 0, "garden", "ladybird"],
];
export const scenes = definitions.map(
  ([id, title, ev, light, speed, background, subject]) => ({
    id,
    title,
    ev,
    light,
    speed,
    background,
    subject,
  }),
);

const clip = (x, low, high) => Math.min(high, Math.max(low, x));
const tau = 2 * Math.PI;
function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function surface(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
function area(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function poly(c, color, points) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function oval(c, color, x, y, rx, ry = rx, turn = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, tau);
  c.fill();
}
function line(c, color, weight, points) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = weight;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
}
function gradient(c, x1, y1, x2, y2, colors) {
  const g = c.createLinearGradient(x1, y1, x2, y2);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function evergreen(c, x, y, h, color) {
  const w = h * 0.18;
  area(c, color, x - w * 0.09, y - h * 0.75, w * 0.18, h * 0.75);
  const outline = [[x, y - h]];
  for (let j = 1; j < 7; j++) {
    const level = j / 7;
    outline.push(
      [x + w * level, y - h * (1 - level)],
      [x + w * level * 0.53, y - h * (1 - level + 0.025)],
    );
  }
  outline.push(
    [x, y - h * 0.09],
    ...outline
      .slice(1)
      .reverse()
      .map(([px, py]) => [2 * x - px, py]),
  );
  poly(c, color, outline);
}

const palettes = {
  lake: [
    "#588aa1",
    "#c8d5c6",
    "#eee3bc",
    "#8fa6a5",
    "#537d83",
    "#325e61",
    "#264d48",
    "#88aca1",
    "#2e665e",
  ],
  cloud: [
    "#86959f",
    "#b5c2bf",
    "#d9d7c5",
    "#98a7a6",
    "#788f92",
    "#617e7e",
    "#395a57",
    "#8ca6a2",
    "#536d66",
  ],
  dusk: [
    "#78829d",
    "#e3a49a",
    "#ffdcac",
    "#b39ba8",
    "#a17e87",
    "#795e74",
    "#534956",
    "#ba8d8b",
    "#705b70",
  ],
  stars: [
    "#111c37",
    "#273f59",
    "#758493",
    "#5b6983",
    "#465677",
    "#2c425b",
    "#192f3e",
    "#425d6a",
    "#243e4b",
  ],
};
function mountains(c, kind, rng) {
  const p = palettes[kind] || palettes.lake;
  area(
    c,
    gradient(c, 0, -70, 0, 356, p.slice(0, 3)),
    -PAD,
    -PAD,
    W + 2 * PAD,
    H + 2 * PAD,
  );
  if (kind === "stars") {
    for (let i = 0; i < 1100; i++) {
      const x = rng() * (W + 2 * PAD) - PAD,
        y = rng() * 450 - 140;
      oval(
        c,
        "rgba(237,243,242," + (0.25 + rng() * 0.65) + ")",
        x,
        y,
        0.35 + rng() * 0.95,
      );
    }
  } else {
    const x = kind === "dusk" ? 690 : 710,
      y = kind === "dusk" ? 183 : 94;
    const glow = c.createRadialGradient(x, y, 4, x, y, 116);
    glow.addColorStop(0, "#fff5d35c");
    glow.addColorStop(1, "#ffe9c100");
    oval(c, glow, x, y, 116);
    oval(
      c,
      kind === "cloud" ? "#d7d8c9" : "#ffebc5",
      x,
      y,
      kind === "dusk" ? 42 : 29,
    );
    for (let j = 0; j < 46; j++) {
      const px = rng() * 1300 - 170,
        py = 34 + rng() * 123;
      oval(c, "rgba(247,235,211,.16)", px, py, 12 + rng() * 72, 1 + rng() * 3);
    }
  }
  for (let layer = 0; layer < 5; layer++) {
    const points = [];
    const heights = [];
    const spacing = layer < 3 ? 52 : 36;
    for (let x = -PAD - 50; x <= W + PAD + spacing; x += spacing) {
      let y =
        162 +
        layer * 34 +
        Math.sin(x / (100 + layer * 13) + layer * 1.93) * (38 - layer * 4) +
        (rng() - 0.5) * (layer < 3 ? 56 : 25);
      if (layer < 3) y -= Math.exp(-(((x - 275 + layer * 65) / 92) ** 2)) * 85;
      heights.push([x, y]);
    }
    for (let j = 0; j < heights.length - 1; j++) {
      const [x, y] = heights[j],
        [nx, ny] = heights[j + 1];
      for (let k = 0; k < 6; k++)
        points.push([
          x + ((nx - x) * k) / 6,
          y + ((ny - y) * k) / 6 + (rng() - 0.5) * 4,
        ]);
    }
    poly(c, p[3 + Math.min(layer, 3)], [
      ...points,
      [W + PAD + 50, 380],
      [-PAD - 50, 380],
    ]);
    if (layer < 3) {
      heights.slice(1, -1).forEach(([x, y], index) => {
        const [ax, ay] = heights[index],
          [bx, by] = heights[index + 2];
        if (y < ay - 12 && y < by - 10) {
          poly(c, kind === "stars" ? "#b7c3cb66" : "#f0eee2b8", [
            [x, y + 1],
            [x + (bx - x) * 0.58, y + (by - y) * 0.58],
            [x + 12, y + 13],
            [x + 7, y + 20],
            [x - 1, y + 10],
            [x - 14, y + 24],
            [x - 11, y + 12],
            [x + (ax - x) * 0.52, y + (ay - y) * 0.52],
          ]);
          poly(c, "rgba(13,39,56,.1)", [
            [x, y],
            [x + 12, y + 15],
            [x + 8, y + 30],
            [x + 42, y + 78],
            [x + 18, y + 96],
            [x - 9, y + 43],
          ]);
        }
      });
    } else {
      for (const [x, y] of points) evergreen(c, x, y + 5, 3 + rng() * 11, p[6]);
    }
  }
  const horizon = 347;
  area(
    c,
    gradient(c, 0, horizon, 0, 590, [p[7], p[8]]),
    -PAD,
    horizon,
    W + 2 * PAD,
    H,
  );
  for (let i = 0; i < 750; i++) {
    const x = rng() * (W + 2 * PAD) - PAD,
      y = horizon + rng() * 291;
    const reflected =
      Math.abs(x - 694) < (y - horizon) * 0.38 + 6 && kind === "dusk";
    area(
      c,
      reflected ? "#ffe3b789" : i % 2 ? "#e1e7cf3a" : "#20495125",
      x,
      y,
      1 + rng() * (3 + (y - horizon) * 0.16),
      0.45 + rng() * 1.4,
    );
  }
  poly(c, p[6], [
    [-PAD, 320],
    [-75, 312],
    [65, 333],
    [174, 338],
    [236, 352],
    [161, 355],
    [94, 363],
    [-PAD, 381],
  ]);
  for (let i = 0; i < 65; i++) {
    const x = rng() * 380 - 170;
    evergreen(c, x, 347 - Math.max(0, 120 - x) * 0.085, 7 + rng() * 31, p[6]);
  }
}
function city(c, rng, night) {
  const sky = night
    ? ["#152644", "#5e647f", "#d99182"]
    : ["#85b9c2", "#ecdfbf", "#c6c2a8"];
  area(
    c,
    gradient(c, 0, -80, 0, 390, sky),
    -PAD,
    -PAD,
    W + 2 * PAD,
    H + 2 * PAD,
  );
  for (let layer = 0; layer < 2; layer++) {
    let x = -PAD;
    while (x < W + PAD) {
      const w = 18 + rng() * 74,
        y = 100 + layer * 46 + rng() * 160;
      const c1 = night
        ? layer
          ? "#354459"
          : "#5b6174"
        : layer
          ? "#72847e"
          : "#a2b2a3";
      area(c, c1, x, y, w, 415 - y);
      poly(c, night ? "#26374c" : "#657b75", [
        [x + w, y],
        [x + w + 7, y + 6],
        [x + w + 7, 415],
        [x + w, 415],
      ]);
      for (let wy = y + 8; wy < 385; wy += 11)
        for (let wx = x + 5; wx < x + w - 5; wx += 10) {
          if (rng() > 0.33)
            area(
              c,
              night ? (rng() > 0.5 ? "#d9b77e" : "#82a8ae") : "#c6c7ae",
              wx,
              wy,
              4,
              3,
            );
        }
      x += w + 1 + rng() * 12;
    }
  }
  area(c, night ? "#37434e" : "#81918a", -PAD, 363, W + 2 * PAD, 20);
  area(
    c,
    gradient(
      c,
      0,
      383,
      0,
      580,
      night ? ["#253448", "#46485b"] : ["#6d7674", "#444f51"],
    ),
    -PAD,
    383,
    W + 2 * PAD,
    400,
  );
  for (let x = -PAD; x < W + PAD; x += 135)
    poly(c, "#d8cda4", [
      [x, 470],
      [x + 62, 470],
      [x + 66, 473],
      [x - 2, 473],
    ]);
  for (let x = -100; x < 1100; x += 230) {
    line(c, night ? "#273849" : "#5b716e", 3, [
      [x, 376],
      [x, 289],
      [x + 15, 279],
      [x + 34, 279],
    ]);
    line(c, night ? "#ffda91" : "#d6d7c6", 4, [
      [x + 23, 280],
      [x + 34, 280],
    ]);
  }
}
function room(c, kind, rng) {
  const studio = kind === "studio" || kind === "still",
    garden = kind === "garden";
  const colors = garden
    ? ["#254b43", "#6c9166", "#b6ac70"]
    : studio
      ? ["#84a9a2", "#8eaaa0", "#415e5f"]
      : ["#d0c4a5", "#c29c79", "#826e65"];
  area(
    c,
    gradient(c, -80, -60, 940, 500, colors),
    -PAD,
    -PAD,
    W + 2 * PAD,
    H + 2 * PAD,
  );
  if (garden) {
    for (let i = 0; i < 130; i++)
      oval(
        c,
        "rgba(223,231,155,.12)",
        rng() * 1320 - 180,
        rng() * 760 - 110,
        3 + rng() * 27,
      );
    return;
  }
  if (!studio) {
    area(c, "#cfbfa0", 80, -100, 290, 385);
    area(
      c,
      gradient(c, 100, -50, 270, 282, ["#a5c2bd", "#edf0d2"]),
      92,
      -85,
      266,
      356,
    );
    for (let i = 0; i < 4; i++) area(c, "#aca891", 95, 32 + i * 72, 260, 5);
    area(c, "#b4ad95", 224, -85, 8, 355);
    poly(c, "#fff2c13a", [
      [89, 284],
      [349, 284],
      [700, 590],
      [390, 590],
    ]);
  }
  area(
    c,
    gradient(
      c,
      0,
      368,
      50,
      590,
      studio ? ["#859790", "#506768"] : ["#a7795d", "#6d5147"],
    ),
    -PAD,
    382,
    W + 2 * PAD,
    420,
  );
  if (!studio)
    for (let i = 0; i < 110; i++) {
      const x = rng() * 1300 - 170,
        y = 384 + rng() * 250;
      line(c, "#ebbe8838", 0.8, [
        [x, y],
        [x + 16 + rng() * 94, y + rng() * 2],
      ]);
    }
}
function backdrop(c, kind, rng) {
  if (["lake", "dusk", "cloud", "stars", "river", "track"].includes(kind)) {
    mountains(c, kind === "river" ? "cloud" : kind, rng);
    if (kind === "track") {
      area(c, "#a86b57", -PAD, 370, W + PAD * 2, 400);
      for (let i = 0; i < 5; i++)
        line(c, "#ecceb6", 2, [
          [-PAD, 386 + i * 36],
          [W + PAD, 377 + i * 26],
        ]);
    }
  } else if (["road", "night", "plaza"].includes(kind)) {
    city(c, rng, kind === "night");
    if (kind === "plaza") area(c, "#b3a48c", -PAD, 379, W + PAD * 2, 360);
  } else room(c, kind, rng);
}

function wheel(c, x, y, r) {
  oval(c, "#293b40", x, y, r);
  oval(c, "#d5d3bd", x, y, r * 0.79);
  oval(c, "#53666a", x, y, r * 0.54);
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8;
    line(c, "#a9b5aa", 1.6, [
      [x, y],
      [x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76],
    ]);
  }
  oval(c, "#26373c", x, y, 4);
}
function subjectArt(c, kind, rng) {
  // Origin is the subject's point of contact with the ground.
  if (kind === "cabin") {
    poly(c, "#41625a", [
      [-166, 0],
      [-113, -14],
      [-35, -18],
      [72, -15],
      [139, -4],
      [173, 3],
      [93, 7],
      [-97, 7],
    ]);
    for (let i = 0; i < 29; i++) {
      const x = rng() * 252 - 126;
      evergreen(c, x, -6, 13 + rng() * 51, "#36584f");
    }
    area(c, "#b16c46", -28, -34, 62, 29);
    poly(c, "#613f34", [
      [-35, -34],
      [-8, -56],
      [42, -52],
      [35, -31],
    ]);
    poly(c, "#d39462", [
      [-34, -34],
      [-8, -55],
      [9, -34],
      [9, -7],
      [-34, -7],
    ]);
    line(c, "#e6c49a", 2, [
      [-37, -33],
      [-8, -57],
      [12, -33],
    ]);
    area(c, "#384c48", -23, -29, 9, 11);
    area(c, "#523d34", -5, -22, 8, 15);
    area(c, "#f0cd8f", 19, -27, 9, 9);
    line(c, "#9b8971", 2, [
      [27, -4],
      [75, 6],
      [97, 6],
    ]);
    return;
  }
  if (kind === "tree") {
    poly(c, "#554a3d", [
      [-9, 0],
      [-4, -95],
      [-36, -128],
      [-27, -124],
      [1, -105],
      [18, -145],
      [23, -139],
      [7, -93],
      [12, 0],
    ]);
    for (let i = 0; i < 96; i++) {
      const a = rng() * tau,
        r = Math.sqrt(rng());
      oval(
        c,
        ["#627752", "#738054", "#899056", "#536a4f"][i % 4],
        Math.cos(a) * 68 * r,
        -131 + Math.sin(a) * 46 * r,
        8 + rng() * 19,
      );
    }
    return;
  }
  if (kind === "boat") {
    poly(c, "#4a3c46", [
      [-72, -12],
      [65, -12],
      [44, 0],
      [-38, 0],
    ]);
    line(c, "#725b51", 3, [
      [1, -14],
      [1, -126],
    ]);
    poly(c, "#eee0bf", [
      [-4, -122],
      [-6, -22],
      [-63, -22],
    ]);
    poly(c, "#bd7657", [
      [5, -106],
      [57, -23],
      [5, -23],
    ]);
    return;
  }
  if (kind === "camp") {
    poly(c, "#4b5a59", [
      [-88, 0],
      [-20, -67],
      [86, 0],
    ]);
    poly(c, "#d49b55", [
      [-88, 0],
      [-20, -67],
      [8, 0],
    ]);
    poly(c, "#6c574b", [
      [-44, 0],
      [-23, -38],
      [-8, 0],
    ]);
    return;
  }
  if (kind === "portrait") {
    oval(c, "#30394040", 3, 0, 89, 9);
    poly(c, "#293f48", [
      [-83, 0],
      [-72, -83],
      [-38, -107],
      [30, -110],
      [73, -84],
      [84, 0],
    ]);
    poly(c, "#527170", [
      [-72, -84],
      [-39, -104],
      [-19, -86],
      [-44, -40],
      [-50, 0],
      [-83, 0],
    ]);
    poly(c, "#a76851", [
      [-29, -129],
      [26, -133],
      [25, -103],
      [4, -79],
      [-24, -99],
    ]);
    oval(c, "#4c3936", 0, -168, 44, 52, -0.12);
    oval(c, "#be876b", 2, -157, 34, 43, -0.08);
    oval(c, "#cc9474", -4, -158, 28, 36, -0.1);
    poly(c, "#553b36", [
      [-37, -165],
      [-38, -188],
      [-22, -209],
      [5, -216],
      [36, -200],
      [42, -168],
      [27, -155],
      [24, -181],
      [8, -180],
      [-6, -191],
      [-22, -173],
    ]);
    line(c, "#6a493d", 2, [
      [-23, -162],
      [-15, -164],
      [-9, -162],
    ]);
    line(c, "#65483e", 2, [
      [6, -162],
      [13, -164],
      [18, -161],
    ]);
    line(c, "#995f51", 1.8, [
      [-3, -157],
      [-6, -145],
      [-1, -144],
    ]);
    line(c, "#915d50", 2, [
      [-9, -136],
      [-2, -134],
      [7, -136],
    ]);
    return;
  }
  if (kind === "car") {
    oval(c, "#25343e50", 0, 1, 118, 8);
    poly(c, "#b6654b", [
      [-117, -13],
      [-110, -47],
      [-68, -58],
      [-38, -88],
      [30, -88],
      [68, -63],
      [110, -54],
      [120, -33],
      [115, -15],
    ]);
    poly(c, "#344f59", [
      [-57, -59],
      [-33, -82],
      [25, -82],
      [57, -59],
    ]);
    line(c, "#d4916b", 3, [
      [-9, -83],
      [-9, -58],
    ]);
    line(c, "#deb28a", 3, [
      [-103, -48],
      [-58, -56],
      [69, -56],
      [102, -49],
    ]);
    area(c, "#d7d29c", 95, -44, 19, 7);
    area(c, "#973f3f", -111, -41, 9, 7);
    for (const x of [-72, 72]) wheel(c, x, -17, 22);
    return;
  }
  if (kind === "bicycle") {
    for (const x of [-69, 64]) wheel(c, x, -34, 34);
    line(c, "#cd7544", 6, [
      [-69, -34],
      [-29, -83],
      [5, -34],
      [-69, -34],
      [-29, -83],
      [45, -83],
      [5, -34],
      [45, -83],
      [64, -34],
    ]);
    line(c, "#35434a", 5, [
      [46, -85],
      [40, -101],
      [57, -104],
    ]);
  }
  if (kind === "runner" || kind === "bicycle") {
    const cycling = kind === "bicycle",
      y = cycling ? -21 : 0;
    c.save();
    c.translate(0, y);
    line(c, "#925a46", 13, [
      [-17, -88],
      [-39, cycling ? -43 : -51],
      [-66, cycling ? -32 : -62],
    ]);
    line(c, "#c78768", 13, [
      [-14, -88],
      [15, -54],
      [cycling ? 6 : 35, cycling ? -18 : -5],
    ]);
    line(c, "#31424a", 9, [
      [cycling ? 4 : 34, cycling ? -16 : -5],
      [cycling ? 18 : 49, cycling ? -16 : -3],
    ]);
    line(c, "#a16b52", 10, [
      [6, -129],
      [-26, -114],
      [-39, -128],
    ]);
    poly(c, "#d58d49", [
      [-25, -92],
      [-8, -134],
      [10, -139],
      [22, -127],
      [1, -87],
    ]);
    poly(c, "#344953", [
      [-25, -97],
      [2, -90],
      [-3, -75],
      [-29, -82],
    ]);
    line(c, "#ca9070", 9, [
      [12, -130],
      [24, -108],
      [cycling ? 46 : 48, cycling ? -85 : -122],
    ]);
    oval(c, "#cc9574", 12, -153, 14, 17, -0.19);
    poly(c, "#38525c", [
      [-3, -153],
      [-4, -166],
      [4, -174],
      [19, -173],
      [29, -160],
      [12, -161],
    ]);
    c.restore();
    return;
  }
  if (kind === "current") {
    for (let i = 0; i < 110; i++) {
      const x = rng() * 370 - 185,
        y = rng() * 70 - 40;
      line(c, "rgba(230,242,223," + (0.25 + rng() * 0.6) + ")", 1 + rng() * 2, [
        [x, y],
        [x + 9, y - 2],
        [x + 18 + rng() * 13, y],
      ]);
    }
    for (const x of [-101, -32, 75]) oval(c, "#56645c", x, -12, 17, 8, -0.15);
    return;
  }
  if (kind === "citrus") {
    oval(c, "#55413750", 5, -5, 130, 22);
    oval(c, "#ddd3b2", 0, -13, 125, 27);
    oval(c, "#b3aa91", 0, -15, 105, 18);
    for (const [x, y, r] of [
      [0, -72, 36],
      [-49, -45, 34],
      [37, -46, 32],
      [82, -32, 22],
    ]) {
      const flesh = c.createRadialGradient(
        x - r * 0.4,
        y - r * 0.5,
        r * 0.05,
        x,
        y,
        r * 1.05,
      );
      flesh.addColorStop(0, "#ffc470");
      flesh.addColorStop(0.64, "#e69342");
      flesh.addColorStop(1, "#b46a33");
      oval(c, flesh, x, y, r, r * 0.94);
      oval(c, "#626c42", x - 2, y - r * 0.8, 4, 2);
      for (let i = 0; i < 100; i++) {
        const a = rng() * tau,
          t = Math.sqrt(rng()) * r * 0.88;
        oval(c, "#aa6b363d", x + Math.cos(a) * t, y + Math.sin(a) * t, 0.7);
      }
    }
    oval(c, "#587c50", -24, -108, 23, 8, 0.34);
    return;
  }
  if (kind === "bottle") {
    oval(c, "#304f4d40", 15, -3, 88, 9);
    area(c, "#c3b99e", -100, -29, 200, 28);
    area(c, "#e0d5b7", -100, -34, 200, 6);
    const glass = gradient(c, -38, 0, 38, 0, [
      "#315b54",
      "#799c82",
      "#537969",
      "#214c48",
    ]);
    poly(c, glass, [
      [-35, -33],
      [-38, -42],
      [-38, -143],
      [-31, -153],
      [-17, -158],
      [-17, -177],
      [17, -177],
      [17, -158],
      [32, -152],
      [38, -143],
      [38, -42],
      [34, -33],
    ]);
    area(c, "#d7ba8b", -20, -198, 40, 23);
    for (let x = -17; x < 18; x += 4) area(c, "#9a896b", x, -196, 1, 19);
    area(c, "#dfd6b6", -36, -118, 72, 54);
    oval(c, "#61786a", 0, -100, 7);
    for (let i = 0; i < 3; i++)
      area(c, "#87907a", -13 + i * 2, -86 + i * 4, 26 - i * 4, 1);
    return;
  }
  if (kind === "arcade") {
    for (let i = 3; i >= 0; i--) {
      const x = (i - 1.5) * 68,
        y = -133 + i * 6;
      area(c, "#a8795b", x - 36, y - 24, 72, 25);
      c.strokeStyle = gradient(c, x - 40, 0, x + 40, 0, [
        "#ae8165",
        "#d7b18b",
        "#bc9170",
      ]);
      c.lineWidth = 17;
      c.beginPath();
      c.arc(x, y + 41, 34, Math.PI, tau);
      c.stroke();
      area(c, "#d3aa85", x - 42, y + 40, 17, -y - 40);
      area(c, "#a98164", x + 25, y + 40, 17, -y - 40);
      area(c, "#e1c39d", x - 45, y + 37, 23, 7);
    }
    return;
  }
  // Macro subject with vein detail, pollen and paired elytra.
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    oval(
      c,
      j % 2 ? "#f1d49a" : "#e5b775",
      Math.cos(a) * 60,
      -53 + Math.sin(a) * 24,
      53,
      15,
      a * 0.5,
    );
  }
  oval(c, "#a37e3e", -4, -52, 51, 23);
  for (let i = 0; i < 130; i++) {
    const a = rng() * tau,
      r = Math.sqrt(rng());
    oval(
      c,
      "#e0b366",
      -4 + Math.cos(a) * 48 * r,
      -53 + Math.sin(a) * 20 * r,
      1 + rng() * 1.4,
    );
  }
  for (let j = 0; j < 3; j++)
    line(c, "#3b3935", 2, [
      [-25 + j * 15, -59],
      [-32 + j * 18, -48],
      [-38 + j * 18, -47],
    ]);
  oval(c, "#343837", 28, -67, 15, 11, -0.2);
  oval(c, "#bd5141", 0, -68, 33, 22, -0.13);
  line(c, "#793e35", 2, [
    [-30, -63],
    [0, -76],
    [24, -74],
  ]);
  for (const [x, y] of [
    [-18, -71],
    [-4, -83],
    [7, -63],
    [18, -78],
    [-8, -57],
  ])
    oval(c, "#3a3d37", x, y, 4, 3);
}

function foreground(c, scene, rng) {
  if (["lake", "dusk", "stars", "cloud", "river"].includes(scene.background)) {
    const dark = scene.background === "stars" ? "#172a38" : "#23423d";
    poly(c, dark, [
      [-PAD, 444],
      [-42, 459],
      [63, 482],
      [126, 491],
      [199, 527],
      [271, 553],
      [W + PAD, 629],
      [W + PAD, H + PAD],
      [-PAD, H + PAD],
    ]);
    for (const x of [-112, -62, -11, 33, 80])
      evergreen(c, x, 491 + (x + 15) * 0.16, 86 + rng() * 109, dark);
    for (let i = 0; i < 34; i++) {
      const x = rng() * 180 - 110;
      line(c, "#6d826345", 1.8, [
        [x, 495],
        [x + 2 + rng() * 13, 477 - rng() * 21],
      ]);
    }
  } else if (scene.background === "garden") {
    for (const [x, y, a] of [
      [48, 468, -0.5],
      [904, 494, 0.4],
      [953, 293, -0.8],
    ])
      oval(c, "#446b4b", x, y, 133, 39, a);
  } else if (scene.background === "table") {
    poly(c, "#d2bd975c", [
      [-75, 458],
      [123, 446],
      [209, 565],
      [-60, 620],
    ]);
    for (let i = 0; i < 20; i++)
      line(c, "#967c694f", 1, [
        [-25 + i * 7, 454],
        [58 + i * 7, 555],
      ]);
  }
}

const artwork = new Map();
function getArt(scene) {
  if (artwork.has(scene.id)) return artwork.get(scene.id);
  // Bound memory even when learners browse every scene on a mobile device.
  if (artwork.size >= 3) artwork.delete(artwork.keys().next().value);
  const rng = random(31337 + scenes.indexOf(scene) * 401);
  const back = surface(W + PAD * 2, H + PAD * 2),
    front = surface(back.width, back.height);
  const backCtx = back.getContext("2d"),
    frontCtx = front.getContext("2d");
  backCtx.translate(PAD, PAD);
  frontCtx.translate(PAD, PAD);
  backdrop(backCtx, scene.background, rng);
  foreground(frontCtx, scene, rng);
  const subject = surface(440, 320),
    s = subject.getContext("2d");
  s.translate(220, 248);
  subjectArt(s, scene.subject, rng);
  const layers = { back, front, subject };
  artwork.set(scene.id, layers);
  return layers;
}

const linear = Float32Array.from({ length: 256 }, (_, i) => {
  const s = i / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
});
const srgb = Uint8ClampedArray.from({ length: 8193 }, (_, i) => {
  const v = i / 8192;
  return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
});
function pixels(ctx, w, h, k, scene) {
  const raster = ctx.getImageData(0, 0, w, h),
    dst = raster.data;
  const spatial = Boolean(k.distortion || k.aberration || k.rolling);
  const src = spatial ? new Uint8ClampedArray(dst) : dst;
  const hist = Array.from({ length: 3 }, () => new Uint32Array(256));
  const optical = (2 ** (k.ev - k.nd) * k.time) / k.aperture ** 2;
  const gain = k.iso / 100;
  const colorShift = (1 / k.light - 1 / k.wb) * 2300;
  const tint = k.tint / 100;
  const gains = [
    Math.exp(colorShift + tint * 0.22),
    Math.exp(-tint * 0.35),
    Math.exp(-colorShift + tint * 0.22),
  ];
  const capacity = 18000,
    readNoise = 2.3 / capacity;
  const jitter = random(k.seed);
  let black = 0,
    white = 0;
  for (let y = 0; y < h; y++) {
    const dy = ((y + 0.5) / h) * 2 - 1;
    for (let x = 0; x < w; x++) {
      const dx = ((x + 0.5) / w) * 2 - 1,
        r2 = (dx * dx + dy * dy) * 0.5;
      const off = 4 * (y * w + x);
      const dim = 1 - k.vignette * 0.8 * r2;
      const noise = (jitter() + jitter() + jitter() - 1.5) * 2;
      let sx = x,
        sy = y;
      if (spatial) {
        sx =
          x +
          dx * r2 * k.distortion * w * 0.07 +
          dy * k.rolling * k.speed * 0.13;
        sy = clip(Math.round(y + dy * r2 * k.distortion * h * 0.07), 0, h - 1);
      }
      for (let channel = 0; channel < 3; channel++) {
        const index = spatial
          ? 4 *
              (sy * w +
                clip(
                  Math.round(sx + (channel - 1) * dx * k.aberration * 3),
                  0,
                  w - 1,
                )) +
            channel
          : off + channel;
        const collected = linear[src[index]] * optical * dim;
        const variance = Math.max(0, collected) / capacity + readNoise ** 2;
        const value =
          (Math.min(1, collected) + noise * Math.sqrt(variance)) *
          gains[channel] *
          gain;
        const n = srgb[clip(Math.round(value * 8192), 0, 8192)];
        dst[off + channel] = n;
        hist[channel][n]++;
      }
      if (dst[off] === 0 && dst[off + 1] === 0 && dst[off + 2] === 0) black++;
      if (dst[off] === 255 && dst[off + 1] === 255 && dst[off + 2] === 255)
        white++;
    }
  }
  ctx.putImageData(raster, 0, 0);
  return {
    hist,
    black: (100 * black) / (w * h),
    white: (100 * white) / (w * h),
  };
}

export function render(canvas, settings = {}, selection = scenes[0], time = 0) {
  const id = typeof selection === "string" ? selection : selection?.id;
  const scene = scenes.find((s) => s.id === id) || scenes[0];
  const k = {
    aperture: 5.6,
    time: 1 / 125,
    iso: 100,
    nd: 0,
    focal: 35,
    width: 36,
    distance: 5,
    focus: 5,
    wb: 5500,
    light: scene.light,
    tint: 0,
    ev: scene.ev,
    speed: scene.speed,
    position: 0.5,
    stabilization: false,
    cpl: 0,
    flash: 0,
    distortion: 0,
    aberration: 0,
    vignette: 0,
    rolling: 0,
    seed: 42,
    ...settings,
  };
  const { width: w, height: h } = canvas;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  const art = getArt(scene);
  const sensor = Math.max(1, k.width),
    f = Math.max(1, k.focal),
    aperture = Math.max(1, k.aperture);
  const zoom = ((f / 35) * 36) / sensor;
  const distance = Math.max(0.11, k.distance);
  const focus = Math.max(f / 1000 + 0.001, k.focus);
  const wiggle =
    (k.stabilization ? 0.22 : 1) * Math.min(5, k.time * f * 0.06) * (w / W);
  const diffraction = (2.44 * 0.00055 * aperture * w) / sensor;
  function blur(z) {
    const confusion =
      (f * f * Math.abs(z - focus)) / (aperture * z * (focus * 1000 - f));
    return Math.min(
      18,
      Math.hypot(
        ((confusion * w) / sensor) * 0.43,
        Math.max(0, diffraction - 1) * 0.32,
        wiggle,
      ),
    );
  }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  // Extend the backdrop to the full frame at wide angles. Subject framing uses
  // linear perspective. Background and foreground are educational depth planes.
  function plane(image, z, magnification) {
    c.save();
    c.filter = "blur(" + blur(z).toFixed(2) + "px)";
    const factor = Math.max(0.77, magnification);
    const worldWidth = w * factor,
      worldHeight = h * factor;
    c.drawImage(
      image,
      (w - worldWidth) / 2 - (PAD / W) * worldWidth,
      (h - worldHeight) / 2 - (PAD / H) * worldHeight,
      (image.width / W) * worldWidth,
      (image.height / H) * worldHeight,
    );
    c.restore();
  }
  plane(art.back, distance + 75, (zoom * 80) / (distance + 75));
  // In the lake scenes the polarizer attenuates the broad specular reflection.
  if (
    k.cpl > 0 &&
    ["lake", "dusk", "cloud", "river"].includes(scene.background)
  ) {
    const y =
      h * (0.5 + (0.643 - 0.5) * Math.max(0.77, (zoom * 80) / (distance + 75)));
    area(c, "rgba(15,52,48," + clip(k.cpl * 0.56, 0, 0.75) + ")", 0, y, w, h);
  }
  const scale = (zoom * 5) / distance;
  const baseY =
    scene.subject === "cabin" ? 0.671 : scene.subject === "boat" ? 0.72 : 0.81;
  const motion = k.speed * time * 0.035;
  const offset = time && k.speed ? Math.sin(motion) * 0.3 : 0;
  const x = w * (0.5 + (k.position - 0.5 + offset) * scale),
    y = h * (0.5 + (baseY - 0.5) * scale);
  const size = (w / W) * scale;
  const trail = clip(
    ((k.speed * k.time * f) / (distance * sensor)) * w,
    -w * 0.55,
    w * 0.55,
  );
  const samples = Math.min(16, Math.max(1, Math.ceil(Math.abs(trail) / 3)));
  c.save();
  c.filter =
    "blur(" +
    blur(distance).toFixed(2) +
    "px) brightness(" +
    (1 + clip(k.flash, 0, 1) * 1.3) +
    ")";
  for (let j = 0; j < samples; j++) {
    c.globalAlpha = samples === 1 ? 1 : 1 / (samples - j);
    c.drawImage(
      art.subject,
      x - size * 220 - (trail * (samples - 1 - j)) / samples,
      y - size * 248,
      size * art.subject.width,
      size * art.subject.height,
    );
  }
  c.restore();
  plane(
    art.front,
    Math.max(0.15, distance * 0.45),
    (zoom * 4) / (distance * 0.7 + 0.5),
  );
  c.restore();
  return pixels(c, w, h, k, scene);
}
