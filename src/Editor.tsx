import { useEffect, useRef, useState } from "react";
import { fields, editDefaults, processImage, readExif } from "./image.mjs";
import { render, scenes } from "./render.mjs";
import { defaults } from "./domain";
import { Range, Panel, Hist, saveFile } from "./ui";
export default function Editor() {
  const canvas = useRef<HTMLCanvasElement>(null),
    original = useRef<HTMLCanvasElement>(null),
    token = useRef(0);
  const [src, S] = useState<ImageData>(),
    [history, H] = useState([editDefaults]),
    [pos, P] = useState(0),
    [split, B] = useState(0),
    [hist, J] = useState<number[][]>([]),
    [meta, M] = useState<string[][]>([]),
    [msg, T] = useState(""),
    [clip, C] = useState(false);
  const settings = history[pos];
  function change(v: typeof settings) {
    H([...history.slice(0, pos + 1), v]);
    P(pos + 1);
  }
  useEffect(() => {
    const c = document.createElement("canvas");
    c.width = 800;
    c.height = 450;
    render(c, { ...defaults, ev: 13 }, scenes[0]);
    S(c.getContext("2d")!.getImageData(0, 0, 800, 450));
    return () => {
      token.current++;
    };
  }, []);
  useEffect(() => {
    if (!src) return;
    const id = requestAnimationFrame(() => {
      const c = canvas.current!,
        o = original.current!;
      c.width = o.width = src.width;
      c.height = o.height = src.height;
      o.getContext("2d")!.putImageData(src, 0, 0);
      const r = processImage(src, settings);
      if (clip) {
        const p = r.image.data;
        for (let i = 0; i < p.length; i += 4)
          if (Math.max(p[i], p[i + 1], p[i + 2]) === 255) {
            p[i] = 255;
            p[i + 1] = 0;
            p[i + 2] = 100;
          }
      }
      c.getContext("2d")!.putImageData(r.image, 0, 0);
      J(r.hist);
    });
    return () => cancelAnimationFrame(id);
  }, [src, settings, clip]);
  return (
    <>
      <small>DIGITAL DARKROOM</small>
      <h1>사진 보정실</h1>
      <p>
        샘플 또는 내 사진을 브라우저에서 편집합니다. 작업 이미지의 긴 변은 최대
        1600 px입니다.
      </p>
      <label className="button">
        사진 열기
        <input
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const seq = ++token.current;
            try {
              const im = await createImageBitmap(f);
              const c = document.createElement("canvas"),
                scale = Math.min(1, 1600 / Math.max(im.width, im.height));
              c.width = Math.max(1, Math.round(im.width * scale));
              c.height = Math.max(1, Math.round(im.height * scale));
              const ctx = c.getContext("2d")!;
              ctx.drawImage(im, 0, 0, c.width, c.height);
              im.close();
              const tags = await readExif(f);
              if (seq !== token.current) return;
              S(ctx.getImageData(0, 0, c.width, c.height));
              M(tags);
              H([editDefaults]);
              P(0);
              T(f.name);
            } catch {
              if (seq === token.current)
                T("브라우저가 해독할 수 있는 JPEG 또는 PNG를 선택하세요.");
            }
          }}
        />
      </label>
      <p role="status">{msg}</p>
      <div className="workspace">
        <div>
          <div className="editorCanvas">
            <canvas ref={canvas} />
            <canvas
              className="original"
              style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}
              ref={original}
            />
          </div>
          <Range
            label="원본 비교"
            min={0}
            max={100}
            value={split}
            onChange={B}
          />
          <Hist bins={hist} />
          <label>
            <input
              type="checkbox"
              checked={clip}
              onChange={(e) => C(e.target.checked)}
            />{" "}
            채널 클리핑 표시
          </label>
          <div className="row">
            <button disabled={!pos} onClick={() => P(pos - 1)}>
              실행 취소
            </button>
            <button
              disabled={pos >= history.length - 1}
              onClick={() => P(pos + 1)}
            >
              다시 실행
            </button>
            <button
              onClick={() =>
                change({ ...editDefaults, contrast: 12, temperature: 14 })
              }
            >
              따뜻한 톤
            </button>
            <button onClick={() => change(editDefaults)}>초기화</button>
            <button
              onClick={() => {
                if (!src) return;
                const c = document.createElement("canvas");
                c.width = src.width;
                c.height = src.height;
                c.getContext("2d")!.putImageData(
                  processImage(src, settings).image,
                  0,
                  0,
                );
                saveFile(c.toDataURL(), "edited.png");
              }}
            >
              PNG 내보내기
            </button>
          </div>
          <h3>EXIF</h3>
          {meta.length ? (
            meta.map(([k, v]) => (
              <p key={k}>
                {k} · {v}
              </p>
            ))
          ) : (
            <p>표시할 촬영 메타데이터가 없습니다.</p>
          )}
        </div>
        <div>
          {[...new Set(fields.map((f) => f.group))].map((g) => (
            <Panel key={String(g)} title={String(g)} open={g === "빛"}>
              {fields
                .filter((f) => f.group === g)
                .map((f) => (
                  <Range
                    key={String(f.key)}
                    label={String(f.label)}
                    min={+f.min}
                    max={+f.max}
                    step={+f.step}
                    unit={String(f.unit)}
                    value={Number(settings[f.key])}
                    onChange={(v) => change({ ...settings, [f.key]: v })}
                  />
                ))}
            </Panel>
          ))}
        </div>
      </div>
    </>
  );
}
