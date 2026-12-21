import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Send } from 'lucide-react';

import { createTelegramLink, getTelegramStatus, unlinkTelegram } from '../../api/telegram';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Loader from '../../components/Loader';

// the user gets their notifications on Telegram too once this is connected
export default function TelegramCard() {
  const [status, setStatus] = useState(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getTelegramStatus()
      .then((res) => setStatus(res.data))
      .catch((err) => toast.error(err.message));
  }, []);

  async function handleConnect() {
    setBusy(true);
    try {
      const res = await createTelegramLink();
      setLink(res.data.url);
      window.open(res.data.url, '_blank', 'noopener');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  // the bot links the account a few seconds after Start is tapped
  async function handleCheck() {
    setBusy(true);
    try {
      const res = await getTelegramStatus();
      setStatus(res.data);
      if (res.data.linked) {
        setLink('');
        toast.success('Telegram connected');
      } else {
        toast.error('Not connected yet. Tap Start in Telegram, wait a few seconds and try again.');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect() {
    setBusy(true);
    try {
      const res = await unlinkTelegram();
      toast.success(res.message);
      setStatus({ ...status, linked: false });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!status) return <Loader />;

  return (
    <Card title="Telegram" subtitle="Get your FixFlow notifications on Telegram too.">
      {!status.enabled && <p className="text-sm text-ink-3">Telegram is not set up on this server.</p>}

      {status.enabled && status.linked && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-success">Connected</p>
          <Button variant="secondary" onClick={handleDisconnect} loading={busy}>
            Disconnect
          </Button>
        </div>
      )}

      {status.enabled && !status.linked && !link && (
        <Button onClick={handleConnect} loading={busy}>
          <Send className="size-4" /> Connect Telegram
        </Button>
      )}

      {status.enabled && !status.linked && link && (
        <div className="space-y-3">
          <p className="text-sm text-ink-2">
            Tap <span className="font-semibold">Start</span> in the Telegram chat that opened, then come back here.
          </p>
          <p className="text-xs text-ink-3">
            Did not open?{' '}
            <a href={link} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">
              Open the bot
            </a>{' '}
            · the link works for 10 minutes
          </p>
          <Button onClick={handleCheck} loading={busy}>
            I've tapped Start
          </Button>
        </div>
      )}
    </Card>
  );
}
