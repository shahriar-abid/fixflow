import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';

import { getMyRequests } from '../../api/requests';
import { REQUEST_STATUS } from '../../constants';
import { formatDate } from '../../lib/format';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Select from '../../components/Select';
import StatusBadge from '../../components/StatusBadge';
import { CategoryIcon, PriorityLabel } from './RequestBits';
import { placeLabel } from './requestOptions';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = Object.values(REQUEST_STATUS).map((status) => ({ value: status, label: status }));
const PLACE_OPTIONS = [
  { value: 'flat', label: 'My flat' },
  { value: 'common', label: 'Common area' },
];

export default function MyRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: PAGE_SIZE, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0); // changing it reloads the list

  // the filters and the page number live in the URL (?status=Approved&place=common&page=2),
  // so a refresh or a shared link keeps them
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const place = searchParams.get('place') || '';
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const page = Number(searchParams.get('page')) || 1;
  const hasFilters = status !== '' || place !== '' || from !== '' || to !== '';

  // change one value in the URL; an empty value removes it
  function setParam(name, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    // a new filter starts again from the first page
    if (name !== 'page') next.delete('page');
    setSearchParams(next);
  }

  function setPage(number) {
    setParam('page', String(number));
  }

  function clearFilters() {
    setSearchParams({});
  }

  // the server does the filtering
  useEffect(() => {
    setLoading(true);
    setError('');
    getMyRequests({ page, limit: PAGE_SIZE, status, place, from, to })
      .then((res) => {
        setRequests(res.data);
        setMeta(res.meta);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [page, status, place, from, to, reloadCount]);

  // "Showing 1-10 of 23 requests"
  const first = (meta.page - 1) * meta.limit + 1;
  const last = first + requests.length - 1;
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));

  const newRequestButton = (
    <Button onClick={() => navigate('/resident/requests/new')}>
      <Plus className="size-4" /> New Request
    </Button>
  );

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Requests</h1>
          <p className="mt-1 text-sm text-ink-3">
            Your own requests, and the common-area issues reported in your building.
          </p>
        </div>
        {newRequestButton}
      </div>

      <div className="mb-4 grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <Select label="Status" name="status" value={status} onChange={(e) => setParam('status', e.target.value)} placeholder="Any status" options={STATUS_OPTIONS} />
        <Select label="Place" name="place" value={place} onChange={(e) => setParam('place', e.target.value)} placeholder="Anywhere" options={PLACE_OPTIONS} />
        <Input label="Created from" name="from" type="date" value={from} onChange={(e) => setParam('from', e.target.value)} />
        <Input label="Created to" name="to" type="date" value={to} onChange={(e) => setParam('to', e.target.value)} />
        <div className="flex items-end">
          <Button variant="secondary" className="w-full" disabled={!hasFilters} onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : error ? (
        <EmptyState
          title="Could not load your requests"
          text={error}
          action={<Button variant="secondary" onClick={() => setReloadCount(reloadCount + 1)}>Try again</Button>}
        />
      ) : requests.length === 0 && hasFilters ? (
        <EmptyState
          title="No requests match these filters"
          text="Try another status, place or date range."
          action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
        />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No requests yet"
          text="When something in your flat or building needs fixing, report it and track it here."
          action={newRequestButton}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          {/* phone: one card per request */}
          <ul className="divide-y divide-line md:hidden">
            {requests.map((r) => (
              <li key={r._id}>
                <Link to={`/resident/requests/${r._id}`} className="block p-4 hover:bg-page">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-ink-3">{r.code}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <CategoryIcon category={r.category} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{r.title}</p>
                      <p className="text-xs text-ink-3">
                        {r.category} · {placeLabel(r)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <PriorityLabel priority={r.priority} />
                    <span className="text-xs text-ink-3">Updated {formatDate(r.updatedAt)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* wider screens: a table */}
          <table className="hidden w-full text-sm md:table">
            <thead className="bg-page text-left text-xs font-semibold text-ink-3">
              <tr>
                <th className="px-5 py-3">Request</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Priority</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Submitted</th>
                <th className="px-3 py-3">Last update</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {requests.map((r) => (
                // the row is clickable, the title link is for keyboard users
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
                        <p className="text-xs text-ink-3">
                          <span className="font-mono">{r.code}</span> · {placeLabel(r)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4">{r.category}</td>
                  <td className="px-3 py-4"><PriorityLabel priority={r.priority} /></td>
                  <td className="px-3 py-4"><StatusBadge status={r.status} /></td>
                  <td className="px-3 py-4">{formatDate(r.createdAt)}</td>
                  <td className="px-3 py-4 text-ink-3">{formatDate(r.updatedAt)}</td>
                  <td className="pr-4 text-ink-3"><ChevronRight className="size-4" /></td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-ink-3">
            <span>
              Showing {first}-{last} of {meta.total} requests
            </span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="size-4" />
              </Button>
              <span>
                {page} / {totalPages}
              </span>
              <Button variant="secondary" size="icon" aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
