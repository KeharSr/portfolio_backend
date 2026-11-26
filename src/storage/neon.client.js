import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

const encode = (part) => encodeURIComponent(part).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

function httpBase(value, name) {
  let url;
  try { url = new URL(value); } catch { throw new Error(`${name} must be an absolute HTTPS URL`); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error(`${name} must be HTTPS without credentials, query parameters or a fragment`);
  }
  return url.href.replace(/\/+$/, '');
}

export function createNeonStorage({ bucket, endpoint, region, accessKeyId, secretAccessKey, publicUrl }, client) {
  for (const [name, value] of Object.entries({
    NEON_STORAGE_BUCKET: bucket, AWS_ENDPOINT_URL_S3: endpoint, AWS_REGION: region,
    AWS_ACCESS_KEY_ID: accessKeyId, AWS_SECRET_ACCESS_KEY: secretAccessKey,
  })) {
    if (!value?.trim()) throw new Error(`Missing required Neon storage environment variable: ${name}`);
  }
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)) throw new Error('NEON_STORAGE_BUCKET must be a valid S3 bucket name');
  const endpointUrl = httpBase(endpoint, 'AWS_ENDPOINT_URL_S3');
  // publicUrl, if supplied, is the full bucket root on a CDN/custom domain.
  const base = publicUrl ? httpBase(publicUrl, 'NEON_STORAGE_PUBLIC_URL') : `${endpointUrl}/${encode(bucket)}`;
  const s3 = client || new S3Client({
    endpoint: endpointUrl,
    region,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
    // Avoid optional streaming checksum negotiation on S3-compatible services.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
  const keyParts = (key) => {
    if (typeof key !== 'string' || key.includes('\\') || /[\x00-\x1f\x7f]/.test(key)) throw new Error('Invalid storage key');
    const parts = key.split('/');
    if (parts.some((part) => !part || part === '.' || part === '..')) throw new Error('Invalid storage key');
    return parts;
  };
  return {
    async save(key, buffer, { contentType = 'application/octet-stream' } = {}) {
      keyParts(key);
      return s3.send(new PutObjectCommand({
        Bucket: bucket, Key: key, Body: buffer, ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }));
    },
    async remove(key) {
      keyParts(key);
      return s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
    publicPath(key) {
      return `${base}/${keyParts(key).map(encode).join('/')}`;
    },
  };
}
