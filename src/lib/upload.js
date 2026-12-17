import { api } from './api';

/**
 * Uploads a file straight from the browser to Cloudinary using a signature
 * from our API. Returns { url, publicId, thumbnailUrl, duration, resourceType }.
 */
export async function uploadMedia(file, kind, onProgress) {
  const sig = await api('/uploads/sign', { method: 'POST', body: { kind } });
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', sig.timestamp);
  form.append('signature', sig.signature);
  form.append('folder', sig.folder);

  const result = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', sig.uploadUrl);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      const data = JSON.parse(xhr.responseText || '{}');
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data.error?.message || 'Upload failed'));
    };
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection.'));
    xhr.send(form);
  });

  const isVideo = result.resource_type === 'video';
  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: result.resource_type,
    duration: result.duration,
    // Cloudinary can render a poster frame for any uploaded video.
    thumbnailUrl: isVideo ? result.secure_url.replace(/\.[a-z0-9]+$/i, '.jpg') : undefined,
  };
}

export const MAX_VIDEO_MB = 100;
export const MAX_IMAGE_MB = 10;
