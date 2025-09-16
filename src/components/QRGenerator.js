import React, { useEffect, useState } from 'react';
import { createQrDataUrl } from '../services/qrService';

export default function QRGenerator({ payload }) {
  const [dataUrl, setDataUrl] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function make() {
      if (!payload) return;
      setLoading(true);
      const url = await createQrDataUrl(payload.uid);
      if (!mounted) return;
      setDataUrl(url);
      setLoading(false);
    }
    make();
    return () => { mounted = false; };
  }, [payload]);

  if (!payload) return null;

  const qrLink = `https://example.com/qr/${payload.uid}`;

  function downloadQr() {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${payload.uid}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return (
    <div className="container">
      <h3>Your QR</h3>
      <div className="qr-preview">
        <div>
          {loading ? <div className="small">Generating QR...</div> : (dataUrl ? <img src={dataUrl} alt="QR code" /> : <div className="small">QR unavailable</div>)}
        </div>
        <div className="qr-details">
          <div><strong>UID:</strong> {payload.uid}</div>
          <div className="small" style={{ marginTop: 8 }}>QR Link: <a href={qrLink} target="_blank" rel="noreferrer">{qrLink}</a></div>
          <div className="actions">
            <button className="btn" onClick={downloadQr} disabled={!dataUrl}>Download PNG</button>
            <button className="btn ghost" onClick={() => navigator.clipboard.writeText(qrLink)}>Copy Link</button>
          </div>
        </div>
      </div>
    </div>
  );
}
