import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { uploadMedia, MAX_IMAGE_MB, MAX_VIDEO_MB } from '../../lib/upload';
import { PLATFORMS, PLATFORM_LABELS, cld } from '../../lib/format';
import { Alert, EmptyState, Field, PageSpinner, Spinner } from '../../components/ui';
import { useCreatorData, useRefreshCreator } from './useCreatorData';

export default function Portfolio() {
  const { data, isPending } = useCreatorData();
  const refresh = useRefreshCreator();
  const fileInput = useRef(null);
  const [platform, setPlatform] = useState('tiktok');
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  const remove = useMutation({
    mutationFn: (id) => api(`/creator/portfolio/${id}`, { method: 'DELETE' }),
    onSuccess: refresh,
  });

  if (isPending) return <PageSpinner />;

  function choose(e) {
    const f = e.target.files?.[0];
    setError(null);
    if (!f) return setFile(null);
    const isVideo = f.type.startsWith('video/');
    if (!isVideo && !f.type.startsWith('image/')) { e.target.value = ''; return setError('Choose a video or image file.'); }
    const max = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;
    if (f.size > max * 1024 * 1024) { e.target.value = ''; return setError(`${isVideo ? 'Videos' : 'Images'} must be under ${max} MB.`); }
    setFile(f);
  }

  async function upload(e) {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setProgress(0);
    try {
      const isVideo = file.type.startsWith('video/');
      const res = await uploadMedia(file, isVideo ? 'portfolio-video' : 'portfolio-image', setProgress);
      await api('/creator/portfolio', {
        method: 'POST',
        body: {
          platform,
          mediaType: isVideo ? 'video' : 'image',
          mediaUrl: res.url,
          publicId: res.publicId,
          ...(res.thumbnailUrl && { thumbnailUrl: res.thumbnailUrl }),
          ...(caption.trim() && { caption: caption.trim() }),
          ...(res.duration && { durationSec: Math.min(600, res.duration) }),
        },
      });
      setFile(null);
      setCaption('');
      if (fileInput.current) fileInput.current.value = '';
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress(null);
    }
  }

  const busy = progress !== null;
  const byPlatform = PLATFORMS.map((p) => [p, data.portfolio.filter((i) => i.platform === p)]).filter(([, items]) => items.length);

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Portfolio</h1>
        <p className="mt-1 text-muted">Upload your best videos for each platform. Brands watch these before they hire you.</p>
      </div>

      <form onSubmit={upload} className="card grid gap-4 p-6 sm:grid-cols-2">
        <Field label="Video or image" id="file" hint={`Videos up to ${MAX_VIDEO_MB} MB, images up to ${MAX_IMAGE_MB} MB.`}>
          <input id="file" ref={fileInput} type="file" accept="video/*,image/*" className="input py-2.5" onChange={choose} disabled={busy} />
        </Field>
        <Field label="Made for" id="platform">
          <select id="platform" className="input" value={platform} onChange={(e) => setPlatform(e.target.value)} disabled={busy}>
            {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Caption (optional)" id="caption">
            <input id="caption" maxLength={300} className="input" placeholder="e.g. Eid collection for a clothing brand" value={caption} onChange={(e) => setCaption(e.target.value)} disabled={busy} />
          </Field>
        </div>
        {error && <div className="sm:col-span-2"><Alert>{error}</Alert></div>}
        <div className="flex items-center gap-4 sm:col-span-2">
          <button type="submit" className="btn-primary" disabled={!file || busy}>{busy ? <><Spinner />Uploading {progress}%</> : 'Upload'}</button>
          {busy && <div className="h-2 flex-1 overflow-hidden rounded-full bg-brand-tint" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress"><div className="h-full bg-brand transition-all" style={{ width: `${progress}%` }} /></div>}
        </div>
      </form>

      {byPlatform.length === 0 ? (
        <EmptyState title="No samples yet">Upload at least one video to submit your profile.</EmptyState>
      ) : byPlatform.map(([p, items]) => (
        <section key={p} aria-labelledby={`pf-${p}`}>
          <h2 id={`pf-${p}`} className="mb-3 text-lg font-bold">{PLATFORM_LABELS[p]} <span className="font-normal text-muted">({items.length})</span></h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">
            {items.map((item) => (
              <div key={item._id} className="card overflow-hidden">
                {item.mediaType === 'video'
                  ? <video src={item.mediaUrl} poster={item.thumbnailUrl} controls preload="none" playsInline className="aspect-[9/16] w-full bg-black object-cover" />
                  : <img src={cld(item.mediaUrl, 'c_fill,w_320,h_569,q_auto,f_auto')} alt={item.caption || 'Sample'} className="aspect-[9/16] w-full object-cover" />}
                <div className="flex items-center justify-between gap-2 p-2.5">
                  <span className="truncate text-sm text-muted">{item.caption || 'No caption'}</span>
                  <button type="button" className="shrink-0 rounded-lg px-2 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50" disabled={remove.isPending}
                    onClick={() => window.confirm('Remove this sample from your portfolio?') && remove.mutate(item._id)}>Remove</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
