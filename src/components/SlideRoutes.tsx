import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type Dir = 'fwd' | 'back' | '';

/** Slides the new screen in and the old one out. Going deeper or to a tab on the right moves left; going back moves right. */
export default function SlideRoutes({ routeKey, rank, children }: { routeKey: string; rank: number; children: ReactNode }) {
  const shown = useRef({ key: routeKey, rank, node: children });
  const [dir, setDir] = useState<Dir>('');
  const [out, setOut] = useState<{ node: ReactNode; dir: Dir } | null>(null);

  useLayoutEffect(() => {
    const prev = shown.current;
    if (prev.key === routeKey) return;
    const d: Dir = rank >= prev.rank ? 'fwd' : 'back';
    setDir(d);
    setOut({ node: prev.node, dir: d });
    shown.current = { key: routeKey, rank, node: children };
    const t = window.setTimeout(() => setOut(null), 300);
    return () => window.clearTimeout(t);
  }, [routeKey, rank]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    shown.current.node = children;
  });

  return (
    <>
      {out && (
        <div className={'route leaving ' + out.dir} aria-hidden='true'>
          {out.node}
        </div>
      )}
      <main key={routeKey} className={'route entering ' + dir}>
        {children}
      </main>
    </>
  );
}
