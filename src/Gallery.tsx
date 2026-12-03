import { useEffect, useMemo, useRef, useState } from "react";
import {
  analysis,
  apertures,
  crop,
  defaults,
  fmt,
  isos,
  normalize,
  sensors,
  shutter,
  times,
  type Camera,
} from "./domain";
import { render, scenes } from "./render.mjs";
import { allShots, type Shot } from "./shots";
import { Hist, Range, Select, saveFile } from "./ui";
const base = normalize({
  ...defaults,
  ev: 13,
  scene: "bicycle",
  speed: 5,
  lens: 0,
  aperture: 5.6,
  time: 1 / 250,
  light: 5500,
  wb: 5500,
});
type Result = {
  title: string;
  png: string;
  c: Camera;
  hist: number[][];
  reference?: string;
};
function sample(c: Camera, title: string): Result {
  const cv = document.createElement("canvas");
  cv.width = 480;
  cv.height = 320;
  const scene = scenes.find((s) => s.id === c.scene) ?? scenes[0];
  const result = render(cv, c, scene, 0);
  return {
    title,
    png: cv.toDataURL(),
    c,
    hist: result.hist.map((b) => Array.from(b)),
  };
}
export default function Gallery({ compare }: { compare: boolean }) {
  const [shots, S] = useState<Shot[]>([]),
    [error, E] = useState(""),
    [selected, Q] = useState<string[]>([]),
    [source, P] = useState("실험 설정"),
    [count, N] = useState(2),
    [variable, V] = useState("aperture"),
    [equal, A] = useState(false),
    [fov, F] = useState(false),
    [framing, B] = useState(false),
    [mode, M] = useState("나란히"),
    [split, L] = useState(50),
    [zoom, Z] = useState(1),
    [reference, R] = useState(false),
    [values, U] = useState<number[]>([2.8, 8, 11, 16]);
  const initial = useRef(false);
  useEffect(() => {
    allShots()
      .then((data) => {
        S(data);
        Q(data.slice(0, 2).map((s) => s.id));
      })
      .catch(() =>
        E("갤러리를 열 수 없습니다. 브라우저 저장소 권한을 확인하세요."),
      );
  }, []);
  const variations: Record<string, [string, number[]]> = {
    aperture: ["조리개", apertures],
    time: ["셔터 시간", times],
    iso: ["ISO", isos],
    width: ["센서 폭 (mm)", sensors.map((x) => x[0])],
    focal: ["초점거리 (mm)", [24, 35, 50, 70, 85, 135]],
    fps: ["영상 프레임레이트", [24, 30, 60, 120]],
  };
  const built = useMemo(() => {
    if (!compare || source !== "실험 설정") return [];
    return values.slice(0, count).map((v, i) => {
      const c = { ...base, [variable]: v };
      if (variable === "fps") c.time = 0.5 / v;
      if (fov && variable === "width") c.focal = (base.focal * v) / base.width;
      if (framing)
        c.distance =
          (((base.distance * c.focal) / base.focal) * base.width) / c.width;
      c.focus = c.distance;
      if (equal) {
        const target = (base.time * base.iso) / base.aperture ** 2;
        if (variable === "time" || variable === "fps")
          c.iso = (target * c.aperture ** 2) / c.time;
        else c.time = (target * c.aperture ** 2) / c.iso;
      }
      return sample(c, String.fromCharCode(65 + i));
    });
  }, [compare, source, count, variable, values, fov, framing, equal]);
  const results: Result[] =
    source === "실험 설정" && compare
      ? built
      : shots.filter((s) => selected.includes(s.id));
  const label = (v: number) =>
    variable === "aperture"
      ? "F" + v
      : variable === "time"
        ? shutter(v)
        : String(v);
  const alt = (r: Result) => (
    <div className="card" key={r.title + r.png.slice(-40)}>
      <h3>{r.title}</h3>
      <div className="cropped">
        <img
          src={reference && r.reference ? r.reference : r.png}
          alt={r.title + " 촬영 결과"}
          style={{ transform: "scale(" + zoom + ")" }}
        />
      </div>
      <Hist bins={r.hist} />
      <p>
        F{fmt(r.c.aperture)} · {shutter(r.c.time)} · ISO {fmt(r.c.iso)}
      </p>
      <button onClick={() => saveFile(r.png, r.title + ".png")}>
        PNG 저장
      </button>
    </div>
  );
  return (
    <>
      <small>{compare ? "COMPARISON LAB" : "PHOTO LIBRARY"}</small>
      <h1>{compare ? "비교 실험실" : "촬영 갤러리"}</h1>
      <p>
        {compare
          ? "변수를 선택해 같은 장면에서 촬영 결과가 어떻게 달라지는지 확인하세요."
          : "이 브라우저에 저장한 가상 카메라 촬영 결과입니다."}
      </p>
      {error && <p role="alert">{error}</p>}
      {compare && (
        <div className="card">
          <div className="fields">
            <Select
              label="비교 대상"
              value={source}
              options={["실험 설정", "저장한 사진"]}
              onChange={P}
            />
            <Select
              label="보기 방식"
              value={mode}
              options={["나란히", "분할 슬라이더"]}
              onChange={M}
            />
            {source === "실험 설정" && (
              <>
                <Select
                  label="변경 변수"
                  value={variable}
                  options={Object.entries(variations).map(([k, [t]]) => [k, t])}
                  onChange={(v) => {
                    V(v);
                    const choices = variations[v][1];
                    U([
                      choices[0],
                      choices[Math.floor(choices.length / 2)],
                      choices.at(-2)!,
                      choices.at(-1)!,
                    ]);
                  }}
                />
                <Select
                  label="결과 수"
                  value={count}
                  options={["2", "3", "4"]}
                  onChange={(v) => N(+v)}
                />
              </>
            )}
          </div>
          {source === "실험 설정" && (
            <>
              <div className="fields">
                {values.slice(0, count).map((v, i) => (
                  <Select
                    key={i}
                    label={"설정 " + String.fromCharCode(65 + i)}
                    value={v}
                    options={variations[variable][1].map((n) => [n, label(n)])}
                    onChange={(s) =>
                      U(values.map((x, j) => (i === j ? +s : x)))
                    }
                  />
                ))}
              </div>
              <div className="row">
                <label>
                  <input
                    type="checkbox"
                    checked={equal}
                    onChange={(e) => A(e.target.checked)}
                  />{" "}
                  동일 출력 밝기
                </label>
                {variable === "width" && (
                  <label>
                    <input
                      type="checkbox"
                      checked={fov}
                      onChange={(e) => F(e.target.checked)}
                    />{" "}
                    동일 수평 화각
                  </label>
                )}
                {["width", "focal"].includes(variable) && (
                  <label>
                    <input
                      type="checkbox"
                      checked={framing}
                      onChange={(e) => B(e.target.checked)}
                    />{" "}
                    동일 피사체 크기
                  </label>
                )}
              </div>
              <p>
                독립 변수는 {variations[variable][0]}입니다.{" "}
                {equal
                  ? "자동으로 셔터 시간 또는 ISO를 조정해 출력 밝기를 유지합니다."
                  : "다른 노출 설정은 고정합니다."}{" "}
                {framing
                  ? "피사체 크기를 맞추기 위해 촬영 위치가 달라집니다."
                  : "촬영 위치를 고정합니다."}
              </p>
            </>
          )}
          <Range
            label="동기화 확대"
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            unit="×"
            onChange={Z}
          />
        </div>
      )}
      {(!compare || source === "저장한 사진") && (
        <section className="card">
          <h2>{compare ? "사진 선택 (최대 4장)" : "촬영 목록"}</h2>
          {shots.length === 0 ? (
            <p>
              아직 촬영한 사진이 없습니다.{" "}
              <a href="#/camera">가상 카메라에서 촬영하기</a>
            </p>
          ) : (
            <>
              <div className="thumbs">
                {shots.map((s) => (
                  <label key={s.id}>
                    <img src={s.png} alt={s.title} />
                    <input
                      type="checkbox"
                      checked={selected.includes(s.id)}
                      disabled={
                        !selected.includes(s.id) && selected.length === 4
                      }
                      onChange={() =>
                        Q(
                          selected.includes(s.id)
                            ? selected.filter((x) => x !== s.id)
                            : [...selected, s.id],
                        )
                      }
                    />
                    {s.title}{" "}
                    <small>{new Date(s.date).toLocaleTimeString()}</small>
                  </label>
                ))}
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={reference}
                  onChange={(e) => R(e.target.checked)}
                />{" "}
                기준 장면 보기
              </label>
            </>
          )}
        </section>
      )}
      {mode === "분할 슬라이더" && results.length >= 2 && (
        <div className="card">
          <h2>
            {results[0].title} / {results[1].title}
          </h2>
          <div className="split">
            <img
              src={results[1].png}
              alt="오른쪽 비교 결과"
              style={{ transform: "scale(" + zoom + ")" }}
            />
            <div style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}>
              <img
                src={results[0].png}
                alt="왼쪽 비교 결과"
                style={{ transform: "scale(" + zoom + ")" }}
              />
            </div>
          </div>
          <Range
            label="분할 위치"
            min={0}
            max={100}
            value={split}
            unit="%"
            onChange={L}
          />
        </div>
      )}
      <div className="pairs">{results.map(alt)}</div>
      {results.length > 0 && (
        <div className="card scroll">
          <h2>결과 분석</h2>
          <table>
            <thead>
              <tr>
                <th>조건</th>
                {results.map((r, i) => (
                  <th key={i}>{r.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                "조리개",
                "셔터",
                "ISO",
                "초점거리",
                "피사체 거리",
                "대각 크롭팩터",
                "예상 이동 궤적",
                "근거리 심도 한계",
                "예측 출력 밝기",
              ].map((t, i) => (
                <tr key={t}>
                  <th>{t}</th>
                  {results.map((r, j) => {
                    const c = r.c,
                      a = analysis(c),
                      s = sensors.find((s) => s[0] === c.width) ?? sensors[0];
                    return (
                      <td key={j}>
                        {
                          [
                            "F" + c.aperture,
                            shutter(c.time),
                            fmt(c.iso),
                            fmt(c.focal) + " mm",
                            fmt(c.distance) + " m",
                            fmt(crop(s[0], s[1])),
                            fmt(a.blur) + " px",
                            fmt(a.depth.near) + " m",
                            fmt(a.stops) + " EV",
                          ][i]
                        }
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            궤적은 피사체 속도와 셔터 시간에 비례합니다. 심도 계산은 같은 출력
            크기를 가정합니다.
          </p>
        </div>
      )}
    </>
  );
}
