import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { uploadMedia, MAX_IMAGE_MB, MAX_VIDEO_MB } from '../../lib/upload';
import { PLATFORMS, PLATFORM_LABELS } from '../../lib/format';
import { MediaTile } from '../../components/Media';
import { Alert, EmptyState, ErrorState, Field, PageHeader, PageSkeleton, PlatformIcon, Spinner } from '../../components/ui';
import { Icon } from '../../components/icons';
import { FlipGroup, useDropZone, useUndoableDelete } from '../../components/motion';
import { useCreatorData, useRefreshCreator } from './useCreatorData';

export default function Portfolio({ embedded = false }) {
  const { data, isPending, isError, refetch } = useCreatorData();
  const refresh = useRefreshCreator();
  const fileInput = useRef(null);
  const [platform, setPlatform] = useState('tiktok');
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  const remove = useMutation({
    mutationFn: (id) => api(`/creator/portfolio/${id}`, { method: 'DELETE' }),
    onSuccess: () => refresh(),
  });
  // Remove hides the sample at once and offers Undo; the delete is sent when the undo bar runs out.
  const undoable = useUndoableDelete((id) => remove.mutateAsync(id));
  const drop = useDropZone((files) => pick(files[0]), progress !== null);

  if (isPending) return <PageSkeleton shape="grid" />;
  if (isError && !data) return <ErrorState title="Could not load your portfolio" onRetry={refetch} />;

  // One check for a chosen or a dropped file. A dropped file is also put into the file input, so it shows there.
  function pick(f) {
    const input = fileInput.current;
    setError(null);
    if (!f) return setFile(null);
    const isVideo = f.type.startsWith('video/');
    const fail = (msg) => { if (input) input.value = ''; setFile(null); setError(msg); };
    if (!isVideo && !f.type.startsWith('image/')) return fail('Choose a video or image file.');
    const max = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;
    if (f.size > max * 1024 * 1024) return fail(`${isVideo ? 'Videos' : 'Images'} must be under ${max} MB.`);
    if (input && input.files?.[0] !== f) {
      try { const dt = new DataTransfer(); dt.items.add(f); input.files = dt.files; } catch { /* older browsers: the chosen file still uploads */ }
    }
    setFile(f);
  }
  const choose = (e) => pick(e.target.files?.[0]);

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
  const visible = data.portfolio.filter((i) => !undoable.isHidden(i._id));
  const byPlatform = PLATFORMS.map((p) => [p, visible.filter((i) => i.platform === p)]).filter(([, items]) => items.length);

  return (
    <div className="flex flex-col gap-6">
      {!embedded && <PageHeader title="Portfolio" description="Upload your best videos for each platform. Brands watch these before they hire you." />}

      <form onSubmit={upload} {...drop.props} className={`dropzone grid gap-4 p-[clamp(1.125rem,3vw,1.5rem)] sm:grid-cols-2 ${embedded ? 'rounded-2xl border border-dashed border-line-strong' : 'card'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
          <h2 className="text-h3 font-bold">Add a sample</h2>
          <p className="flex items-center gap-1.5 text-sm text-muted"><Icon name="cloudUpload" className={`h-5 w-5 transition-transform duration-300 ${drop.over ? 'motion-safe:-translate-y-1 text-brand-fg' : ''}`} />{drop.over ? 'Drop to add it' : 'Or drag a file onto this box'}</p>
        </div>
        <Field label="Video or image" id="file" hint={`Videos up to ${MAX_VIDEO_MB} MB, images up to ${MAX_IMAGE_MB} MB.`}>
          <input id="file" ref={fileInput} type="file" accept="video/*,image/*" className="input py-2 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-fg" onChange={choose} disabled={busy} />
        </Field>
        <Field label="Made for" id="platform">
          <select id="platform" className="input" value={platform} onChange={(e) => setPlatform(e.target.value)} disabled={busy}>
            {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Caption" optional id="caption">
            <input id="caption" maxLength={300} className="input" placeholder="e.g. Eid collection for a clothing brand" value={caption} onChange={(e) => setCaption(e.target.value)} disabled={busy} />
          </Field>
        </div>
        {error && <div className="sm:col-span-2"><Alert>{error}</Alert></div>}
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <button type="submit" className="btn-primary" disabled={!file || busy}>{busy ? <><Spinner className="h-4 w-4" />Uploading {progress}%</> : 'Upload'}</button>
          {busy && <div className="h-2 min-w-[8rem] flex-1 overflow-hidden rounded-full bg-brand-tint" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} /></div>}
        </div>
      </form>

      {remove.isError && <Alert>Could not remove that sample: {remove.error.message}</Alert>}

      {byPlatform.length === 0 ? (
        !embedded && <EmptyState title="No samples yet">Upload at least one video to submit your profile.</EmptyState>
      ) : byPlatform.map(([p, items]) => (
        <section key={p} aria-labelledby={`pf-${p}`}>
          <h2 id={`pf-${p}`} className="mb-3 flex items-center gap-2 text-h3 font-bold"><PlatformIcon platform={p} decorative className="h-5 w-5 text-muted" />{PLATFORM_LABELS[p]} <span className="font-sans text-base font-normal text-muted">({items.length})</span></h2>
          <FlipGroup flipKey={items.map((i) => i._id).join()} className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-4">
            {items.map((item) => (
              <div key={item._id} data-flip={item._id} className="card min-w-0 overflow-hidden">
                <MediaTile file={{ ...item, name: item.caption || `${PLATFORM_LABELS[p]} sample` }} ratio="9/16" flush thumb="c_fill,w_320,h_569,q_auto,f_auto" />
                <div className="flex items-center justify-between gap-1 py-1 pr-1 pl-3">
                  <span className="min-w-0 truncate text-sm text-muted">{item.caption || 'No caption'}</span>
                  <button type="button" className="btn-danger-ghost min-h-11 shrink-0 px-3 text-sm" onClick={() => undoable.remove(item._id, 'Sample removed.')}>Remove<span className="sr-only"> {item.caption || 'sample'}</span></button>
                </div>
              </div>
            ))}
          </FlipGroup>
        </section>
      ))}

      {undoable.toast}
    </div>
  );
}
