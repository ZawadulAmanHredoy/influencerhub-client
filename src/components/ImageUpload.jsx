import { useRef, useState } from 'react';
import { uploadMedia, MAX_IMAGE_MB } from '../lib/upload';
import { cld } from '../lib/format';
import { Spinner } from './ui';

/** Picks an image, uploads it to Cloudinary, and calls onChange with the URL. */
export default function ImageUpload({ kind, value, onChange, label, shape = 'square' }) {
  const input = useRef(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Choose an image file.');
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return setError(`Images must be under ${MAX_IMAGE_MB} MB.`);
    setError(null);
    setProgress(0);
    try {
      const res = await uploadMedia(file, kind, setProgress);
      onChange(res.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress(null);
    }
  }

  const box = shape === 'round' ? 'h-24 w-24 rounded-full' : 'h-28 w-full max-w-md rounded-2xl';
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap items-center gap-4">
        <div className={`${box} flex items-center justify-center overflow-hidden border border-line bg-brand-soft`}>
          {progress !== null ? <span className="flex items-center gap-2 text-sm text-brand"><Spinner className="h-4 w-4" />{progress}%</span>
            : value ? <img src={cld(value, 'c_fill,w_600,h_300,q_auto,f_auto')} alt="" className="h-full w-full object-cover" />
              : <span className="text-sm text-muted">No image</span>}
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-outline" onClick={() => input.current?.click()} disabled={progress !== null}>{value ? 'Change' : 'Upload'}</button>
          {value && <button type="button" className="btn-ghost" onClick={() => onChange(null)}>Remove</button>}
        </div>
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} aria-label={label} />
      </div>
      {error && <p className="mt-1.5 text-sm font-medium text-red-700" role="alert">{error}</p>}
    </div>
  );
}
