import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';

import { getMyMoveIn, sendMoveIn } from '../../api/moveIn';
import { ASSET_TYPES, MOVE_IN_CONDITIONS } from '../../constants';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import CheckResult from './CheckResult';

function PhotoInput({ label, onChange }) {
  return (
    <label className="block text-sm text-ink-3">
      Photo (optional)
      <input
        type="file"
        aria-label={`Photo of ${label}`}
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => onChange(e.target.files[0] || null)}
        className="mt-1 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-muted file:px-4 file:py-2 file:font-semibold file:text-ink"
      />
    </label>
  );
}

// resident: mark the condition of every appliance in the flat, once, after moving in
export default function MoveInCheck() {
  const [data, setData] = useState(null); // { flat, assets, check }
  const [error, setError] = useState('');
  const [conditions, setConditions] = useState({}); // asset id -> condition
  const [photos, setPhotos] = useState({}); // asset id -> file
  const [newItems, setNewItems] = useState([]); // { key, name, type, photo }
  const [saving, setSaving] = useState(false);

  function load() {
    getMyMoveIn()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, []);

  if (error) return <EmptyState title="Could not open the move-in check" text={error} />;
  if (!data) return <Loader />;

  const { flat, assets, check } = data;

  function changeItem(key, change) {
    setNewItems(newItems.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (assets.some((asset) => !conditions[asset._id])) {
      toast.error('Choose a condition for every appliance');
      return;
    }
    if (newItems.some((item) => !item.name.trim() || !item.type)) {
      toast.error('Enter a name and a type for every item you add');
      return;
    }

    const formData = new FormData();
    formData.append('items', JSON.stringify(assets.map((asset) => ({ asset: asset._id, condition: conditions[asset._id] }))));
    formData.append('newItems', JSON.stringify(newItems.map(({ name, type }) => ({ name, type }))));
    for (const asset of assets) {
      if (photos[asset._id]) formData.append(`item-${asset._id}`, photos[asset._id]);
    }
    newItems.forEach((item, index) => {
      if (item.photo) formData.append(`new-${index}`, item.photo);
    });

    setSaving(true);
    try {
      const res = await sendMoveIn(formData);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Move-in check"
        subtitle={check ? `What you reported for flat ${flat.no}. It is kept as the flat's starting condition.` : `Check the appliances of flat ${flat.no}. You can send this once, and it protects you if there is a dispute later.`}
      />

      {check && (
        <Card>
          <CheckResult check={check} />
        </Card>
      )}

      {!check && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Card title="Appliances in your flat">
            {assets.length === 0 && <p className="text-sm text-ink-3">The manager has not listed any appliance for this flat. Add what you found below.</p>}
            <ul className="divide-y divide-line">
              {assets.map((asset) => (
                <li key={asset._id} className="grid gap-4 py-5 first:pt-0 sm:grid-cols-2">
                  <div>
                    <p className="font-semibold">{asset.name}</p>
                    <p className="text-sm text-ink-3">{asset.type}{asset.location ? ` · ${asset.location}` : ''}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                      {MOVE_IN_CONDITIONS.map((condition) => (
                        <label key={condition} className="flex items-center gap-1.5 text-sm">
                          <input
                            type="radio"
                            name={`condition-${asset._id}`}
                            checked={conditions[asset._id] === condition}
                            onChange={() => setConditions({ ...conditions, [asset._id]: condition })}
                          />
                          {condition}
                        </label>
                      ))}
                    </div>
                  </div>
                  <PhotoInput label={asset.name} onChange={(file) => setPhotos({ ...photos, [asset._id]: file })} />
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Found something else?" subtitle="Add an appliance that came with the flat but is not on the list. The manager checks it first. Do not add your own things.">
            <div className="space-y-5">
              {newItems.map((item) => (
                <div key={item.key} className="grid gap-4 border-b border-line pb-5 sm:grid-cols-2">
                  <Input id={`name-${item.key}`} label="Name *" maxLength={80} value={item.name} onChange={(e) => changeItem(item.key, { name: e.target.value })} />
                  <Select id={`type-${item.key}`} label="Type *" placeholder="Select a type" options={ASSET_TYPES.map((type) => ({ value: type, label: type }))} value={item.type} onChange={(e) => changeItem(item.key, { type: e.target.value })} />
                  <PhotoInput label={item.name || 'the new item'} onChange={(file) => changeItem(item.key, { photo: file })} />
                  <div className="flex items-end">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setNewItems(newItems.filter((one) => one.key !== item.key))}>
                      <Trash2 className="size-4" /> Remove
                    </Button>
                  </div>
                </div>
              ))}
              {newItems.length < 10 && (
                <Button type="button" variant="secondary" size="sm" onClick={() => setNewItems([...newItems, { key: Date.now(), name: '', type: '', photo: null }])}>
                  <Plus className="size-4" /> Add item
                </Button>
              )}
            </div>
          </Card>

          <Button type="submit" loading={saving} disabled={assets.length === 0 && newItems.length === 0}>Send move-in check</Button>
        </form>
      )}
    </div>
  );
}
