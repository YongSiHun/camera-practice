import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { render, scenes } from "./render.mjs";
import {
  analysis,
  autoExposure,
  defaults,
  fmt,
  lenses,
  isos,
  apertures,
  times,
  shutter,
  opticalStops,
  normalize,
  sensors,
  sensorNames,
  meteredEV,
  type Camera,
} from "./domain";
import { missions } from "./missions";
import { Hist, Panel, Range, Select, saveFile } from "./ui";
import { useData } from "./store";
import { putShot, type Shot } from "./shots";
type Scene = (typeof scenes)[number];
const flags = [
  "구도선",
  "AF 영역",
  "수평계",
  "제브라",
  "포커스 피킹",
  "클리핑",
  "촬영 정보",
];
function sceneSettings(s: Scene) {
  return { scene: s.id, ev: s.ev, light: s.light, wb: s.light, speed: s.speed };
}
export function readCamera(params: string) {
  const p = new URLSearchParams(params),
    m = missions.find((m) => m.id === p.get("mission"));
  let input = {};
  try {
    input = JSON.parse(p.get("c") ?? "{}");
  } catch {
    /* Default for invalid share links. */
  }
  const scene = scenes.find((s) => s.id === m?.scene) ?? scenes[0];
  return normalize({
    ...defaults,
    ...sceneSettings(scene),
    ...m?.initial,
    ...input,
  });
}
function overlay(canvas: HTMLCanvasElement, enabled: string[]) {
  const ctx = canvas.getContext("2d")!;
  if (!enabled.some((k) => ["제브라", "포커스 피킹", "클리핑"].includes(k)))
    return;
  const im = ctx.getImageData(0, 0, canvas.width, canvas.height),
    p = im.data,
    source = new Uint8ClampedArray(p);
  for (let i = 0; i < p.length; i += 4) {
    const max = Math.max(source[i], source[i + 1], source[i + 2]),
      min = Math.min(source[i], source[i + 1], source[i + 2]);
    const x = (i / 4) % canvas.width,
      y = Math.floor(i / 4 / canvas.width);
    if (enabled.includes("클리핑") && (max === 255 || min === 0)) {
      p[i] = max === 255 ? 255 : 0;
      p[i + 1] = 35;
      p[i + 2] = max === 255 ? 55 : 255;
    } else if (enabled.includes("제브라") && max > 239 && (x + y) % 12 < 5) {
      p[i] = p[i + 1] = p[i + 2] = 15;
    } else if (
      enabled.includes("포커스 피킹") &&
      x > 0 &&
      Math.abs(source[i + 1] - source[i - 3]) > 24
    ) {
      p[i] = 0;
      p[i + 1] = 255;
      p[i + 2] = 100;
    }
  }
  ctx.putImageData(im, 0, 0);
}
export default function CameraPage({ params }: { params: string }) {
  const mission = missions.find(
    (m) => m.id === new URLSearchParams(params).get("mission"),
  );
  const [raw, R] = useState(() => readCamera(params)),
    [lock, L] = useState<number | null>(null),
    [afLock, AF] = useState(false),
    [paused, P] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [enabled, E] = useState([flags[0], flags[1], flags[6]]),
    [msg, M] = useState(""),
    [shot, S] = useState<Shot | null>(null),
    [name, N] = useState(""),
    [hist, J] = useState<number[][]>([]),
    [clip, C] = useState([0, 0]);
  const [sheet, show] = useState<"settings" | "review" | null>(null);
  const [point, aim] = useState([0.5, 0.5]);
  const screen = useRef<HTMLCanvasElement>(null),
    
    clock = useRef(0),
    { data, update } = useData();
  const scene = scenes.find((s) => s.id === raw.scene) ?? scenes[0];
  const c = useMemo(
    () => autoExposure(raw, lock ?? meteredEV(raw)),
    [raw, lock],
  );
  const a = analysis(c),
    lens = lenses[c.lens];
  const set = <K extends keyof Camera>(key: K, v: Camera[K]) =>
    R((prev) =>
      normalize({
        ...prev,
        [key]: v,
        ...(key === "distance" && prev.af === "AF-C" && !afLock
          ? { focus: v }
          : {}),
      }),
    );
  const ratio = c.aspect.split(":").map(Number),
    h = (w: number) => Math.round((w * ratio[1]) / ratio[0]);
  const actual = (now: number) => ({
    ...c,
    speed: c.speed * (1 - c.panning),
    position:
      c.position +
      (c.panning ? Math.sin(now * c.speed * 0.035) * 0.3 * c.panning : 0),
  });
  useEffect(() => {
    let handle = 0,
      ended = false,
      last = 0;
    const cv = screen.current!;
    const small = () =>
      Math.min(
        c.resolution,
        Math.max(340, Math.round(cv.clientWidth || 640)),
        paused ? 960 : 640,
      );
    const paint = (now: number) => {
      if (ended) return;
      if (!last || now - last >= 160) {
        if (last && !paused)
          clock.current += Math.min(0.3, (now - last) / 1000);
        last = now;
        const w = small();
        cv.width = w;
        cv.height = h(w);
        const out = render(cv, actual(clock.current), scene, clock.current);
        J(out.hist.map((b) => Array.from(b)));
        C([out.black, out.white]);
        overlay(cv, enabled);
      }
      if (!paused && c.speed) handle = requestAnimationFrame(paint);
    };
    handle = requestAnimationFrame(paint);
    return () => {
      ended = true;
      cancelAnimationFrame(handle);
    };
  }, [c, scene, enabled, paused]);
  const capture = useCallback(async () => {
    try {
      const cv = document.createElement("canvas");
      cv.width = c.resolution;
      cv.height = h(cv.width);
      const now = clock.current,
        out = render(cv, actual(now), scene, now);
      const png = cv.toDataURL();
      render(
        cv,
        {
          ...defaults,
          ...sceneSettings(scene),
          ev: scene.ev,
          aperture: 8,
          time: 64 / 2 ** scene.ev,
          iso: 100,
          position: c.position,
        },
        scene,
        now,
      );
      const rec: Shot = {
        id: crypto.randomUUID(),
        date: Date.now(),
        title: scene.title,
        c: { ...c },
        png,
        reference: cv.toDataURL(),
        ...out,
        hist: out.hist.map((b) => Array.from(b)),
      };
      S(rec);
      await putShot(rec);
      M("촬영 결과를 갤러리에 저장했습니다.");
      update((d) => ({
        ...d,
        practice: [
          scene.title + " · " + new Date().toLocaleString("ko-KR"),
          ...d.practice,
        ].slice(0, 12),
      }));
    } catch {
      M("갤러리 저장에 실패했습니다. 촬영 결과에서 PNG를 저장할 수 있습니다.");
    }
  }, [c, scene]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !e.repeat &&
        ["BODY", "MAIN"].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault();
        void capture();
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [capture]);
  const numeric = (
    key: keyof Camera,
    label: string,
    min: number,
    max: number,
    step = 1,
    unit = "",
  ) => (
    <Range
      label={label}
      value={Number(raw[key])}
      {...{ min, max, step, unit }}
      onChange={(v) => set(key, v)}
    />
  );
  return (
    <>
      <div className="camera-body">
        <div className="camera-bar"><a href="#/home">‹ 학습실</a>
          <select aria-label="장면 선택" value={scene.id} onChange={e => {
            const next = scenes.find(s => s.id === e.target.value)!;
            R({ ...raw, ...sceneSettings(next) }); L(null);
          }}>{scenes.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select>
          <button onClick={() => show("settings")}>설정</button>
        </div>
        {mission && <small>{mission.title} · {mission.goal}</small>}
        <div className="finder-wrap" style={{ "--ratio": ratio[0] / ratio[1] } as React.CSSProperties}>
            <div
              className="finder"
              onClick={(e) => {
                if (afLock) return;
                const box = e.currentTarget.getBoundingClientRect(),
                  x = (e.clientX - box.left) / box.width;
                aim([x, (e.clientY - box.top) / box.height]);
                set(
                  "focus",
                  Math.abs(x - c.position) < 0.18
                    ? c.distance
                    : x < c.position
                      ? Math.max(0.25, c.distance * 0.45)
                      : Math.min(100, c.distance + 75),
                );
              }}
            >
              <canvas
                ref={screen}
                aria-label={scene.title + " 촬영 미리보기"}
              />
              {enabled.includes(flags[0]) && <i className="gridlines" />}
              {enabled.includes(flags[1]) && (
                <i
                  className="focusbox"
                  style={{ left: point[0] * 100 + "%", top: point[1] * 100 + "%" }}
                />
              )}
              {enabled.includes(flags[2]) && (
                <span
                  className="level"
                  style={{ transform: "rotate(" + c.tilt + "deg)" }}
                >
                  {c.tilt}°
                </span>
              )}
              {enabled.includes(flags[6]) && (
                <div className="hud">
                  <span>
                    {c.mode}　{c.meter}　{c.af}　{c.wb} K
                  </span>
                  <span>
                    F{c.aperture}　{shutter(c.time)}　ISO {c.iso}　{c.focal} mm
                  </span>
                </div>
              )}
            </div>
        </div>
        <div className="camera-dock">
          <button disabled={!shot} aria-label="최근 촬영 결과" onClick={() => show("review")}>{shot ? <img src={shot.png} alt="최근 사진" /> : "최근 사진"}</button>
          <button className="release" aria-label="촬영" title="촬영 (Space)" onClick={capture} />
          <button onClick={() => P(!paused)}>{paused ? "재생" : "일시 정지"}</button>
        </div>
        <small role="status">{msg || "화면을 눌러 초점을 맞추고 셔터를 누르세요."}</small>
        {sheet && <div className="camera-sheet" role="region" aria-label={sheet === "settings" ? "카메라 설정" : "최근 사진"}>
          <button autoFocus className="sheet-close" onClick={() => show(null)}>닫기 ×</button>
          {sheet === "review" && <>
          <section className="card">
            <h2>노출 분석</h2>
            <Hist bins={hist} />
            <div className="stats">
              <span>
                노출계 <b>{fmt(a.stops)} EV</b>
              </span>
              <span>
                검정 픽셀 <b>{fmt(clip[0])}%</b>
              </span>
              <span>
                흰 픽셀 <b>{fmt(clip[1])}%</b>
              </span>
            </div>
            <p>
              기준 대비 센서 광량 {fmt(2 ** opticalStops(c))}배 · 출력 신호{" "}
              {fmt(2 ** a.stops)}배. ISO는 출력 이득을 조절합니다.
            </p>
            <p>
              심도 {fmt(a.depth.near)}–{fmt(a.depth.far)} m · 피사체{" "}
              {a.inFocus ? "심도 안" : "심도 밖"} · 이동 궤적 {fmt(a.blur)} px
            </p>
            <a href="#/learn/exposure">노출 이론 읽기</a>
          </section>
          {shot && (
            <section className="card">
              <h2>촬영 결과</h2>
              <img className="preview" src={shot.png} alt="방금 촬영한 결과" />
              <p>
                F{shot.c.aperture} · {shutter(shot.c.time)} · ISO {shot.c.iso}
              </p>
              <p>
                {Math.abs(analysis(shot.c).stops) > 1
                  ? "밝기가 기준과 크게 다릅니다. 반대 방향으로 한 스톱 조절해 비교하세요."
                  : "기준 밝기에 가깝습니다. 피사체의 움직임과 심도를 비교하세요."}
              </p>
              {mission && (
                <>
                  <h3>
                    {mission.criteria.every((r) => r.test(shot.c))
                      ? "미션 달성"
                      : "다시 시도해 보세요"}
                  </h3>
                  {mission.criteria.map((r) => (
                    <p key={r.label}>
                      {r.test(shot.c) ? "✓ 달성" : "△ 조정 필요"} · {r.label}　
                      {!r.test(shot.c) && r.tip}
                    </p>
                  ))}
                  <p>{mission.alternative}</p>
                  <a href={"#/learn/" + mission.theory}>관련 이론</a>
                </>
              )}
              <div className="row">
                <button
                  onClick={() => saveFile(shot.png, "camera-practice.png")}
                >
                  PNG 저장
                </button>
                <a className="button" href="#/gallery">
                  갤러리 열기
                </a>
              </div>
            </section>
          )}
        </>}
        {sheet === "settings" && <div className="controls">
          <Panel title="촬영 설정" open>
            <Select
              label="촬영 장면"
              value={scene.id}
              options={scenes.map((s) => [s.id, s.title])}
              onChange={(v) => {
                const s = scenes.find((x) => x.id === v)!;
                R({ ...raw, ...sceneSettings(s) });
                L(null);
              }}
            />
            <Select
              label="촬영 모드"
              value={c.mode}
              options={["M", "A", "S", "P", "AUTO", "Bulb", "영상"]}
              onChange={(v) => set("mode", v)}
            />
            <Select
              label="조리개"
              value={c.aperture}
              options={apertures
                .filter((x) => x >= lens.open)
                .map((n) => [n, "F" + n])}
              disabled={["S", "AUTO"].includes(c.mode)}
              onChange={(v) => set("aperture", +v)}
            />
            {c.mode === "Bulb" ? (
              numeric("time", "노출 시간", 1, 120, 1, "s")
            ) : (
              <Select
                label="셔터스피드"
                value={c.time}
                options={[...new Set([...times, c.time])]
                  .sort((a, b) => a - b)
                  .map((n) => [n, shutter(n)])}
                disabled={["A", "P", "AUTO", "영상"].includes(c.mode)}
                onChange={(v) => set("time", +v)}
              />
            )}
            <Select
              label="ISO"
              value={c.iso}
              options={isos.map((n) => [n, String(n)])}
              disabled={c.autoISO || c.mode === "AUTO"}
              onChange={(v) => set("iso", +v)}
            />
            <label>
              <input
                type="checkbox"
                checked={c.autoISO}
                onChange={(e) => set("autoISO", e.target.checked)}
              />{" "}
              Auto ISO
            </label>
            {(c.autoISO || c.mode === "AUTO") && (
              <>
                <Select
                  label="ISO 상한"
                  value={c.maxISO}
                  options={isos.map((n) => [n, String(n)])}
                  onChange={(v) => set("maxISO", +v)}
                />
                <Select
                  label="최소 셔터스피드 목표"
                  value={c.minTime}
                  options={times
                    .filter((t) => t <= 1)
                    .map((t) => [t, shutter(t)])}
                  onChange={(v) => set("minTime", +v)}
                />
              </>
            )}
            {numeric("comp", "자동 노출 보정", -5, 5, 0.5, "EV")}
            <Select
              label="측광 영역"
              value={c.meter}
              options={["평가", "중앙 중점", "스팟", "하이라이트 중점"]}
              onChange={(v) => set("meter", v)}
            />
            <button
              aria-pressed={lock !== null}
              onClick={() => L(lock === null ? meteredEV(raw) : null)}
            >
              AE-L · 측광 고정
            </button>
          </Panel>
          <Panel title="렌즈 · 센서 · 초점">
            <Select
              label="센서"
              value={c.width}
              options={sensors.map((s, i) => [s[0], sensorNames[i]])}
              onChange={(v) => set("width", +v)}
            />
            <Select
              label="렌즈"
              value={c.lens}
              options={lenses.map((l, i) => [i, l.name])}
              onChange={(v) => set("lens", +v)}
            />
            {lens.min !== lens.max &&
              numeric("focal", "렌즈 초점거리", lens.min, lens.max, 1, "mm")}
            {numeric("distance", "피사체 거리", 0.25, 100, 0.25, "m")}
            {numeric("focus", "초점면 거리", 0.25, 100, 0.25, "m")}
            <Select
              label="초점 모드"
              value={c.af}
              options={["MF", "AF-S", "AF-C"]}
              onChange={(v) =>
                R({
                  ...raw,
                  af: v,
                  focus: v === "MF" ? raw.focus : raw.distance,
                })
              }
            />
            <button disabled={afLock} onClick={() => set("focus", c.distance)}>
              피사체에 초점 맞추기
            </button>
            <button aria-pressed={afLock} onClick={() => AF(!afLock)}>
              AF-L · 초점 고정
            </button>
          </Panel>
          <Panel title="빛 · 움직임 · 필터">
            {numeric("ev", "장면 밝기", -6, 20, 0.5, "EV")}
            {numeric("light", "광원 색온도", 2000, 12000, 100, "K")}
            {numeric("wb", "카메라 WB", 2000, 12000, 100, "K")}
            <button onClick={() => set("wb", c.light)}>광원에 맞추기</button>
            {numeric("tint", "틴트", -1, 1, 0.05)}
            {numeric("speed", "이동 속도", -30, 30, 0.25, "m/s")}
            {numeric("position", "피사체 위치", 0, 1, 0.01)}
            {numeric("panning", "패닝 추적 비율", 0, 1, 0.05)}
            {numeric("nd", "ND 필터", 0, 16, 1, "스톱")}
            {numeric("flash", "플래시", 0, 1, 0.05)}
            {numeric("cpl", "수면 반사 억제", 0, 1, 0.05)}
            <label>
              <input
                type="checkbox"
                checked={c.stabilization}
                onChange={(e) => set("stabilization", e.target.checked)}
              />{" "}
              손떨림 보정
            </label>
            {numeric("distortion", "렌즈 왜곡", 0, 1, 0.05)}
            {numeric("aberration", "색수차", 0, 1, 0.05)}
            {numeric("vignette", "비네팅", 0, 1, 0.05)}
            {numeric("rolling", "롤링 셔터", 0, 1, 0.05)}
          </Panel>
          <Panel title="영상 · 출력 · 오버레이">
            {numeric("fps", "영상 프레임레이트", 1, 120, 1, "fps")}
            {numeric("angle", "영상 셔터각", 1, 360, 1, "°")}
            <Select
              label="화면비"
              value={c.aspect}
              options={["3:2", "4:3", "1:1", "16:9"]}
              onChange={(v) => set("aspect", v)}
            />
            <Select
              label="출력 너비"
              value={c.resolution}
              options={[640, 960, 1440].map((n) => [n, n + " px"])}
              onChange={(v) => set("resolution", +v)}
            />
            {flags.map((f) => (
              <label key={f}>
                <input
                  type="checkbox"
                  checked={enabled.includes(f)}
                  onChange={() =>
                    E(
                      enabled.includes(f)
                        ? enabled.filter((x) => x !== f)
                        : [...enabled, f],
                    )
                  }
                />{" "}
                {f}
              </label>
            ))}
            {numeric("tilt", "수평계 기울기", -30, 30, 1, "°")}
          </Panel>
          <Panel title="설정 저장 · 공유">
            <label>
              프리셋 이름
              <input
                value={name}
                onChange={(e) => N(e.target.value)}
                maxLength={50}
              />
            </label>
            <button
              disabled={!name.trim()}
              onClick={() => {
                update((d) => ({
                  ...d,
                  presets: [
                    { name: name.trim(), camera: raw },
                    ...d.presets.filter((p) => p.name !== name.trim()),
                  ].slice(0, 40),
                }));
                M("프리셋을 저장했습니다.");
              }}
            >
              프리셋 저장
            </button>
            {data.presets.map((p) => (
              <button
                key={p.name}
                onClick={() => {
                  R(normalize(p.camera));
                  L(null);
                }}
              >
                {p.name}
              </button>
            ))}
            <button
              onClick={async () => {
                const url =
                  location.href.split("#")[0] +
                  "#/camera?c=" +
                  encodeURIComponent(JSON.stringify(raw));
                try {
                  await navigator.clipboard.writeText(url);
                  M("설정 공유 주소를 복사했습니다.");
                } catch {
                  M(url);
                }
              }}
            >
              설정 공유 URL 복사
            </button>
            <button
              onClick={() => {
                R(readCamera(params));
                S(null);
                L(null);
                AF(false);
                M("초기화했습니다.");
              }}
            >
              기본값 복원
            </button>
          </Panel>
          <p className="muted">
            광량·화각·심도는 계산값이며 장면, 흐림, 색과 노이즈는 교육용
            근사입니다.
          </p>
        </div>}
        </div>}
      </div>
    </>
  );
}

