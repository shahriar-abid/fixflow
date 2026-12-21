import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';

import { getNotifications, markNotificationRead } from '../api/notifications';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../lib/format';

// where each role reads a request; a role that is not here stays on its page
const REQUEST_PAGE = {
  resident: '/resident/requests/',
  manager: '/manager/requests/',
  vendor: '/vendor/requests/',
  technician: '/technician/requests/',
};

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);

  function load() {
    getNotifications()
      .then((res) => setItems(res.data))
      .catch(() => setItems([]));
  }

  // loaded once with the layout, and again each time the bell is opened
  useEffect(() => {
    load();
  }, []);

  function handleToggle() {
    if (!open) load();
    setOpen(!open);
  }

  // mark it read, then open the request it is about
  async function handleClick(item) {
    if (!item.read) {
      await markNotificationRead(item._id);
      load();
    }
    if (item.request && REQUEST_PAGE[user.role]) {
      setOpen(false);
      navigate(REQUEST_PAGE[user.role] + item.request._id);
    }
  }

  const unread = items.filter((item) => !item.read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        className={`relative flex size-11 items-center justify-center rounded-full text-ink-2 hover:bg-muted ${open ? 'bg-muted' : ''}`}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
          <p className="border-b border-line px-5 py-4 text-base font-semibold">Notifications</p>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && <p className="px-4 py-8 text-center text-sm text-ink-3">No notifications yet.</p>}
            {items.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => handleClick(item)}
                className="flex w-full gap-3 border-b border-line px-4 py-3 text-left text-sm last:border-b-0 hover:bg-page"
              >
                {/* a dark dot marks an unread one */}
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${item.read ? 'bg-transparent' : 'bg-primary'}`} />
                <span className={item.read ? 'text-ink-3' : 'font-medium text-ink'}>
                  {item.text}
                  <span className="mt-1 block text-xs font-normal text-ink-3">{formatDateTime(item.createdAt)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
