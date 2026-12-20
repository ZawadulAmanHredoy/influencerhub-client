import { useEffect, useRef, useState } from 'react';
import { uploadMedia, MAX_IMAGE_MB } from '../lib/upload';
import { SafeImage } from './Media';
import { Spinner } from './ui';
import { Icon } from './icons';
import { useDropZone } from './motion';
import ImageEditor from './ImageEditor';

// Covers are saved in the 4:1 shape the public profile shows on computers; phones show the middle 62.5%
// (5:2), which the editor marks with dashed lines. Photos and logos are saved square and shown round.
const SHAPES = {
  round: { aspect: 1, output: [512, 512], title: 'Edit photo', box: 'aspect-square w-24 rounded-full', transform: 'c_fill,w_240,h_240,q_auto,f_auto' },
  cover: { aspect: 4, output: [1600, 400], title: 'Edit cover', guide: 18.75, box: 'aspect-[4/1] w-full rounded-2xl', transform: 'c_fill,w_1200,h_300,q_auto,f_auto' },
};

/**
 * Picks an image, opens the photo editor to frame it, uploads the framed result to Cloudinary, and calls
 * onChange with the URL. A photo that's already set can be edited again, changed or removed.
 */
export default function ImageUpload({ kind, value, onChange, label, shape = 'square', fieldError }) {
  const input = useRef(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // { src, revoke }
  const s = shape === 'round' ? SHAPES.round : SHAPES.cover;

  const drop = useDropZone((files) => openFile(files[0]), progress !== null);

  // Object URLs for picked files are released when the editor closes.
  useEffect(() => () => { if (editing?.revoke) URL.revokeObjectURL(editing.src); }, [editing]);

  function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    openFile(file);
  }

  function openFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Choose an image file.');
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return setError(`Images must be under ${MAX_IMAGE_MB} MB.`);
    setError(null);
    setEditing({ src: URL.createObjectURL(file), revoke: true });
  }

  async function upload(blob) {
    setEditing(null);
    setProgress(0);
    try {
      const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
      const file = new File([blob], `${kind}.${ext}`, { type: blob.type });
      const res = await uploadMedia(file, kind, setProgress);
      onChange(res.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress(null);
    }
  }

  const round = shape === 'round';
  const busy = progress !== null;
  return (
    <div className="min-w-0">
      <span className="label">{label}</span>
      <div className={`flex gap-4 ${round ? 'flex-wrap items-center' : 'flex-col'}`}>
        <div {...drop.props} className={`${s.box} dropzone relative flex shrink-0 items-center justify-center overflow-hidden bg-brand-soft ${value ? 'border border-line' : 'border-2 border-dashed border-line-strong/50'}`}>
          <SafeImage src={value} transform={s.transform} loading="eager" className="absolute inset-0 h-full w-full object-cover" />
          {busy
            ? <span className="relative flex items-center gap-2 rounded-full bg-surface/90 px-3 py-1 text-sm font-semibold text-brand-fg" role="status"><Spinner className="h-4 w-4" />{progress}%</span>
            : !value && <Icon name="photoPlus" className="h-7 w-7 text-brand-fg/60" />}
          {!value && !busy && <span className="sr-only">No image</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {value && <button type="button" className="btn-outline" onClick={() => setEditing({ src: value, revoke: false })} disabled={busy}><Icon name="edit" />Edit<span className="sr-only"> {label}</span></button>}
          <button type="button" className="btn-outline" onClick={() => input.current?.click()} disabled={busy}>{value ? 'Change' : 'Upload'}<span className="sr-only"> {label}</span></button>
          {value && <button type="button" className="btn-ghost" onClick={() => onChange(null)} disabled={busy}>Remove<span className="sr-only"> {label}</span></button>}
        </div>
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} aria-label={label} />
      </div>
      {(error || fieldError) && <p className="mt-1.5 text-sm font-medium text-danger-fg" role="alert">{error || fieldError}</p>}
      <ImageEditor open={!!editing} src={editing?.src} title={round && kind === 'logo' ? 'Edit logo' : s.title}
        aspect={s.aspect} round={round} output={s.output} guide={s.guide} onCancel={() => setEditing(null)} onSave={upload} />
    </div>
  );
}
