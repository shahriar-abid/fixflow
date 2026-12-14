import { useEffect, useState } from 'react';
import { AlertTriangle, Boxes, Coins, PackageX, Pencil, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

import { createPart, getPart, getParts, recordStock, updatePart } from '../../api/parts';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import { STOCK_ACTIONS } from '../../constants';
import { formatDateTime } from '../../lib/format';
import { taka } from '../quotes/quoteBits';

const statusStyles = {
  'In Stock': 'bg-success-soft text-green-800',
  'Low Stock': 'bg-warning-soft text-warning',
  'Out of Stock': 'bg-danger-soft text-danger',
};

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-surface p-3 sm:p-4">
      <span className={`hidden rounded-lg p-2 sm:block ${color}`}><Icon className="size-5" /></span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-ink-3">{label}</p>
        <p className="wrap-anywhere text-lg font-bold">{value}</p>
      </div>
    </div>
  );
}

export default function PartList() {
  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    getParts()
      .then((res) => setParts(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function onSaved({ data, message }) {
    if (dialog.mode === 'add') {
      setParts([data, ...parts]);
      setQuery('');
      setStatus('');
    } else {
      setParts(parts.map((part) => part._id === data._id ? data : part));
    }
    setDialog(null);
    toast.success(message, { id: 'part-saved' });
  }

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load spare parts" text={error} />;

  const search = query.trim().toLowerCase();
  const visible = parts.filter((part) => {
    if (status && stockStatus(part) !== status) return false;
    return [part.partId, part.name, part.category, part.vendor, part.location]
      .some((field) => field?.toLowerCase().includes(search));
  });
  const value = parts.reduce((sum, part) => sum + part.stock * part.unitCost, 0);
  const close = () => setDialog(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Spare parts</h1>
          <p className="mt-1 text-sm text-ink-3">Track parts and stock changes for your building.</p>
        </div>
        <Button onClick={() => setDialog({ mode: 'add' })}><Plus className="size-4" /> Add part</Button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Boxes} color="bg-primary-soft text-primary" label="Total parts" value={parts.length} />
        <StatCard icon={AlertTriangle} color="bg-warning-soft text-warning" label="Low stock"
          value={parts.filter((p) => stockStatus(p) === 'Low Stock').length} />
        <StatCard icon={PackageX} color="bg-danger-soft text-danger" label="Out of stock"
          value={parts.filter((p) => p.stock === 0).length} />
        <StatCard icon={Coins} color="bg-success-soft text-green-800" label="Inventory value" value={taka(value)} />
      </div>
      {parts.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input className="flex-1" type="search" aria-label="Search parts" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ID, name, category, vendor or location" />
          <Select aria-label="Stock status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All stock levels"
            options={Object.keys(statusStyles).map((value) => ({ value, label: value }))} />
        </div>
      )}
      {!parts.length ? (
        <EmptyState title="No spare parts yet" text="Add your first part to start tracking stock." />
      ) : !visible.length ? (
        <EmptyState title="No matching parts" text="Try another search or stock level." />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {visible.map((part) => {
            const level = stockStatus(part);
            return (
              <li key={part._id} className="grid grid-cols-[1fr_auto] items-center gap-3 p-4 text-sm lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
                <div className="min-w-0 wrap-anywhere">
                  <p className="font-mono text-xs text-ink-3">{part.partId}</p>
                  <p className="font-semibold">{part.name}</p>
                  <p className="text-xs text-ink-3">{[part.category, part.vendor, part.location].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="max-lg:col-start-1">
                  <p className="font-semibold">{part.stock} available</p>
                  <p className="text-xs text-ink-3">Threshold {part.minStock}</p>
                </div>
                <p className="max-lg:text-right">{taka(part.unitCost)} <span className="text-xs text-ink-3">per unit</span></p>
                <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold max-lg:col-start-2 max-lg:row-start-1 max-lg:justify-self-end ${statusStyles[level]}`}>{level}</span>
                <div className="flex gap-2 max-lg:col-span-2">
                  <Button size="sm" variant="secondary" onClick={() => setDialog({ mode: 'edit', part })}>
                    <Pencil className="size-3.5" /> Edit
                  </Button>
                  <Button size="sm" onClick={() => setDialog({ mode: 'stock', part })}>Manage stock</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {dialog && (dialog.mode === 'stock'
        ? <StockForm id={dialog.part._id} onClose={close} onSaved={onSaved} />
        : <PartForm part={dialog.part} parts={parts} onClose={close} onSaved={onSaved} />
      )}
    </div>
  );
}

function stockStatus({ stock, minStock }) {
  if (stock === 0) return 'Out of Stock';
  return stock <= minStock ? 'Low Stock' : 'In Stock';
}

function PartForm({ part, parts, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    try {
      onSaved(await (part ? updatePart(part._id, fields) : createPart(fields)));
    } catch (err) {
      setError(err.errors?.[0]?.message || err.message);
      setSaving(false);
    }
  }

  return (
    <Modal open title={part ? `Edit ${part.partId}` : 'Add part'} onClose={saving ? undefined : onClose}>
      <form onSubmit={save} className="max-h-[70dvh] space-y-4 overflow-y-auto">
        <Input label="Part name" name="name" required maxLength={80} defaultValue={part?.name} placeholder="e.g. AC filter" />
        <div className="grid grid-cols-2 gap-4">
          {['category', 'vendor', 'location'].map((field) => (
            <div key={field}>
              <Input label={field[0].toUpperCase() + field.slice(1)} name={field} maxLength={80}
                list={`${field}-options`} defaultValue={part?.[field]} placeholder="Optional" />
              <datalist id={`${field}-options`}>
                {[...new Set(parts.map((p) => p[field]).filter(Boolean))].sort().map((v) => <option key={v} value={v} />)}
              </datalist>
            </div>
          ))}
          {!part && <Input label="Opening stock" name="stock" type="number" min="0" required defaultValue="0" />}
          <Input label="Unit cost (Tk)" name="unitCost" type="number" min="0" required defaultValue={part?.unitCost} />
          <Input label="Low-stock threshold" name="minStock" type="number" min="0" required defaultValue={part?.minStock ?? 0} />
        </div>
        <p className="text-xs text-ink-3">Stock is low when the available quantity reaches the threshold or falls below it.</p>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button loading={saving}>{part ? 'Save changes' : 'Save part'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function StockForm({ id, onClose, onSaved }) {
  const [part, setPart] = useState(null);
  const [action, setAction] = useState('Receive');
  const [quantity, setQuantity] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getPart(id).then((res) => setPart(res.data)).catch((err) => setError(err.message));
  }, [id]);

  const adjusting = action === 'Adjust';
  const consuming = action === 'Consume';
  const amount = Number(quantity);
  const nextStock = adjusting ? amount : (part?.stock ?? 0) + (consuming ? -amount : amount);
  const tooMuch = consuming && nextStock < 0;

  async function save(event) {
    event.preventDefault();
    const reason = event.currentTarget.elements.reason.value.trim();
    if (adjusting && !reason) {
      setError('Enter a reason for the adjustment.');
      return;
    }
    setSaving(true);
    try {
      onSaved(await recordStock(id, { action, quantity, reason, previousStock: part.stock }));
    } catch (err) {
      setError(err.errors?.[0]?.message || err.message);
      setQuantity('');
      try {
        const res = await getPart(id);
        setPart(res.data);
      } catch (refreshError) {
        setError(refreshError.message);
      }
      setSaving(false);
    }
  }

  return (
    <Modal open title="Manage stock" onClose={saving ? undefined : onClose}>
      <div className="max-h-[70dvh] overflow-y-auto">
        {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
        {!part && !error && <Loader />}
        {part && (
          <>
            <div className="flex items-center justify-between gap-3 rounded-lg bg-page p-3 text-sm">
              <span className="min-w-0 wrap-anywhere font-medium">{part.partId} · {part.name}</span>
              <strong className="shrink-0">{part.stock} available</strong>
            </div>
            <form onSubmit={save} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Select name="action" label="Action" value={action} options={STOCK_ACTIONS.map((value) => ({ value, label: value }))}
                  onChange={(e) => { setAction(e.target.value); setQuantity(''); setError(''); }} />
                <Input name="quantity" label={adjusting ? 'New stock count' : 'Quantity'} type="number" required
                  min={adjusting ? 0 : 1} max={consuming ? part.stock : undefined} value={quantity}
                  onChange={(e) => setQuantity(e.target.value)} />
              </div>
              {tooMuch ? (
                <p role="alert" className="text-sm text-danger">Only {part.stock} available. Reduce the quantity to consume.</p>
              ) : (
                <p aria-live="polite" className="text-sm text-ink-3">
                  {adjusting && 'Enter the total counted on the shelf. '}
                  {quantity !== '' && `New balance: ${nextStock}`}
                </p>
              )}
              <Input label={adjusting ? 'Reason for adjustment' : 'Note (optional)'} name="reason" required={adjusting}
                maxLength={200} placeholder={adjusting ? 'e.g. Damaged during storage' : ''} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" disabled={saving} onClick={onClose}>Cancel</Button>
                <Button loading={saving} disabled={tooMuch || (adjusting && quantity !== '' && nextStock === part.stock)}>
                  {action} stock
                </Button>
              </div>
            </form>
            <h3 className="mt-5 border-t pt-4 text-sm font-semibold">Stock history</h3>
            {!part.movements.length && <p className="mt-2 text-sm text-ink-3">No stock changes yet.</p>}
            <ul className="mt-1 max-h-44 divide-y overflow-y-auto">
              {[...part.movements].reverse().map((entry) => (
                <li key={entry._id} className="flex justify-between gap-4 py-2 text-sm">
                  <div className="min-w-0 wrap-anywhere">
                    <p>{entry.action}{entry.reason && ` · ${entry.reason}`}</p>
                    <p className="text-xs text-ink-3">{formatDateTime(entry.at)} · {entry.by?.name}</p>
                  </div>
                  <strong className={entry.change > 0 ? 'text-green-800' : 'text-danger'}>
                    {entry.change > 0 && '+'}{entry.change}
                  </strong>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Modal>
  );
}
