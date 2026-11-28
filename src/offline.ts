// Pictures in notes, kept on the phone so they show with no internet.
// A picture is saved the first time it loads (or when the student presses "Download for offline use").
// Saved copies live in the browser's Cache Storage, which the Android app and the iPhone app both have.
import { useEffect, useState } from 'react';

const CACHE = 'optiq-pictures-v1';

const hasCache = () => typeof caches !== 'undefined';

/** Secure picture addresses used inside a note's text, in order, without repeats. */
export function picturesIn(body: string): string[] {
  const out: string[] = [];
  const re = /!\[[^\]]*\]\((https:\/\/[^\s)]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}

/** The saved copy as a temporary local address, or null when it is not saved. */
export async function readPicture(url: string): Promise<string | null> {
  if (!hasCache()) return null;
  try {
    const c = await caches.open(CACHE);
    const hit = await c.match(url);
    if (!hit) return null;
    return URL.createObjectURL(await hit.blob());
  } catch {
    return null;
  }
}

/** Downloads one picture and keeps a copy. True when a copy is saved afterwards. */
export async function savePicture(url: string): Promise<boolean> {
  if (!hasCache()) return false;
  try {
    const c = await caches.open(CACHE);
    if (await c.match(url)) return true;
    const res = await fetch(url);
    if (!res.ok) return false;
    await c.put(url, res.clone());
    return true;
  } catch {
    return false;
  }
}

export async function countSaved(urls: string[]): Promise<number> {
  if (!hasCache() || urls.length === 0) return 0;
  try {
    const c = await caches.open(CACHE);
    let n = 0;
    for (const u of urls) if (await c.match(u)) n++;
    return n;
  } catch {
    return 0;
  }
}

/** Saves every picture in the list, a few at a time. Reports how far it got. */
export async function downloadAll(urls: string[], onStep: (done: number, total: number) => void): Promise<{ saved: number; failed: number }> {
  try {
    // Ask the phone not to throw saved pictures away when it is short of space.
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) void navigator.storage.persist();
  } catch {
    /* not important */
  }
  let next = 0;
  let done = 0;
  let saved = 0;
  onStep(0, urls.length);
  const worker = async () => {
    while (next < urls.length) {
      const u = urls[next++];
      if (await savePicture(u)) saved++;
      done++;
      onStep(done, urls.length);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return { saved, failed: urls.length - saved };
}

/** Removes saved pictures that no note uses any more (after a note was replaced or deleted). */
export async function pruneUnused(keep: string[]): Promise<void> {
  if (!hasCache()) return;
  try {
    const keepSet = new Set(keep);
    const c = await caches.open(CACHE);
    for (const req of await c.keys()) if (!keepSet.has(req.url)) await c.delete(req);
  } catch {
    /* not important */
  }
}

export type PictureState = { src: string; status: 'loading' | 'ready' | 'missing' };

/** What to show for one picture: the saved copy first, otherwise download it and keep a copy. */
export function usePicture(url: string): PictureState & { onError: () => void } {
  const [state, setState] = useState<PictureState>({ src: '', status: 'loading' });
  useEffect(() => {
    let dead = false;
    let made = '';
    setState({ src: '', status: 'loading' });
    (async () => {
      let s = await readPicture(url);
      if (!s && (await savePicture(url))) s = await readPicture(url);
      if (dead) {
        if (s) URL.revokeObjectURL(s);
        return;
      }
      if (s) {
        made = s;
        setState({ src: s, status: 'ready' });
      } else if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setState({ src: '', status: 'missing' });
      } else {
        // Cache Storage is not available: show it straight from the internet.
        setState({ src: url, status: 'ready' });
      }
    })();
    return () => {
      dead = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [url]);
  return { ...state, onError: () => setState({ src: '', status: 'missing' }) };
}
