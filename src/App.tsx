import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { lessons } from "./content.mjs";
import { Aperture, HeroArt, Icon, TileArt } from "./Brand";
import { backup, restore, toggle, useData, visit } from "./store";
import { download, fullscreen } from "./ui";
import "./style.css";
const CameraPage = lazy(() => import("./CameraPage")),
  Tools = lazy(() => import("./Tools")),
  Editor = lazy(() => import("./Editor")),
  Gallery = lazy(() => import("./Gallery"));
const nav = [
  ["home", "대시보드", "home"],
  ["learn", "커리큘럼", "book"],
  ["camera", "가상 카메라", "camera"],
  ["compare", "비교 실험실", "compare"],
  ["editor", "사진 보정실", "edit"],
  ["missions", "실전 미션", "target"],
  ["gallery", "촬영 갤러리", "gallery"],
  ["tools", "촬영 계산기", "calc"],
  ["dictionary", "용어 사전", "dict"],
  ["settings", "학습 기록 · 설정", "settings"],
];
const old: Record<string, string> = {
  exposure: "exposure",
  focal: "optics",
  depth: "focus",
  wb: "color",
  hist: "exposure",
};
function route() {
  const hash = location.hash.slice(1);
  return old[hash] ? "learn/" + old[hash] : hash.replace(/^\//, "") || "camera";
}
function LessonCards({ items }: { items: typeof lessons }) {
  const d = useData((s) => s.data);
  return (
    <div className="cards">
      {items.map((l) => (
        <a key={l.id} className="course" href={"#/learn/" + l.id}>
          <TileArt index={lessons.indexOf(l)} />
          <div>
            <small>
              {l.level} ·{" "}
              {d.completed.includes(l.id) ? "학습 완료" : "이론 + 실습"}
            </small>
            <h3>{l.title}</h3>
            <p>{l.goal}</p>
          </div>
        </a>
      ))}
    </div>
  );
}
function Home() {
  const d = useData((s) => s.data),
    last = lessons.find((l) => l.id === d.last) ?? lessons[0];
  return (
    <>
      <div className="heading">
        <small>LEARNING DASHBOARD</small>
        <h1>학습 대시보드</h1>
        <p>카메라의 원리를 배우고, 직접 촬영하며 확인하세요.</p>
      </div>
      <section className="hero">
        <HeroArt />
        <div>
          <span className="live">
            <i /> VIRTUAL CAMERA
          </span>
          <h2>가상 카메라 스튜디오</h2>
          <p>뷰파인더를 보며 빛과 움직임을 조절해 보세요.</p>
          <a className="primary" href="#/camera">
            <Icon name="camera" size={17} /> 카메라 실행
          </a>
        </div>
      </section>
      <div className="sectiontitle">
        <h2>실습 도구</h2>
      </div>
      <div className="quick">
        {[nav[3], nav[4], nav[5], nav[7]].map(([id, t, i], n) => (
          <a href={"#/" + id} key={id}>
            <span className={"toolIcon tone" + n}>
              <Icon name={i} />
            </span>
            {t}
          </a>
        ))}
      </div>
      <div className="sectiontitle">
        <h2>{d.recent.length ? "학습 이어가기" : "처음 시작하는 과정"}</h2>
        <a href="#/learn">전체 커리큘럼</a>
      </div>
      <LessonCards
        items={[last, ...lessons.filter((l) => l !== last)].slice(0, 3)}
      />
      <div className="sectiontitle">
        <h2>최근 기록</h2>
      </div>
      <div className="card">
        {d.recent.length
          ? d.recent.map((id) => (
              <a className="chip" key={id} href={"#/learn/" + id}>
                {lessons.find((l) => l.id === id)?.title ?? id}
              </a>
            ))
          : "첫 과정을 열면 여기에 학습 기록이 표시됩니다."}
        {d.practice.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </>
  );
}
function Library() {
  const [filter, F] = useState("전체");
  const marks = useData((s) => s.data.marks);
  return (
    <>
      <h1>학습 커리큘럼</h1>
      <p>15개 주제를 난이도와 관심사에 따라 탐색하세요.</p>
      <div className="tabs">
        {["전체", "입문", "중급", "심화", "북마크"].map((x) => (
          <button aria-pressed={filter === x} key={x} onClick={() => F(x)}>
            {x}
          </button>
        ))}
      </div>
      <LessonCards
        items={lessons.filter(
          (l) =>
            filter === "전체" ||
            l.level === filter ||
            (filter === "북마크" && marks.includes(l.id)),
        )}
      />
      {filter === "북마크" && !marks.length && (
        <p>학습 화면에서 북마크를 추가하세요.</p>
      )}
    </>
  );
}
function Lab({ index }: { index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true,
      stop: (() => void) | undefined;
    import("./labs.mjs").then((m) => {
      if (alive && ref.current) stop = m.mountLab(ref.current, index);
    });
    return () => {
      alive = false;
      stop?.();
    };
  }, [index]);
  return (
    <section className="card lab">
      <button
        className="fr"
        onClick={() => fullscreen(ref.current?.parentElement ?? null)}
      >
        전체 화면
      </button>
      <h2>인터랙티브 실습</h2>
      <div ref={ref} />
    </section>
  );
}
function Lesson({ id }: { id: string }) {
  const l = lessons.find((x) => x.id === id);
  const [answer, A] = useState(-1);
  const d = useData((s) => s.data);
  useEffect(() => {
    if (l) visit(l.id);
    A(-1);
  }, [l]);
  if (!l) return <Missing />;
  const index = lessons.indexOf(l);
  return (
    <article>
      <small>
        {l.level} / {l.en}
      </small>
      <h1>{l.title}</h1>
      <p className="lead">{l.goal}</p>
      <div className="row">
        <button onClick={() => toggle("marks", id)}>
          {d.marks.includes(id) ? "북마크 해제" : "북마크"}
        </button>
        <button onClick={() => window.print()}>인쇄</button>
      </div>
      <section className="card">
        <h2>핵심 개념</h2>
        <p>{l.intro}</p>
        <details>
          <summary>심화 원리와 수식</summary>
          <p>{l.detail}</p>
          <p className="formula">{l.formula}</p>
        </details>
      </section>
      <p>{l.experiment}</p>
      <Lab index={index} />
      <section className="card">
        <h2>촬영에 적용하기</h2>
        <p>{l.example}</p>
        <h3>자주 하는 오해</h3>
        <p>{l.myth}</p>
        <h3>촬영 팁</h3>
        <p>{l.tip}</p>
        <details>
          <summary>주요 용어 {l.terms.length}개</summary>
          {l.terms.map(([ko, en, def]) => (
            <p key={ko}>
              <b>
                {ko} · {en}
              </b>
              <br />
              {def}
            </p>
          ))}
        </details>
      </section>
      <section className="card">
        <h2>이해도 확인</h2>
        <p>{l.question}</p>
        <div className="row">
          {l.choices.map((v, i) => (
            <button key={v} aria-pressed={i === answer} onClick={() => A(i)}>
              {v}
            </button>
          ))}
        </div>
        {answer >= 0 && (
          <p role="status">
            {answer === l.answer
              ? "정답입니다."
              : l.myth + " 다시 선택해 보세요."}
          </p>
        )}
      </section>
      <div className="row">
        <button className="primary" onClick={() => toggle("completed", id)}>
          {d.completed.includes(id) ? "완료 표시 해제" : "학습 완료 표시"}
        </button>
        <a
          className="button"
          href={"#/learn/" + lessons[(index + 1) % lessons.length].id}
        >
          다음 과정 · {lessons[(index + 1) % lessons.length].title}
        </a>
      </div>
    </article>
  );
}
function Search({
  dictionary = false,
  q = "",
}: {
  dictionary?: boolean;
  q?: string;
}) {
  const [local, Q] = useState(q);
  const needle = (dictionary ? local : q).trim().toLowerCase();
  const rows = lessons
    .flatMap((l) => l.terms.map(([ko, en, def]) => ({ ko, en, def, l })))
    .filter((r) =>
      [r.ko, r.en, r.def, r.l.title].join(" ").toLowerCase().includes(needle),
    );
  return (
    <>
      <h1>{dictionary ? "카메라 용어 사전" : "검색 결과"}</h1>
      {dictionary && (
        <input
          className="wide"
          placeholder="한글 또는 영문 용어 검색"
          aria-label="용어 검색"
          value={local}
          onChange={(e) => Q(e.target.value)}
        />
      )}{" "}
      {!dictionary && (
        <LessonCards
          items={lessons.filter((l) =>
            [l.title, l.en, l.goal, l.intro, l.detail]
              .join(" ")
              .toLowerCase()
              .includes(needle),
          )}
        />
      )}
      <p>{rows.length}개 용어</p>
      <div className="card">
        {rows.map(({ ko, en, def, l }, i) => (
          <section className="term" key={i}>
            <h3>
              {ko} <small>{en}</small>
            </h3>
            <p>{def}</p>
            <a href={"#/learn/" + l.id}>{l.title}</a>
          </section>
        ))}
      </div>
    </>
  );
}
function Settings() {
  const { data, update, reset } = useData();
  const [msg, M] = useState("");
  return (
    <>
      <h1>학습 기록 · 설정</h1>
      <div className="card">
        <h2>학습 진도</h2>
        {lessons.map((l) => (
          <p key={l.id}>
            <a href={"#/learn/" + l.id}>{l.title}</a> ·{" "}
            {data.completed.includes(l.id)
              ? "완료"
              : data.recent.includes(l.id)
                ? "학습 중"
                : "미완료"}
          </p>
        ))}
      </div>
      <div className="card">
        <h2>데이터 관리</h2>
        <p>학습 기록과 카메라 프리셋을 JSON 파일로 옮길 수 있습니다.</p>
        <div className="row">
          <button
            onClick={() => download(backup(data), "camera-practice.json")}
          >
            백업 다운로드
          </button>
          <label className="button">
            백업 복원
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const d = restore(await f.text());
                  if (confirm("현재 기록을 백업 내용으로 교체할까요?")) {
                    update(() => d);
                    M("복원했습니다.");
                  }
                } catch {
                  M("올바른 v2 백업 JSON을 선택하세요.");
                }
              }}
            />
          </label>
          <button
            onClick={() => {
              if (confirm("학습 기록과 프리셋을 초기화할까요?")) reset();
            }}
          >
            기록 초기화
          </button>
        </div>
        <p role="status">{msg}</p>
      </div>
    </>
  );
}
function Missing() {
  return (
    <>
      <h1>페이지를 찾을 수 없습니다</h1>
      <a href="#/home">대시보드 열기</a>
    </>
  );
}
function App() {
  const [hash, H] = useState(route),
    [drawer, D] = useState(false),
    [query, Q] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const { data, update, error } = useData();
  const [path, params] = hash.split("?");
  const [page, id] = path.split("/");
  const percent = Math.round(
    (100 * lessons.filter((l) => data.completed.includes(l.id)).length) /
      lessons.length,
  );
  useEffect(() => {
    const change = () => {
      H(route());
      D(false);
      window.scrollTo(0, 0);
    };
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === "Escape") D(false);
    };
    window.addEventListener("hashchange", change);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = data.theme;
  }, [data.theme]);
  useEffect(() => {
    document.title =
      (nav.find((a) => a[0] === page)?.[1] ?? "검색") + " · Camera Practice";
  }, [page]);
  return (
    <>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector<HTMLElement>("main")?.focus();
        }}
      >
        본문 바로가기
      </a>
      <header>
        <a className="brand" href="#/home">
          <Aperture /> Camera Practice
        </a>
        <button
          className="mobileMenu"
          aria-label="메뉴 열기"
          onClick={() => D(!drawer)}
        >
          <Icon name="menu" />
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            location.hash = "/search?q=" + encodeURIComponent(query);
          }}
        >
          <Icon name="search" size={18} />
          <input
            ref={search}
            aria-label="전체 학습 콘텐츠 검색"
            placeholder="학습 콘텐츠 검색"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          <kbd>Ctrl K</kbd>
        </form>
        <label className="theme">
          <Icon name="sun" />
          <select
            aria-label="화면 테마"
            value={data.theme}
            onChange={(e) => update((d) => ({ ...d, theme: e.target.value }))}
          >
            <option value="system">시스템</option>
            <option value="light">라이트</option>
            <option value="dark">다크</option>
          </select>
        </label>
      </header>
      {drawer && (
        <button
          className="scrim"
          aria-label="메뉴 닫기"
          onClick={() => D(false)}
        />
      )}
      <aside className={drawer ? "open" : ""}>
        <nav>
          {nav.map(([key, title, icon], i) => (
            <div key={key}>
              {[0, 2, 7].includes(i) && (
                <p>
                  {i === 0
                    ? "학습 공간"
                    : i === 2
                      ? "실습 스튜디오"
                      : "학습 도구"}
                </p>
              )}
              <a
                href={"#/" + key}
                aria-current={page === key ? "page" : undefined}
                onClick={() => D(false)}
              >
                <Icon name={icon} />
                {title}
              </a>
            </div>
          ))}
        </nav>
        <a className="progressbox" href="#/settings">
          <b>나의 학습 진도</b>
          <strong>{percent}%</strong>
          <progress max="100" value={percent} />
          <small>
            {lessons.filter((l) => data.completed.includes(l.id)).length} /{" "}
            {lessons.length}개 과정 완료
          </small>
        </a>
      </aside>
      <main className={page === "camera" ? "camera-main" : undefined} id="main" tabIndex={-1}>
        {error && <p role="alert">{error}</p>}
        <Suspense fallback={<p>화면을 불러오는 중입니다…</p>}>
          {page === "home" ? (
            <Home />
          ) : page === "learn" ? (
            id ? (
              <Lesson id={id} />
            ) : (
              <Library />
            )
          ) : page === "camera" ? (
            <CameraPage key={hash} params={params ?? ""} />
          ) : ["compare", "gallery"].includes(page) ? (
            <Gallery key={page} compare={page === "compare"} />
          ) : page === "tools" || page === "missions" ? (
            <Tools missions={page === "missions"} />
          ) : page === "editor" ? (
            <Editor />
          ) : page === "dictionary" || page === "search" ? (
            <Search
              dictionary={page === "dictionary"}
              q={new URLSearchParams(params).get("q") ?? ""}
            />
          ) : page === "settings" ? (
            <Settings />
          ) : (
            <Missing />
          )}
        </Suspense>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
