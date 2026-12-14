import type { AttachmentItem } from '../types/nova';

export async function readFileAsAttachment(file: File): Promise<AttachmentItem> {
  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const mime = file.type || 'application/octet-stream';

  if (mime.startsWith('image/')) {
    const base64 = await readAsBase64(file);
    return {
      id,
      name: file.name,
      mimeType: mime,
      size: file.size,
      kind: 'image',
      dataBase64: base64,
    };
  }

  if (mime.startsWith('audio/')) {
    const base64 = await readAsBase64(file);
    return {
      id,
      name: file.name,
      mimeType: mime,
      size: file.size,
      kind: 'audio',
      dataBase64: base64,
    };
  }

  const isTextLike =
    mime.startsWith('text/') ||
    /\.(txt|md|csv|json|ts|tsx|js|jsx|py|sql|html|css|xml|yaml|yml|log)$/i.test(file.name);

  if (isTextLike) {
    const textContent = await file.text();
    return {
      id,
      name: file.name,
      mimeType: mime || 'text/plain',
      size: file.size,
      kind: 'text',
      textContent,
    };
  }

  const base64 = await readAsBase64(file);
  return {
    id,
    name: file.name,
    mimeType: mime,
    size: file.size,
    kind: 'binary',
    textContent: `[Binary file attached: ${file.name}, ${file.size} bytes, MIME: ${mime}]`,
    dataBase64: base64,
  };
}

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
