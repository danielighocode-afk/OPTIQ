import { useCallback, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

const EASE = 'cubic-bezier(.22,1,.36,1)';

/** The current screen. Just before it is removed we keep a still copy of it to slide away. */
function Page({ onLeave, children }: { onLeave: (el: HTMLElement) => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    return () => {
      if (el) onLeave(el);
    };
  }, [onLeave]);
  return (
    <main ref={ref} className='page'>
      {children}
    </main>
  );
}

/**
 * Screen transitions. The old screen is a still copy (never re-drawn by React) and both layers only
 * move with GPU transforms, so the slide stays smooth. Opening something slides it in from the right
 * and going back slides it out to the right; switching tabs uses a shorter slide with a fade.
 */
export default function SlideRoutes({ routeKey, rank, children }: { routeKey: string; rank: number; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const prev = useRef({ key: routeKey, rank });
  const ghost = useRef<HTMLElement | null>(null);
  const onLeave = useCallback((el: HTMLElement) => {
    ghost.current = el.cloneNode(true) as HTMLElement;
  }, []);

  useLayoutEffect(() => {
    const p = prev.current;
    if (p.key === routeKey) return;
    prev.current = { key: routeKey, rank };
    const old = ghost.current;
    ghost.current = null;
    const h = host.current;
    h?.querySelectorAll(':scope > .ghost').forEach((n) => n.remove());
    const cur = h?.querySelector(':scope > main.page') as HTMLElement | null;
    if (!h || !cur || !old || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dir = rank >= p.rank ? 1 : -1;
    const push = Math.floor(rank / 10) === Math.floor(p.rank / 10);
    const w = h.clientWidth || window.innerWidth;
    old.className = 'ghost';
    old.setAttribute('aria-hidden', 'true');
    h.appendChild(old);

    const clear = () => {
      old.remove();
      cur.style.removeProperty('position');
      cur.style.removeProperty('z-index');
    };
    let enter: Keyframe[];
    let leave: Keyframe[];
    if (push) {
      enter = [{ transform: `translate3d(${dir > 0 ? w : -w * 0.3}px,0,0)` }, { transform: 'none' }];
      leave = [{ transform: 'none', opacity: 1 }, { transform: `translate3d(${dir > 0 ? -w * 0.3 : w}px,0,0)`, opacity: dir > 0 ? 0.7 : 1 }];
      cur.style.position = 'relative';
      cur.style.zIndex = dir > 0 ? '2' : '1';
      old.style.zIndex = dir > 0 ? '1' : '2';
    } else {
      enter = [{ opacity: 0, transform: `translate3d(${dir * 28}px,0,0)` }, { opacity: 1, transform: 'none' }];
      leave = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate3d(${-dir * 28}px,0,0)` }];
    }
    const opts = { duration: push ? 340 : 280, easing: EASE };
    cur.animate(enter, opts);
    const a = old.animate(leave, { ...opts, fill: 'forwards' });
    a.onfinish = clear;
    a.oncancel = clear;
    window.setTimeout(clear, 800);
  }, [routeKey, rank]);

  return (
    <div ref={host} className='page-host'>
      <Page key={routeKey} onLeave={onLeave}>
        {children}
      </Page>
    </div>
  );
}
