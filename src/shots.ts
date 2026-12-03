import type { Camera } from "./domain";
export type Shot = {
  id: string;
  date: number;
  title: string;
  c: Camera;
  png: string;
  reference: string;
  hist: number[][];
  black: number;
  white: number;
};
function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("camera-practice-gallery", 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore("shots", { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function putShot(shot: Shot) {
  const handle = await db();
  try {
    await new Promise<void>((res, rej) => {
      const tx = handle.transaction("shots", "readwrite");
      tx.objectStore("shots").put(shot);
      tx.oncomplete = () => res();
      tx.onabort = () => rej(tx.error);
      tx.onerror = () => rej(tx.error);
    });
  } finally {
    handle.close();
  }
}
export async function allShots(): Promise<Shot[]> {
  const handle = await db();
  try {
    return await new Promise<Shot[]>((res, rej) => {
      const r = handle.transaction("shots").objectStore("shots").getAll();
      r.onsuccess = () =>
        res((r.result as Shot[]).sort((a, b) => b.date - a.date));
      r.onerror = () => rej(r.error);
    });
  } finally {
    handle.close();
  }
}
