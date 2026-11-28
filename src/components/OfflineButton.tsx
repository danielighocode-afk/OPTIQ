import { useEffect, useState } from 'react';
import { CheckCircle2, CloudDownload } from 'lucide-react';
import { countSaved, downloadAll, picturesIn } from '../offline';
import type { Topic } from '../types';

// "Download for offline use": saves every picture of a course on the phone.
// The written notes are already kept on the phone automatically.
export default function OfflineButton({ topics }: { topics: Topic[] }) {
  const urls = Array.from(new Set(topics.flatMap((t) => picturesIn(t.body))));
  const key = urls.join('|');
  const [saved, setSaved] = useState(0);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [failed, setFailed] = useState(0);

  useEffect(() => {
    let dead = false;
    countSaved(urls).then((n) => {
      if (!dead) setSaved(n);
    });
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (urls.length === 0) return null;
  const all = saved >= urls.length;
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;

  const start = async () => {
    setFailed(0);
    setBusy({ done: 0, total: urls.length });
    const r = await downloadAll(urls, (done, total) => setBusy({ done, total }));
    setBusy(null);
    setFailed(r.failed);
    setSaved(await countSaved(urls));
  };

  if (all && !busy) {
    return (
      <div className='dl dl-done' role='status'>
        <CheckCircle2 size={22} />
        <div>
          <strong>Saved for offline use</strong>
          <span>
            The notes and all {urls.length} {urls.length === 1 ? 'picture' : 'pictures'} are on this phone.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className='dl'>
      <button className='btn btn-primary dl-btn' disabled={!!busy || offline} onClick={start}>
        <CloudDownload size={20} />
        {busy ? 'Saving picture ' + Math.min(busy.done + 1, busy.total) + ' of ' + busy.total + '…' : 'Download for offline use'}
      </button>
      {busy ? (
        <div className='dl-bar' aria-hidden='true'>
          <i style={{ width: Math.round((busy.done / busy.total) * 100) + '%' }} />
        </div>
      ) : (
        <p className='dl-note'>
          {offline
            ? 'Connect to the internet to download.'
            : failed > 0
              ? failed + ' ' + (failed === 1 ? 'picture' : 'pictures') + " couldn't be saved. Check your connection and try again."
              : urls.length - saved + ' of ' + urls.length + ' pictures still need saving. The written notes are already on your phone.'}
        </p>
      )}
    </div>
  );
}
