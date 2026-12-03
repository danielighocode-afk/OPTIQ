/** Layered waves that drift sideways like water. 'head' sits under a gradient header, 'foot' at the bottom of a page. */
export default function Waves({ variant = 'head' }: { variant?: 'head' | 'foot' }) {
  return (
    <div className={'waves ' + variant} aria-hidden='true'>
      {[0, 1, 2].map((i) => (
        <svg key={i} className={'wv wv' + i} viewBox='0 0 1600 120' preserveAspectRatio='none'>
          <path d='M0 60 C200 10 400 110 800 60 C1000 10 1200 110 1600 60 L1600 120 L0 120 Z' />
        </svg>
      ))}
    </div>
  );
}
