import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';

/** Opens the camera and calls onCode once with the first barcode it reads. */
export function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const done = useRef(false);

  useEffect(() => {
    let controls: IScannerControls | undefined;
    const reader = new BrowserMultiFormatReader();
    reader
      .decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current!, (result) => {
        if (result && !done.current) {
          done.current = true;
          controls?.stop();
          onCode(result.getText());
        }
      })
      .then((c) => { controls = c; if (done.current) c.stop(); })
      .catch(() => setError('Camera is not available. Allow camera access, or type the barcode number below.'));
    return () => controls?.stop();
  }, [onCode]);

  return (
    <div className="stack">
      <div className="scanner">
        <video ref={video} muted playsInline />
        <div className="scanner-frame" aria-hidden="true" />
      </div>
      {error ? <p className="notice">{error}</p> : <p className="muted small center">Point the camera at the barcode.</p>}
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) onCode(typed.trim()); }}>
        <label className="sr-only" htmlFor="code">Barcode number</label>
        <input id="code" className="input" inputMode="numeric" placeholder="Or type the barcode number" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button className="btn secondary" type="submit">Look up</button>
      </form>
    </div>
  );
}
