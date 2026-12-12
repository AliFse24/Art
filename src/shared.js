export function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

export function safeFilename(value = 'artwork') {
  return String(value).trim().replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'artwork';
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDataURL(dataUrl, filename) {
  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
}

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('خواندن فایل انجام نشد.'));
    reader.readAsDataURL(file);
  });
}

export function showToast(message, type = 'info') {
  let host = document.querySelector('.toast-host');
  if (!host) {
    host = document.createElement('div');
    host.className = 'toast-host';
    host.setAttribute('aria-live', 'polite');
    document.body.append(host);
  }
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.textContent = message;
  host.append(toast);
  window.setTimeout(() => toast.remove(), 3200);
}

export function formatDate(value) {
  try { return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(value)); }
  catch { return ''; }
}


export function stampCopyright(ctx, width, height) {
  const bandHeight = Math.max(28, Math.round(height * 0.045));
  ctx.save();
  ctx.fillStyle = 'rgba(32, 43, 42, 0.82)';
  ctx.fillRect(0, height - bandHeight, width, bandHeight);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fffefa';
  ctx.font = `700 ${Math.max(11, Math.round(bandHeight * 0.36))}px Tahoma, sans-serif`;
  ctx.fillText('حقوق مالکیت فکری پروژهٔ کارگاه هنر © ۱۴۰۵ ـ علی فروزنده هفشجانی', width - 14, height - bandHeight / 2, width - 28);
  ctx.restore();
}

export async function downloadWatermarkedDataURL(dataUrl, filename) {
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = dataUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    stampCopyright(ctx, canvas.width, canvas.height);
    downloadDataURL(canvas.toDataURL('image/png'), filename);
  } catch {
    downloadDataURL(dataUrl, filename);
  }
}
