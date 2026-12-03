import { useId, type ReactNode } from "react";
export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  disabled = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="range">
      <label htmlFor={id}>{label}</label>
      <span>
        <input
          aria-label={label + " 직접 입력"}
          type="number"
          value={value}
          step={step}
          min={min}
          max={max}
          disabled={disabled}
          onChange={(e) => {
            if (e.target.value && e.target.validity.valid)
              onChange(+e.target.value);
          }}
        />
        {unit}
      </span>
      <input
        id={id}
        type="range"
        {...{ value, min, max, step, disabled }}
        onChange={(e) => onChange(+e.target.value)}
      />
    </div>
  );
}
export function Select({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string | number;
  options: (string | [string | number, string])[];
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="select">
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => {
          const [v, t] = Array.isArray(o) ? o : [o, o];
          return (
            <option key={v} value={v}>
              {t}
            </option>
          );
        })}
      </select>
    </label>
  );
}
export function Hist({ bins }: { bins: number[][] }) {
  const max = Math.max(1, ...bins.flat());
  return (
    <svg
      className="hist"
      role="img"
      aria-label="결과 이미지의 RGB 히스토그램. 왼쪽은 어두운 톤, 오른쪽은 밝은 톤"
      viewBox="0 0 256 60"
      preserveAspectRatio="none"
    >
      {bins.map((b, i) => (
        <path
          key={i}
          d={
            "M0 60 " +
            b
              .map((v, x) => "L" + x + " " + (59 - 57 * Math.sqrt(v / max)))
              .join(" ") +
            " L255 60Z"
          }
          fill={["#ff725b", "#62ce9b", "#67aef8"][i]}
          opacity=".62"
        />
      ))}
    </svg>
  );
}
export function saveFile(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}
export function download(text: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  saveFile(url, name);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Panel({
  title,
  children,
  open = false,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="panel" open={open}>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}
export function fullscreen(el: HTMLElement | null) {
  if (document.fullscreenElement) void document.exitFullscreen();
  else if (el?.requestFullscreen) void el.requestFullscreen().catch(() => {});
}
