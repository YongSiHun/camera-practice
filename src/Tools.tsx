import { useState } from "react";
import { calculators } from "./calculators.mjs";
import { missions } from "./missions";
import { Range, Select } from "./ui";
import { TileArt } from "./Brand";
export default function Tools({
  missions: showMissions,
}: {
  missions: boolean;
}) {
  const [index, I] = useState(0),
    [values, V] = useState<Record<string, number>>({});
  if (showMissions)
    return (
      <>
        <small>FIELD ASSIGNMENTS</small>
        <h1>실전 미션</h1>
        <p>
          상황에 맞는 설정을 찾아 촬영하면 목표별 평가를 확인할 수 있습니다.
        </p>
        <div className="cards">
          {missions.map((m, i) => (
            <a className="course" href={"#/camera?mission=" + m.id} key={m.id}>
              <TileArt index={i} />
              <div>
                <small>{m.criteria.length}개 평가 항목</small>
                <h3>{m.title}</h3>
                <p>{m.goal}</p>
              </div>
            </a>
          ))}
        </div>
      </>
    );
  const calc = calculators[index],
    args = Object.fromEntries(
      calc.fields.map((f) => [f.key, values[f.key] ?? f.value]),
    );
  return (
    <>
      <small>CAMERA TOOLS</small>
      <h1>촬영 계산기</h1>
      <p>입력 단위와 가정을 확인하면서 촬영 조건을 계산하세요.</p>
      <div className="card">
        <Select
          label="계산기 선택"
          value={index}
          options={calculators.map((v, i) => [i, v.title])}
          onChange={(v) => {
            I(+v);
            V({});
          }}
        />
        <h2>{calc.title}</h2>
        <small>{calc.en}</small>
        <div className="fields">
          {calc.fields.map((f) => (
            <Range
              key={f.key}
              label={f.label}
              unit={f.unit}
              min={f.min}
              max={f.max}
              step={f.step}
              value={args[f.key]}
              onChange={(n) => V({ ...args, [f.key]: n })}
            />
          ))}
        </div>
        <div className="result" aria-live="polite">
          {calc.calculate(args)}
        </div>
        <h3>계산식</h3>
        <p>{calc.formula}</p>
        <p>
          {calc.fields
            .map((f) => f.label + " " + args[f.key] + " " + f.unit)
            .join(" · ")}
        </p>
        <h3>촬영 예시</h3>
        <p>{calc.example}</p>
        <p>{calc.note}</p>
        <button onClick={() => V({})}>기본값 복원</button>
      </div>
    </>
  );
}
