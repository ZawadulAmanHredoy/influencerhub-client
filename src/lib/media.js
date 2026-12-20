/**
 * Helpers for showing uploaded files. The API stores only a URL, a name and Cloudinary's
 * resource type for most files, so the kind, size and duration are worked out here when
 * the API doesn't send them.
 */

/** Only http(s) and blob: URLs are shown or linked. Anything else (javascript:, data:, relative junk) is dropped. */
export function safeUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const u = new URL(url.trim());
    return ['http:', 'https:', 'blob:'].includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}

const EXT = {
  video: ['mp4', 'webm', 'mov', 'm4v', 'ogv', '3gp', 'mkv', 'avi'],
  image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'heic', 'heif', 'svg', 'bmp'],
  audio: ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac', 'weba'],
  pdf: ['pdf'],
  doc: ['doc', 'docx', 'odt', 'rtf', 'txt', 'md', 'pages'],
  sheet: ['xls', 'xlsx', 'ods', 'csv', 'numbers'],
  slides: ['ppt', 'pptx', 'odp', 'key'],
  archive: ['zip', 'rar', '7z', 'tar', 'gz'],
};

/** MIME types to ask the browser about when the API gives none, by extension. */
const MIME_BY_EXT = {
  mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', ogv: 'video/ogg', '3gp': 'video/3gpp', mkv: 'video/x-matroska', avi: 'video/x-msvideo',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg; codecs=opus', flac: 'audio/flac', weba: 'audio/webm',
};

/** Image formats browsers can't be counted on to draw. These get a file card instead of a broken thumbnail. */
const UNDRAWABLE_IMAGES = ['heic', 'heif'];

/** Lower-case extension from a file name, or else from the URL's path. */
export function extOf(name, url) {
  const pick = (s) => {
    const m = /\.([a-z0-9]{1,5})$/i.exec(s || '');
    return m ? m[1].toLowerCase() : '';
  };
  let path = '';
  try { path = new URL(url).pathname; } catch { /* not a URL */ }
  return pick(name) || pick(path);
}

/** Kind of file: video, image, audio, pdf, doc, sheet, slides, archive or file. MIME type wins, then the extension, then Cloudinary's type. */
export function kindOf({ mime, ext, mediaType }) {
  const m = (mime || '').toLowerCase();
  if (m.startsWith('video/')) return 'video';
  if (m.startsWith('image/')) return 'image';
  if (m.startsWith('audio/')) return 'audio';
  if (m === 'application/pdf') return 'pdf';
  for (const [kind, list] of Object.entries(EXT)) if (list.includes(ext)) return kind;
  if (mediaType === 'video' || mediaType === 'image') return mediaType;
  return 'file';
}

/** Short label for the file card's icon, such as PDF or DOCX. */
export const typeLabel = (ext, kind) => (ext ? ext.toUpperCase().slice(0, 4) : { video: 'VIDEO', image: 'IMAGE', audio: 'AUDIO' }[kind] || 'FILE');

/**
 * Whether this browser says it may play a video or audio file. canPlayType answers '' when it
 * knows it can't (most .mov and HEVC files outside Safari). 'maybe' still gets a try, and the
 * player falls back to a download card if the file fails to decode.
 */
export function mayPlay(kind, mime, ext) {
  if (typeof document === 'undefined') return true;
  const type = mime || MIME_BY_EXT[ext];
  if (!type) return true;
  const el = document.createElement(kind === 'audio' ? 'audio' : 'video');
  return el.canPlayType(type) !== '';
}

/** 1.4 MB, 820 KB. Empty when unknown. */
export function formatBytes(n) {
  if (!Number.isFinite(n) || n <= 0) return '';
  const units = ['bytes', 'KB', 'MB', 'GB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

/** 0:42, 12:05, 1:02:09. Empty when unknown. */
export function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}

/**
 * One shape for every file the API sends: order deliveries ({ url, name, mediaType }),
 * portfolio items ({ mediaUrl, thumbnailUrl, caption, mediaType }) and anything with
 * mimeType, size, duration, width and height once the API sends them.
 */
export function normalize(file) {
  const raw = file || {};
  const url = safeUrl(raw.url || raw.mediaUrl || raw.secureUrl || raw.secure_url);
  const name = raw.name || raw.originalName || raw.filename || raw.caption || '';
  const ext = extOf(raw.name || raw.originalName || raw.filename, url);
  // Only a real MIME type counts here; some API objects use `type` for other things.
  const mimeRaw = String(raw.mimeType || raw.mime || raw.contentType || raw.type || '');
  const mime = mimeRaw.includes('/') ? mimeRaw : '';
  let kind = kindOf({ mime, ext, mediaType: raw.mediaType || raw.resourceType || raw.resource_type });
  if (kind === 'image' && UNDRAWABLE_IMAGES.includes(ext)) kind = 'file';
  const size = Number(raw.size ?? raw.bytes);
  const duration = Number(raw.duration);
  const width = Number(raw.width);
  const height = Number(raw.height);
  return {
    url,
    name: name || (ext ? `File.${ext}` : 'File'),
    ext,
    mime,
    kind,
    size: Number.isFinite(size) && size > 0 ? size : null,
    duration: Number.isFinite(duration) && duration > 0 ? duration : null,
    ratio: width > 0 && height > 0 ? width / height : null,
    poster: safeUrl(raw.thumbnailUrl || raw.thumbnail || raw.posterUrl),
    key: raw._id || raw.publicId || raw.public_id || url || name,
  };
}
