import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';

import { getMyRequests } from '../../api/requests';
import { formatDate } from '../../lib/format';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { CategoryIcon, UrgencyLabel } from './RequestBits';
import { categoryLabel } from './requestOptions';

const PAGE_SIZE = 10;

// Mockups 01, 08, 09: the resident's own requests, newest first.
// Module 2 adds the status tabs, search and date filter above the list.
export default function MyRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: PAGE_SIZE, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0); // "Try again" adds 1 to load again

  // Load (again) whenever the page number changes or "Try again" is clicked
  useEffect(() => {
    setLoading(true);
    setError('');
    getMyRequests({ page, limit: PAGE_SIZE })
      .then((res) => {
        setRequests(res.data);
        setMeta(res.meta);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [page, reloadCount]);

  // "Showing 1-10 of 23 requests"
  const first = (meta.page - 1) * meta.limit + 1;
  const last = first + requests.length - 1;
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));

  const newRequestButton = (
    <Button onClick={() => navigate('/resident/requests/new')}>
      <Plus /> New Request
    </Button>
  );

  return (
    <div>
      {/* Page header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Requests</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track every maintenance request you've submitted and see what's happening next.
          </p>
        </div>
        {newRequestButton}
      </div>

      {/* Loading, error, empty, or the list */}
      {loading ? (
        <Loader />
      ) : error ? (
        <EmptyState
          title="Could not load your requests"
          text={error}
          action={<Button variant="secondary" onClick={() => setReloadCount(reloadCount + 1)}>Try again</Button>}
        />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No requests yet"
          text="When something in your flat needs fixing, submit a request and track it here."
          action={newRequestButton}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          {/* Phone: one card per request (mockup 09) */}
          <ul className="divide-y divide-line md:hidden">
            {requests.map((r) => (
              <li key={r._id}>
                <Link to={`/resident/requests/${r._id}`} className="block p-4 hover:bg-page">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{r.code}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <CategoryIcon category={r.category} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{r.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {categoryLabel(r.category)} · Unit {r.unit?.unitNo}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <UrgencyLabel urgency={r.urgency} />
                    <span className="text-xs text-muted-foreground">Updated {formatDate(r.updatedAt)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Tablet and up: a table (mockup 01) */}
          <table className="hidden w-full text-sm md:table">
            <thead className="bg-page text-left text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-5 py-3">Request</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Urgency</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Submitted</th>
                <th className="px-3 py-3">Last update</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {requests.map((r) => (
                // The whole row opens the request; the title is also a real link for keyboards
                <tr
                  key={r._id}
                  onClick={() => navigate(`/resident/requests/${r._id}`)}
                  className="cursor-pointer hover:bg-page"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <CategoryIcon category={r.category} />
                      <div>
                        <Link to={`/resident/requests/${r._id}`} className="font-semibold hover:underline">
                          {r.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          <span className="font-mono">{r.code}</span> · {r.property?.name}, Unit {r.unit?.unitNo}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4">{categoryLabel(r.category)}</td>
                  <td className="px-3 py-4"><UrgencyLabel urgency={r.urgency} /></td>
                  <td className="px-3 py-4"><StatusBadge status={r.status} /></td>
                  <td className="px-3 py-4">{formatDate(r.createdAt)}</td>
                  <td className="px-3 py-4 text-muted-foreground">{formatDate(r.updatedAt)}</td>
                  <td className="pr-4 text-muted-foreground"><ChevronRight className="size-4" /></td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Footer: count and page buttons */}
          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-muted-foreground">
            <span>
              Showing {first}-{last} of {meta.total} requests
            </span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft />
              </Button>
              <span>
                {page} / {totalPages}
              </span>
              <Button variant="secondary" size="icon" aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
