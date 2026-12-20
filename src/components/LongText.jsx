import { useId, useLayoutEffect, useRef, useState } from 'react';

/**
 * Plain text that people typed in a textarea (briefs, delivery notes). Blank lines become
 * paragraphs and single line breaks stay, so "Timeline:\nShoot dates: …" never runs together.
 * Text is rendered as text only, never as HTML. Long text is cut to `lines` lines with a
 * "Read more" button, which only shows when the text is actually longer than that.
 */
export default function LongText({ text, lines = 8, className = '' }) {
  const ref = useRef(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);

  const paragraphs = String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/^\n+|\n+$/g, ''))
    .filter((p) => p.trim());

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return undefined;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [text, open, lines]);

  if (!paragraphs.length) return null;
  const clipped = !open && overflows;

  return (
    <div className={`max-w-[68ch] ${className}`}>
      <div ref={ref} id={id}
        className={`flex flex-col gap-3 leading-relaxed break-words ${open ? '' : 'overflow-hidden'} ${clipped ? '[mask-image:linear-gradient(to_bottom,#000_65%,transparent)]' : ''}`}
        style={open ? undefined : { maxHeight: `${lines * 1.625}em` }}>
        {paragraphs.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
      </div>
      {(overflows || open) && (
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
          className="link mt-1 inline-flex min-h-11 items-center text-sm">
          {open ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}
