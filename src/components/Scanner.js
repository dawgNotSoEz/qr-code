import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../config/firebase';
import { addScan, getUnsynced, markSynced } from '../utils/offlineScans';

export default function Scanner() {
  const videoRef = useRef(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let isOnline = navigator.onLine;
    function updateOnline() { isOnline = navigator.onLine; }
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);

    async function trySync() {
      if (!navigator.onLine) return;
      const unsynced = await getUnsynced();
      if (!unsynced.length) return;
      const fn = httpsCallable(functions, 'scanUid');
      const syncedIds = [];
      for (const s of unsynced) {
        try {
          await fn({ uid: s.uid, eventId: s.eventId, scannerId: s.scannedBy });
          syncedIds.push(s.id);
        } catch (e) {
          console.warn('Sync failed for', s, e.message || e);
        }
      }
      if (syncedIds.length) await markSynced(syncedIds);
    }

    const codeReader = new BrowserMultiFormatReader();
    let stop = false;

    async function startScanner() {
      try {
        const devices = await BrowserMultiFormatReader.listVideoInputDevices();
        const deviceId = devices.length ? devices[0].deviceId : undefined;
        const previewElem = videoRef.current;
        await codeReader.decodeFromVideoDevice(deviceId, previewElem, async (result, err) => {
          if (result) {
            const text = result.getText();
            setMessage(`Scanned: ${text}`);
            // call cloud function to validate UID and mark attendance
            try {
              if (!navigator.onLine) {
                // store for later sync
                await addScan({ uid: text, eventId: null, scannedBy: 'offline-scanner' });
                setMessage('Offline - scan saved locally');
              } else {
                const fn = httpsCallable(functions, 'scanUid');
                const resp = await fn({ uid: text });
                setMessage(resp.data.message || 'Success');
              }
            } catch (e) {
              setMessage(e.message || 'Scan error');
            }
            // stop after a scan
            codeReader.reset();
          }
          if (err && !(err instanceof NotFoundException)) {
            // ignore not found
            // console.error(err)
          }
        });
      } catch (err) {
        setMessage('Camera error: ' + err.message);
      }
    }

    startScanner();

    // attempt periodic sync
    const syncInterval = setInterval(() => { trySync(); }, 10_000);

    return () => {
      stop = true;
      codeReader.reset();
      clearInterval(syncInterval);
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  return (
    <div className="container">
      <h3>Scanner (admin)</h3>
      {!navigator.onLine && <div style={{ background: '#ffcc80', padding: 8, borderRadius: 6 }}>You are offline — scans will be stored locally and synced when online.</div>}
      <video ref={videoRef} style={{ width: '100%', height: '320px', background: '#000' }} />
      <div style={{ marginTop: 8 }}>{message}</div>
    </div>
  );
}
