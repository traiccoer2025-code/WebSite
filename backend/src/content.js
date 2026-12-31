import sanitizeHtml from 'sanitize-html';
import { fail } from './actions.js';

// Only simple formatting survives; scripts, styles and event handlers are stripped.
export const clean = html => sanitizeHtml(String(html ?? ''), {
  allowedTags: ['b', 'strong', 'i', 'em', 'u', 'a', 'p', 'div', 'br', 'ul', 'ol', 'li'],
  allowedAttributes: { a: ['href', 'target', 'rel'] },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: { a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }) }
});

export async function uploadImage(dataUrl, name) {
  const key = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!key) fail('Image upload is not set up (IMAGEKIT_PRIVATE_KEY)', 503);
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(dataUrl || '') || dataUrl.length > 4_200_000) fail('Use a JPG, PNG or WebP image under 3 MB');
  const body = new FormData();
  body.set('file', dataUrl);
  body.set('fileName', name);
  body.set('folder', '/traic');
  const res = await fetch('https://upload.imagekit.io/api/v1/files/upload', { method: 'POST', body, headers: { Authorization: 'Basic ' + Buffer.from(key + ':').toString('base64') } });
  if (!res.ok) { console.error('ImageKit:', await res.text()); fail('Image upload failed', 502); }
  return (await res.json()).url;
}
