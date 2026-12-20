import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './icons';
import { cld } from '../lib/format';
import { formatBytes, formatDuration, mayPlay, normalize, safeUrl, typeLabel } from '../lib/media';

/*
  One way to show uploaded files across the app.

  - <AttachmentList files> for any list of uploads (order deliveries, briefs, the deliver form).
    Videos and images go in a grid; audio and documents go in a list of file cards under it.
  - <MediaTile file> for one video or image in a layout of its own (portfolio grids).
  - <SafeImage> and <Avatar> for pictures that are part of the page (avatars, logos, covers).

  Every URL goes through safeUrl(), so only http(s) and blob: URLs are rendered or linked.
  Every frame has a fixed aspect ratio before anything loads, so nothing shifts when it does.
*/

const VISUAL = ['video', 'image'];

function meta(...parts) {
  return parts.filter(Boolean).join(' · ');
}

/** "Open in new tab" link. Shown on cards and when a file fails to load. */
function OpenLink({ url, name, iconOnly = false }) {
  if (!url) return null;
  if (iconOnly) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink">
        <Icon name="external" /><span className="sr-only">Open {name} in a new tab</span>
      </a>
    );
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="btn-outline min-h-11 px-3 text-sm">
      <Icon name="external" />Open in new tab<span className="sr-only">: {name}</span>
    </a>
  );
}

/** Shown inside a frame when the file can't be loaded, so the space stays and there's a way to open it. */
function FrameError({ f, text }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-2 p-4 text-center" role="group" aria-label={`${f.name} could not load`}>
      <Icon name="alert" className="h-6 w-6 text-muted" />
      <p className="text-sm text-ink-2">{text}</p>
      <OpenLink url={f.url} name={f.name} />
    </div>
  );
}

/** Pulsing placeholder that fills a frame while its file loads. */
function FrameSkeleton({ label }) {
  return (
    <div className="absolute inset-0 bg-surface-3 motion-safe:animate-pulse" role="status">
      <span className="sr-only">Loading {label}</span>
    </div>
  );
}

/** Name and details under a video or image. */
function Caption({ f, details }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-2 pt-2">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink" title={f.name}>{f.name}</p>
        {details && <p className="text-xs text-muted">{details}</p>}
      </div>
      <span className="-mt-2 -mr-2"><OpenLink url={f.url} name={f.name} iconOnly /></span>
    </div>
  );
}

/**
 * The frame every video and image sits in: fixed aspect ratio, capped height, letterboxed on
 * a dark background, so portrait phone videos and landscape clips both fit uncropped.
 */
function Frame({ ratio, dark = false, flush = false, children }) {
  return (
    <div className={`relative w-full max-h-[min(70dvh,36rem)] overflow-hidden ${flush ? '' : 'rounded-xl'} ${dark ? 'bg-scrim' : 'bg-surface-2'}`} style={{ aspectRatio: ratio }}>
      {children}
    </div>
  );
}

function VideoPlayer({ f, ratio, caption = true, flush = false }) {
  const ref = useRef(null);
  const [state, setState] = useState('loading');
  const [started, setStarted] = useState(false);
  const [duration, setDuration] = useState(f.duration);

  // Some phones never load metadata until someone taps play. Don't leave the skeleton up forever.
  useEffect(() => {
    const t = setTimeout(() => setState((s) => (s === 'loading' ? 'ready' : s)), 4000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!started || !ref.current) return;
    ref.current.focus();
    ref.current.play()?.catch(() => { /* the person can press play in the controls */ });
  }, [started]);

  // #t=0.1 makes the browser show the first frame as the poster when the API has no thumbnail.
  const src = (f.poster || f.url.includes('#')) ? f.url : `${f.url}#t=0.1`;
  const time = formatDuration(duration);

  return (
    <figure className="min-w-0">
      <Frame ratio={ratio} dark flush={flush}>
        {state !== 'error' && (
          <video
            ref={ref}
            src={src}
            poster={f.poster || undefined}
            preload="metadata"
            playsInline
            controls={started}
            className="absolute inset-0 h-full w-full object-contain"
            aria-label={f.name}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              // A video track the browser can't decode (HEVC in Chrome, for example) loads with no picture.
              if (v.videoWidth === 0) return setState('error');
              setState('ready');
              if (Number.isFinite(v.duration)) setDuration(v.duration);
            }}
            onError={() => setState('error')}
          />
        )}
        {state === 'loading' && <FrameSkeleton label={f.name} />}
        {state === 'error' && <FrameError f={f} text="This video can't play in your browser." />}
        {state !== 'error' && !started && (
          <button type="button" onClick={() => setStarted(true)}
            className="group absolute inset-0 flex items-center justify-center focus-visible:outline-none">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-scrim/60 text-white ring-1 ring-white/30 backdrop-blur-sm transition group-hover:bg-scrim/75 group-focus-visible:ring-4 group-focus-visible:ring-accent">
              <Icon name="play" className="ml-0.5 h-6 w-6" />
            </span>
            <span className="sr-only">Play {f.name}{time ? `, ${time}` : ''}</span>
            {time && <span aria-hidden="true" className="absolute right-2 bottom-2 rounded-md bg-scrim/70 px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums">{time}</span>}
          </button>
        )}
      </Frame>
      {caption && <Caption f={f} details={meta('Video', time, formatBytes(f.size))} />}
    </figure>
  );
}

function ImageThumb({ f, ratio, onOpen, caption = true, flush = false, transform = 'c_limit,w_720,q_auto,f_auto' }) {
  const [state, setState] = useState('loading');
  const img = (
    <img src={cld(f.url, transform)} alt={onOpen ? '' : f.name} loading="lazy" decoding="async"
      className={`absolute inset-0 h-full w-full object-cover transition duration-300 ${state === 'ready' ? 'opacity-100' : 'opacity-0'} ${onOpen ? 'group-hover:scale-[1.02]' : ''}`}
      onLoad={() => setState('ready')} onError={() => setState('error')} />
  );
  return (
    <figure className="min-w-0">
      <Frame ratio={ratio} flush={flush}>
        {state !== 'error' && (onOpen
          ? <button type="button" onClick={onOpen} className="group absolute inset-0 block overflow-hidden focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent focus-visible:ring-inset">
              {img}<span className="sr-only">View {f.name} larger</span>
            </button>
          : img)}
        {state === 'loading' && <FrameSkeleton label={f.name} />}
        {state === 'error' && <FrameError f={f} text="This image didn't load." />}
      </Frame>
      {caption && <Caption f={f} details={meta('Image', formatBytes(f.size))} />}
    </figure>
  );
}

/** A file shown as a card: type, name, size and a way to open it. Used for documents and anything that can't play here. */
function FileCard({ f, note, onRemove }) {
  const icon = { audio: 'music', video: 'video', image: 'image' }[f.kind] || 'file';
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface p-3">
      <span className="relative inline-flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-accent-soft text-accent-fg">
        <Icon name={icon} className="h-5 w-5" />
        <span className="mt-0.5 text-[0.625rem] leading-none font-bold tracking-wide">{typeLabel(f.ext, f.kind)}</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink" title={f.name}>{f.name}</p>
        <p className="text-xs text-muted">{note || meta(typeLabel(f.ext, f.kind), formatBytes(f.size)) }</p>
      </div>
      {f.url
        ? <a href={f.url} target="_blank" rel="noopener noreferrer" className="btn-outline min-h-11 shrink-0 px-3 text-sm">
            <Icon name="download" /><span className="max-[22rem]:sr-only">Open</span><span className="sr-only"> {f.name} (opens in a new tab)</span>
          </a>
        : <span className="shrink-0 text-xs text-muted">Link not available</span>}
      {onRemove && <button type="button" className="btn-danger-ghost min-h-11 shrink-0 px-3 text-sm" onClick={onRemove}>Remove<span className="sr-only"> {f.name}</span></button>}
    </div>
  );
}

function AudioCard({ f }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <FileCard f={f} note="This audio can't play in your browser. Open it to listen." />;
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-line bg-surface p-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-fg"><Icon name="music" className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink" title={f.name}>{f.name}</p>
          <p className="text-xs text-muted">{meta('Audio', formatDuration(f.duration), formatBytes(f.size))}</p>
        </div>
        <OpenLink url={f.url} name={f.name} iconOnly />
      </div>
      <audio src={f.url} controls preload="metadata" className="h-11 w-full" aria-label={f.name} onError={() => setFailed(true)} />
    </div>
  );
}

/** Whether a normalized file can be shown as a player or picture here, or needs a file card. */
function display(f) {
  if (!f.url) return 'card';
  if (f.kind === 'video') return mayPlay('video', f.mime, f.ext) ? 'video' : 'unsupported';
  if (f.kind === 'image') return 'image';
  if (f.kind === 'audio') return mayPlay('audio', f.mime, f.ext) ? 'audio' : 'unsupported';
  return 'card';
}

/**
 * One video or image, for layouts that place each item themselves (portfolio grids).
 * Pass the raw item from the API; ratio is the frame's aspect ratio, '9/16' for vertical work.
 */
export function MediaTile({ file, ratio = '4/5', caption = false, flush = false, thumb }) {
  const f = useMemo(() => normalize(file), [file]);
  const how = display(f);
  const [open, setOpen] = useState(false);
  if (how === 'video') return <VideoPlayer f={f} ratio={ratio} caption={caption} flush={flush} />;
  if (how === 'image') return <>
    <ImageThumb f={f} ratio={ratio} caption={caption} flush={flush} transform={thumb} onOpen={() => setOpen(true)} />
    {open && <MediaViewer items={[f]} index={0} onIndex={() => {}} onClose={() => setOpen(false)} />}
  </>;
  return (
    <Frame ratio={ratio} flush={flush}>
      <div className="absolute inset-0 flex items-center p-3">
        <div className="w-full"><FileCard f={f} note={how === 'unsupported' ? "Your browser can't play this file. Open it to watch." : undefined} /></div>
      </div>
    </Frame>
  );
}

/**
 * Any list of uploaded files. Videos and images in a grid, then audio and documents as cards.
 * onRemove(index) adds a Remove button to each file, for forms.
 */
export function AttachmentList({ files, ratio = '4/5', onRemove, label = 'Files' }) {
  const items = useMemo(() => (files || []).map((raw, i) => {
    const f = normalize(raw);
    return { ...f, i, how: display(f) };
  }), [files]);
  const [viewing, setViewing] = useState(null);

  if (!items.length) return null;
  const visual = items.filter((f) => VISUAL.includes(f.how));
  const rest = items.filter((f) => !VISUAL.includes(f.how));
  const images = visual.filter((f) => f.how === 'image');

  return (
    <div className="flex flex-col gap-3" role="group" aria-label={label}>
      {visual.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-3">
          {visual.map((f) => (
            <li key={f.key} className="flex min-w-0 flex-col gap-1">
              {f.how === 'video'
                ? <VideoPlayer f={f} ratio={ratio} />
                : <ImageThumb f={f} ratio={ratio} onOpen={() => setViewing(images.indexOf(f))} />}
              {onRemove && <button type="button" className="btn-danger-ghost min-h-11 self-start px-3 text-sm" onClick={() => onRemove(f.i)}>Remove<span className="sr-only"> {f.name}</span></button>}
            </li>
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-2">
          {rest.map((f) => (
            <li key={f.key} className="min-w-0">
              {f.how === 'audio'
                ? <AudioCard f={f} />
                : <FileCard f={f} onRemove={onRemove ? () => onRemove(f.i) : undefined}
                    note={f.how === 'unsupported' ? `Your browser can't play ${f.ext ? `.${f.ext} files` : 'this file'}. Open it to ${f.kind === 'audio' ? 'listen' : 'watch'}.` : undefined} />}
            </li>
          ))}
        </ul>
      )}
      {viewing !== null && images[viewing] && <MediaViewer items={images} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

/** What a square tile shows: the picture or first video frame, or an icon when neither can be drawn. */
function TileMedia({ f }) {
  const [failed, setFailed] = useState(false);
  if (!failed && f.kind === 'image') {
    return <img src={cld(f.url, 'c_fill,w_400,h_400,q_auto,f_auto')} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={() => setFailed(true)} />;
  }
  if (!failed && f.kind === 'video') {
    return <>
      <video src={f.url.includes('#') ? f.url : `${f.url}#t=0.1`} poster={f.poster || undefined} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover" onError={() => setFailed(true)} />
      <span aria-hidden="true" className="absolute inset-0 m-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-scrim/60 text-white ring-1 ring-white/30"><Icon name="play" className="ml-0.5 h-5 w-5" /></span>
    </>;
  }
  return <span className="absolute inset-0 flex items-center justify-center text-muted"><Icon name={f.kind === 'video' ? 'video' : 'file'} className="h-8 w-8" /></span>;
}

/**
 * Square previews of uploaded files. Clicking one opens it in a popup on this page (video and PDF in an
 * iframe, images in the image viewer). Other documents can't be shown in a frame, so they open as a link.
 */
export function PreviewTiles({ files, label = 'Files' }) {
  const [viewing, setViewing] = useState(null);
  const items = (files || []).map(normalize).filter((f) => f.url);
  if (!items.length) return null;
  const tile = 'relative block aspect-square w-full overflow-hidden rounded-xl border border-line bg-surface-2 transition hover:border-line-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent';

  return (
    <>
      <ul aria-label={label} className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3">
        {items.map((f) => (
          <li key={f.key} className="min-w-0">
            {['video', 'image', 'pdf'].includes(f.kind)
              ? <button type="button" className={tile} onClick={() => setViewing(f)}><TileMedia f={f} /><span className="sr-only">View {f.name}</span></button>
              : <a className={tile} href={f.url} target="_blank" rel="noopener noreferrer"><TileMedia f={f} /><span className="sr-only">Open {f.name} (opens in a new tab)</span></a>}
            <p className="mt-1.5 truncate text-xs font-semibold text-ink-2" title={f.name}>{f.name}</p>
          </li>
        ))}
      </ul>
      {viewing && <MediaViewer items={[viewing]} index={0} onIndex={() => {}} onClose={() => setViewing(null)} iframe={viewing.kind !== 'image'} />}
    </>
  );
}

/**
 * Larger view of an image, on the native <dialog>: focus is trapped while it's open, Escape
 * closes it, focus goes back to the thumbnail, and the arrow keys move between images.
 */
function MediaViewer({ items, index, onIndex, onClose, iframe = false }) {
  const ref = useRef(null);
  const opener = useRef(typeof document !== 'undefined' ? document.activeElement : null);
  const titleId = useId();
  const [state, setState] = useState('loading');
  const f = items[index];
  const many = items.length > 1;

  // Open as a modal before the first paint, so it never flashes in the page flow.
  useLayoutEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  // Escape, the close button and a click on the backdrop all end here. Focus goes back to the thumbnail.
  function closed() {
    const back = opener.current;
    onClose();
    if (back && typeof back.focus === 'function') requestAnimationFrame(() => back.focus());
  }

  useEffect(() => { setState('loading'); }, [index]);

  const go = (step) => onIndex((index + step + items.length) % items.length);

  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={closed}
      onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
      onKeyDown={(e) => {
        if (!many) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      }}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[min(72rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop open:flex open:animate-pop">
      <div className="flex items-center gap-2 border-b border-line py-1 pr-1 pl-4">
        <h2 id={titleId} className="min-w-0 flex-1 truncate text-sm font-semibold" title={f.name}>{f.name}</h2>
        {many && <span className="shrink-0 text-sm text-muted tabular-nums">{index + 1} of {items.length}</span>}
        <OpenLink url={f.url} name={f.name} iconOnly />
        <button type="button" autoFocus onClick={() => ref.current.close()} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink">
          <Icon name="close" className="h-5 w-5" /><span className="sr-only">Close</span>
        </button>
      </div>
      <div className="relative flex min-h-[min(60dvh,20rem)] flex-1 items-center justify-center bg-scrim">
        {state === 'loading' && <div className="absolute inset-0 flex items-center justify-center" role="status"><span className="h-8 w-8 rounded-full border-2 border-white/30 border-t-white motion-safe:animate-spin" /><span className="sr-only">Loading {f.name}</span></div>}
        {iframe
          ? <iframe src={f.url} title={f.name} allow="autoplay; fullscreen" allowFullScreen onLoad={() => setState('ready')} className="relative h-[min(75dvh,40rem)] w-full border-0" />
          : state === 'error'
          ? <FrameError f={f} text="This image didn't load." />
          : <img key={f.url} src={cld(f.url, 'c_limit,w_2000,q_auto,f_auto')} alt={f.name} decoding="async"
              className={`max-h-[calc(100dvh-6rem)] w-auto max-w-full object-contain transition-opacity duration-200 ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`}
              onLoad={() => setState('ready')} onError={() => setState('error')} />}
        {many && <>
          <button type="button" onClick={() => go(-1)} className="absolute top-1/2 left-2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-scrim/60 text-white hover:bg-scrim/80">
            <Icon name="chevronLeft" className="h-5 w-5" /><span className="sr-only">Previous image</span>
          </button>
          <button type="button" onClick={() => go(1)} className="absolute top-1/2 right-2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-scrim/60 text-white hover:bg-scrim/80">
            <Icon name="chevronRight" className="h-5 w-5" /><span className="sr-only">Next image</span>
          </button>
        </>}
      </div>
    </dialog>
  );
}

/**
 * A picture that's part of the page (cover, logo, sample thumbnail). Lazy-loaded, only http(s)
 * and blob: URLs, and when it fails it shows `fallback` (nothing by default) instead of a broken icon.
 */
export function SafeImage({ src, alt = '', transform, className = '', loading = 'lazy', fallback = null, ...rest }) {
  const url = safeUrl(src);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setFailed(false); setLoaded(false); }, [url]);
  if (!url || failed) return fallback;
  // Until the picture arrives, its box shows the shimmering skeleton, so slow images don't leave holes.
  return <img src={transform ? cld(url, transform) : url} alt={alt} loading={loading} decoding="async" className={`${loaded ? '' : 'skeleton'} ${className}`} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} {...rest} />;
}

/** Round avatar or logo. Falls back to initials when there's no picture or it fails to load. */
export function Avatar({ src, name = '', transform = 'c_fill,w_160,h_160,q_auto,f_auto', className = 'h-11 w-11', loading = 'lazy' }) {
  const initials = (name || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-3 font-semibold text-ink-2 ${className}`}>
      <SafeImage src={src} transform={transform} loading={loading} className="absolute inset-0 h-full w-full object-cover"
        fallback={<span aria-hidden="true" className="text-[0.8em]">{initials || <Icon name="user" className="h-1/2 w-1/2" />}</span>} />
    </span>
  );
}
