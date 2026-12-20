import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './icons';
import { BusyLabel } from './ui';

const MAX_ZOOM = 4;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * The photo editor shown before a profile photo, logo or cover is uploaded, and when "Edit" is pressed on one
 * that's already set. The photo sits behind a crop frame (a circle for photos and logos, the cover's own 4:1
 * shape for covers) and can be moved by dragging, with the arrow keys, or by pinching and the zoom slider.
 * Save draws the framed part onto a canvas and hands back a compressed image, so only what's shown is uploaded.
 *
 * src: an object URL or image URL. aspect: width / height of the frame. round: circle frame.
 * output: [width, height] of the saved image at most (it's never enlarged past the photo's own pixels).
 */
export default function ImageEditor({ open, src, title, aspect = 1, round = false, output = [512, 512], guide, onCancel, onSave }) {
  const dialog = useRef(null);
  const stage = useRef(null);
  const titleId = useId();
  const hintId = useId();
  const [img, setImg] = useState(null); // { el, w, h }
  const [failed, setFailed] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 }); // the stage's size
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 }); // photo centre, relative to the frame centre, in screen px
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [touched, setTouched] = useState(false);
  const pointers = useRef(new Map());
  const pinch = useRef(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // Load the photo. crossOrigin lets a photo that's already on Cloudinary be drawn on the canvas.
  useEffect(() => {
    if (!open || !src) return undefined;
    setImg(null); setFailed(false); setZoom(1); setOff({ x: 0, y: 0 }); setError(null); setTouched(false);
    const el = new Image();
    if (!src.startsWith('blob:') && !src.startsWith('data:')) el.crossOrigin = 'anonymous';
    el.onload = () => setImg({ el, w: el.naturalWidth, h: el.naturalHeight });
    el.onerror = () => setFailed(true);
    el.src = src;
    return () => { el.onload = null; el.onerror = null; };
  }, [open, src]);

  // The stage fills the dialog's width; its height follows the frame.
  useLayoutEffect(() => {
    if (!open || !stage.current) return undefined;
    const measure = () => { const r = stage.current.getBoundingClientRect(); setBox({ w: r.width, h: r.height }); };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(stage.current);
    return () => ro?.disconnect();
  }, [open, img]);

  // The frame: as large as fits with a margin round it, in the frame's shape.
  const margin = round ? 28 : 16;
  let fw = Math.max(0, box.w - margin * 2);
  let fh = fw / aspect;
  if (fh > box.h - margin * 2) { fh = Math.max(0, box.h - margin * 2); fw = fh * aspect; }
  // The photo's base scale makes it just cover the frame; zoom goes up from there.
  const base = img ? Math.max(fw / img.w, fh / img.h) : 1;
  const scale = base * zoom;
  const dw = img ? img.w * scale : 0;
  const dh = img ? img.h * scale : 0;
  const limit = useCallback((o, z = zoom) => {
    if (!img) return o;
    const s = base * z;
    const mx = Math.max(0, (img.w * s - fw) / 2);
    const my = Math.max(0, (img.h * s - fh) / 2);
    return { x: clamp(o.x, -mx, mx), y: clamp(o.y, -my, my) };
  }, [img, base, fw, fh, zoom]);

  const setZoomKeep = (z) => {
    const nz = clamp(z, 1, MAX_ZOOM);
    setZoom(nz);
    // Zoom around the frame's centre: the point in the middle stays in the middle.
    setOff((o) => limit({ x: (o.x * nz) / zoom, y: (o.y * nz) / zoom }, nz));
    setTouched(true);
  };

  // Keep the photo covering the frame when the dialog is resized.
  useEffect(() => { setOff((o) => limit(o)); }, [limit]);

  function onPointerDown(e) {
    if (!img) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
    setTouched(true);
  }
  function onPointerMove(e) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const now = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, now);
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      setZoomKeep(pinch.current.zoom * (d / pinch.current.dist));
    } else if (pointers.current.size === 1) {
      setOff((o) => limit({ x: o.x + now.x - prev.x, y: o.y + now.y - prev.y }));
    }
  }
  function onPointerUp(e) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }
  function onWheel(e) {
    if (!img) return;
    setZoomKeep(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08));
  }
  function onKeyDown(e) {
    const step = e.shiftKey ? 40 : 10;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      setOff((o) => limit({ x: o.x + dx, y: o.y + dy }));
      setTouched(true);
    } else if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoomKeep(zoom + 0.2); }
    else if (e.key === '-') { e.preventDefault(); setZoomKeep(zoom - 0.2); }
  }

  async function save() {
    if (!img) return;
    setBusy(true);
    setError(null);
    try {
      // The frame's area, in the photo's own pixels.
      const sx = (img.w * scale - fw) / 2 - off.x;
      const sy = (img.h * scale - fh) / 2 - off.y;
      const src = { x: sx / scale, y: sy / scale, w: fw / scale, h: fh / scale };
      const w = Math.max(1, Math.round(Math.min(output[0], src.w)));
      const h = Math.max(1, Math.round(w / aspect));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img.el, src.x, src.y, src.w, src.h, 0, 0, w, h);
      const toBlob = (type, q) => new Promise((r) => canvas.toBlob(r, type, q));
      // WebP where the browser can write it; JPEG otherwise (some older Safari versions).
      let blob = await toBlob('image/webp', 0.86);
      if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg', 0.88);
      if (!blob) throw new Error('empty');
      await onSave(blob);
    } catch (err) {
      setError(err?.name === 'SecurityError'
        ? 'This photo can’t be edited here. Choose it again with Change.'
        : err?.message && err.message !== 'empty' ? err.message : 'Could not save the photo. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const small = img && (img.w < output[0] / 2 || img.h < output[1] / 2);

  return (
    <dialog ref={dialog} aria-labelledby={titleId} onClose={onCancel} onCancel={(e) => { if (busy) e.preventDefault(); }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-surface p-0 text-ink backdrop:bg-sidebar/60 sm:m-auto sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[min(40rem,calc(100vw-2rem))] sm:rounded-2xl sm:border sm:border-line sm:shadow-pop open:animate-pop">
      {open && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
            <h2 id={titleId} className="text-h3 font-bold">{title}</h2>
            <button type="button" onClick={onCancel} disabled={busy} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition hover:bg-surface-3 hover:text-ink"><Icon name="close" className="h-5 w-5" /></button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:p-5">
            <div ref={stage} tabIndex={0} role="group" aria-label="Photo position" aria-describedby={hintId}
              onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onWheel={onWheel} onKeyDown={onKeyDown}
              className={`relative isolate w-full flex-1 touch-none overflow-hidden rounded-xl bg-sidebar outline-none select-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${img ? 'cursor-grab active:cursor-grabbing' : ''} ${round ? 'min-h-[18rem] sm:h-[22rem] sm:flex-none' : 'min-h-[13rem] sm:h-[15rem] sm:flex-none'}`}>
              {img && (
                <img src={img.el.src} alt="" draggable={false} aria-hidden="true"
                  style={{ width: dw, height: dh, left: box.w / 2 - dw / 2 + off.x, top: box.h / 2 - dh / 2 + off.y }}
                  className="pointer-events-none absolute max-w-none" />
              )}
              {/* The frame: everything outside it is dimmed, so what will be saved is what stays bright. */}
              {img && fw > 0 && (
                <div aria-hidden="true" style={{ width: fw, height: fh, left: (box.w - fw) / 2, top: (box.h - fh) / 2 }}
                  className={`pointer-events-none absolute shadow-[0_0_0_9999px_rgb(36_7_41/0.62)] ring-2 ring-white/90 ${round ? 'rounded-full' : 'rounded-lg'}`}>
                  {guide && <div style={{ left: `${guide}%`, right: `${guide}%` }} className="absolute inset-y-0 border-x border-dashed border-white/70" />}
                </div>
              )}
              {!img && !failed && <div className="absolute inset-0 skeleton" role="status"><span className="sr-only">Loading the photo</span></div>}
              {failed && <p role="alert" className="absolute inset-0 m-auto flex items-center justify-center p-6 text-center text-white">This photo could not be opened. Choose another one.</p>}
              {img && (
                <p id={hintId} className={`pointer-events-none absolute inset-x-0 top-3 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-lg bg-black/55 px-3 py-1.5 text-sm font-semibold text-white transition-opacity duration-500 ${touched ? 'opacity-0' : 'opacity-100'}`}>
                  <Icon name="move" className="h-4 w-4 shrink-0" />Drag or use arrow keys to reposition image
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setZoomKeep(zoom - 0.25)} disabled={!img || zoom <= 1} aria-label="Zoom out" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface-2 disabled:opacity-40"><Icon name="minus" className="h-5 w-5" /></button>
              <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={zoom} disabled={!img} onChange={(e) => setZoomKeep(Number(e.target.value))}
                aria-label="Zoom" aria-valuetext={`${Math.round(zoom * 100)}%`} className="h-2 min-w-0 flex-1 cursor-pointer accent-brand" />
              <button type="button" onClick={() => setZoomKeep(zoom + 0.25)} disabled={!img || zoom >= MAX_ZOOM} aria-label="Zoom in" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 transition hover:bg-surface-2 disabled:opacity-40"><Icon name="plus" className="h-5 w-5" /></button>
            </div>

            {guide && <p className="text-sm text-muted">The whole frame shows on computers. Phones show the part between the dashed lines.</p>}
            {small && <p className="text-sm text-muted">This photo is small, so it may look a little soft on large screens.</p>}
            {error && <p role="alert" className="text-sm font-medium text-danger-fg">{error}</p>}
          </div>

          <div className="flex justify-end gap-3 border-t border-line px-5 py-3">
            <button type="button" className="btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
            <button type="button" className="btn-primary" onClick={save} disabled={!img || busy}><BusyLabel busy={busy} busyText="Saving…">Save</BusyLabel></button>
          </div>
        </div>
      )}
    </dialog>
  );
}
