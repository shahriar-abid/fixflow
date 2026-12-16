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
      <button type="button" onClick={handleToggle} aria-label="Notifications" className="relative flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 hover:bg-page">
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-danger px-1.5 text-xs font-semibold text-white">{unread}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-2 max-h-96 w-72 overflow-y-auto rounded-xl border border-line bg-surface shadow-lg">
          {items.length === 0 && <p className="p-4 text-sm text-ink-3">No notifications yet.</p>}
          {items.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => handleClick(item)}
              className={`block w-full border-b border-line px-4 py-3 text-left text-sm last:border-b-0 ${item.read ? 'text-ink-3' : 'bg-primary-soft font-medium'}`}
            >
              {item.text}
              <span className="mt-1 block text-xs font-normal text-ink-3">{formatDateTime(item.createdAt)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
