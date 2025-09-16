import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';

// Simple UID + QR payload generator
export function generateRegistrationPayload(data) {
  const uid = uuidv4();
  const payload = {
    uid,
    name: data.name,
    email: data.email,
    phone: data.phone || null,
    registeredAt: new Date().toISOString(),
  };
  return payload;
}

export async function createQrDataUrl(text, opts = { width: 400 }) {
  // returns a PNG data URL string
  try {
    const dataUrl = await QRCode.toDataURL(String(text), { width: opts.width, margin: 2 });
    return dataUrl;
  } catch (e) {
    console.warn('QR generation failed', e);
    return null;
  }
}
