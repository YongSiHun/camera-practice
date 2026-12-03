import { create } from "zustand";
import { normalize, type Camera } from "./domain";
export type RecordData = {
  completed: string[];
  marks: string[];
  recent: string[];
  last: string;
  theme: string;
  presets: { name: string; camera: Camera }[];
  practice: string[];
};
const empty: RecordData = {
  completed: [],
  marks: [],
  recent: [],
  last: "basics",
  theme: "system",
  presets: [],
  practice: [],
};
const key = "camera-practice.v2";
export function restore(raw: string): RecordData {
  const d = JSON.parse(raw);
  if (!d || d.version !== 2 || !d.data || typeof d.data !== "object")
    throw Error("Camera Practice v2 백업 파일을 선택해 주세요.");
  const v = d.data;
  const strings = (a: unknown) =>
    Array.isArray(a)
      ? [...new Set(a.filter((s): s is string => typeof s === "string"))].slice(
          0,
          500,
        )
      : [];
  return {
    completed: strings(v.completed),
    marks: strings(v.marks),
    recent: strings(v.recent).slice(0, 8),
    last: typeof v.last === "string" ? v.last : "basics",
    theme: ["dark", "light", "system"].includes(v.theme) ? v.theme : "system",
    presets: (Array.isArray(v.presets) ? v.presets : [])
      .filter((p: { name?: string }) => p && typeof p.name === "string")
      .slice(0, 40)
      .map((p: { name: string; camera: Camera }) => ({
        name: p.name,
        camera: normalize(p.camera),
      })),
    practice: strings(v.practice).slice(0, 12),
  };
}
export const backup = (data: RecordData) =>
  JSON.stringify({ version: 2, data }, null, 2);
function load() {
  try {
    return restore(localStorage.getItem(key) ?? "");
  } catch {
    return empty;
  }
}
export const useData = create<{
  data: RecordData;
  error: string;
  update: (fn: (d: RecordData) => RecordData) => void;
  reset: () => void;
}>((set, get) => ({
  data: load(),
  error: "",
  update: (fn) => {
    const data = fn(get().data);
    let error = "";
    try {
      localStorage.setItem(key, backup(data));
    } catch {
      error = "저장 공간을 사용할 수 없어 현재 세션에서만 기록합니다.";
    }
    set({ data, error });
  },
  reset: () => get().update(() => ({ ...empty })),
}));
export function visit(id: string) {
  useData
    .getState()
    .update((d) => ({
      ...d,
      last: id,
      recent: [id, ...d.recent.filter((x) => x !== id)].slice(0, 8),
    }));
}
export function toggle(key: "marks" | "completed", id: string) {
  useData
    .getState()
    .update((d) => ({
      ...d,
      [key]: d[key].includes(id)
        ? d[key].filter((x) => x !== id)
        : [...d[key], id],
    }));
}
