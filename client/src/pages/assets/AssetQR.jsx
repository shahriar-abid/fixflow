import { lazy, Suspense, useRef, useState } from 'react';
import { Download, QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../components/Button';
import Modal from '../../components/Modal';

const QRCodeCanvas = lazy(() => import('qrcode.react').then(module => ({ default: module.QRCodeCanvas })));

export default function AssetQR({ id, label }) {
  const [open, setOpen] = useState(false);
  const canvas = useRef(null);
  const path = `/assets/${id}/history`;
  const url = new URL(path, import.meta.env.VITE_QR_ORIGIN || window.location.origin);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);

  function download() {
    const link = document.createElement('a');
    link.download = `FixFlow-${id}.png`;
    link.href = canvas.current.toDataURL('image/png');
    link.click();
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)} aria-label={`Show QR code for ${label}`}>
        <QrCode className="size-4" /> QR code
      </Button>
      <Suspense fallback={<span className="text-sm">Generating QR code...</span>}>
        <Modal open={open} onClose={() => setOpen(false)} title="Asset QR code"
          description={label} footer={<Button onClick={download}><Download className="size-4" /> Download PNG</Button>}>
          <div className="max-h-[55dvh] overflow-auto text-center text-sm">
            <QRCodeCanvas ref={canvas} value={url.href} size={768} marginSize={4} level="M"
              style={{ width: 'min(100%, 240px)', height: 'auto' }} className="mx-auto" />
            <p>Scan to open maintenance history. Sign-in required.</p>
            <a href={url.href} className="mt-2 block text-primary underline wrap-anywhere">{url.href}</a>
            {local && <p className="mt-3 text-xs text-warning">This link works on this computer only. Set VITE_QR_ORIGIN to a phone-accessible site before printing.</p>}
            {url.origin !== window.location.origin && <Link to={path} className="mt-2 block text-primary underline">Open history here</Link>}
          </div>
        </Modal>
      </Suspense>
    </>
  );
}
