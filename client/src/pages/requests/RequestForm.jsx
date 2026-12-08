import { useState } from 'react';
import toast from 'react-hot-toast';
import { Upload, X } from 'lucide-react';

import { COMMON_AREAS } from '../../constants';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Textarea from '../../components/Textarea';
import { CATEGORY_OPTIONS, HANDLER_OPTIONS, PRIORITY_OPTIONS, SCOPE_OPTIONS } from './requestOptions';

const MAX_PHOTOS = 5;
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB, same as the server
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_DESCRIPTION = 1000;

// Shared by New Request and Edit Request. The page decides what to send:
// onSubmit({ values, newFiles, removedPhotoIds })
// scopeLocked: on edit the request stays in-flat or common-area
// assets: the appliances of the resident's flat, for the optional picker
export default function RequestForm({
  flatLabel,
  initialValues,
  scopeLocked = false,
  assets = [],
  existingPhotos = [],
  errors = {},
  submitting,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState(initialValues);
  const [keptPhotos, setKeptPhotos] = useState(existingPhotos); // saved photos not removed
  const [newPhotos, setNewPhotos] = useState([]); // [{ file, preview }]

  // fields edited since the last submit: their old server error is hidden
  const [changed, setChanged] = useState({});
  const errorFor = (field) => (changed[field] ? '' : errors[field]);

  const photoCount = keptPhotos.length + newPhotos.length;
  const isCommon = values.scope === 'common';

  function setValue(name, value) {
    setValues({ ...values, [name]: value });
    setChanged({ ...changed, [name]: true });
  }

  // from the file picker or drag and drop
  function addFiles(fileList) {
    const added = [];
    for (const file of fileList) {
      if (!PHOTO_TYPES.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG or WEBP images`);
      } else if (file.size > MAX_SIZE) {
        toast.error(`${file.name}: must be 5 MB or smaller`);
      } else if (photoCount + added.length >= MAX_PHOTOS) {
        toast.error(`You can add at most ${MAX_PHOTOS} photos`);
        break;
      } else {
        // temporary browser URL to show the photo before upload
        added.push({ file, preview: URL.createObjectURL(file) });
      }
    }
    setNewPhotos([...newPhotos, ...added]);
    setChanged({ ...changed, photos: true });
  }

  function removeNewPhoto(index) {
    URL.revokeObjectURL(newPhotos[index].preview);
    setNewPhotos(newPhotos.filter((_, i) => i !== index));
  }

  function removeKeptPhoto(publicId) {
    setKeptPhotos(keptPhotos.filter((p) => p.publicId !== publicId));
  }

  function handleSubmit(e) {
    e.preventDefault();
    // saved photos missing from keptPhotos were removed
    const removedPhotoIds = existingPhotos
      .filter((p) => !keptPhotos.some((k) => k.publicId === p.publicId))
      .map((p) => p.publicId);
    setChanged({});
    onSubmit({ values, newFiles: newPhotos.map((p) => p.file), removedPhotoIds });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-xl border border-line bg-surface">
      <div className="space-y-8 p-5 sm:p-6">
        <section>
          <StepTitle number="1" title="Where is the problem?" />

          {!scopeLocked && (
            <div className="mb-4 grid grid-cols-2 gap-2">
              {SCOPE_OPTIONS.map((option) => (
                <ChoiceButton key={option.value} selected={values.scope === option.value} onClick={() => setValue('scope', option.value)}>
                  <span className="text-sm font-semibold">{option.label}</span>
                </ChoiceButton>
              ))}
            </div>
          )}

          {isCommon ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Area *"
                name="area"
                value={values.area}
                onChange={(e) => setValue('area', e.target.value)}
                placeholder="Select an area"
                options={COMMON_AREAS.map((area) => ({ value: area, label: area }))}
                error={errorFor('area')}
              />
              <Input
                label="Floor (if it matters)"
                name="floor"
                type="number"
                min="0"
                value={values.floor}
                onChange={(e) => setValue('floor', e.target.value)}
                error={errorFor('floor')}
              />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Your flat" name="flat" value={flatLabel} disabled />
              <Select
                label="Appliance (optional)"
                name="asset"
                value={values.asset}
                onChange={(e) => setValue('asset', e.target.value)}
                placeholder={assets.length > 0 ? 'Not about an appliance' : 'No appliances registered'}
                options={assets.map((asset) => ({ value: asset._id, label: `${asset.name} (${asset.location || asset.type})` }))}
                error={errorFor('asset')}
              />
            </div>
          )}
        </section>

        <section className="border-t border-line pt-8">
          <StepTitle number="2" title="What kind of issue is it?" />

          <p className="mb-2 text-sm font-medium text-ink-2">Category *</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {CATEGORY_OPTIONS.map(({ value, icon: Icon }) => (
              <ChoiceButton key={value} selected={values.category === value} onClick={() => setValue('category', value)}>
                <Icon className="mx-auto mb-1.5 size-5" />
                <span className="text-sm">{value}</span>
              </ChoiceButton>
            ))}
          </div>
          <FieldError message={errorFor('category')} />

          <p className="mb-2 mt-5 text-sm font-medium text-ink-2">Priority *</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRIORITY_OPTIONS.map(({ value, hint, dot }) => (
              <ChoiceButton key={value} selected={values.priority === value} onClick={() => setValue('priority', value)} className="text-left">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <span className={`size-2 rounded-full ${dot}`} />
                  {value}
                </span>
                <span className="mt-0.5 block text-xs text-ink-3">{hint}</span>
              </ChoiceButton>
            ))}
          </div>
          <FieldError message={errorFor('priority')} />
        </section>

        <section className="border-t border-line pt-8">
          <StepTitle number="3" title="Describe the problem" />
          <div className="space-y-4">
            <Input
              label="Title *"
              name="title"
              placeholder="e.g. Bedroom AC not cooling"
              maxLength={120}
              value={values.title}
              onChange={(e) => setValue('title', e.target.value)}
              error={errorFor('title')}
            />

            <div>
              <Textarea
                label="Description *"
                name="description"
                rows={5}
                maxLength={MAX_DESCRIPTION}
                placeholder="What is wrong, where exactly, and since when?"
                value={values.description}
                onChange={(e) => setValue('description', e.target.value)}
                error={errorFor('description')}
              />
              <p className="mt-1 text-right text-xs text-ink-3">
                {values.description.length}/{MAX_DESCRIPTION}
              </p>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink-2">
                Photos <span className="font-normal text-ink-3">(up to {MAX_PHOTOS})</span>
              </p>
              {photoCount < MAX_PHOTOS && (
                <label
                  className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-line bg-page px-4 py-6 text-center hover:border-primary"
                  onDragOver={(e) => e.preventDefault()} // without this the browser refuses the drop
                  onDrop={(e) => {
                    e.preventDefault();
                    addFiles(e.dataTransfer.files);
                  }}
                >
                  <Upload className="mb-2 size-5 text-primary" />
                  <span className="text-sm">
                    <span className="font-semibold text-primary">Click to upload</span> or drag and drop
                  </span>
                  <span className="mt-1 text-xs text-ink-3">JPG, PNG or WEBP, max 5 MB each</span>
                  <input
                    type="file"
                    accept={PHOTO_TYPES.join(',')}
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = ''; // lets the same file be picked again
                    }}
                  />
                </label>
              )}
              <FieldError message={errorFor('photos')} />

              {photoCount > 0 && (
                <div className="mt-3 flex flex-wrap gap-3">
                  {keptPhotos.map((p) => (
                    <PhotoThumb key={p.publicId} src={p.url} onRemove={() => removeKeptPhoto(p.publicId)} />
                  ))}
                  {newPhotos.map((p, i) => (
                    <PhotoThumb key={p.preview} src={p.preview} onRemove={() => removeNewPhoto(i)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="border-t border-line pt-8">
          <StepTitle number="4" title="The repair" />
          <div className="space-y-4">
            <Input
              label="Preferred technician (optional)"
              name="preferredTech"
              placeholder="e.g. Karim from CoolAir fixed it well last time"
              maxLength={200}
              value={values.preferredTech}
              onChange={(e) => setValue('preferredTech', e.target.value)}
              error={errorFor('preferredTech')}
            />

            {/* common-area repairs are always handled by the manager */}
            {!isCommon && (
              <div>
                <p className="mb-2 text-sm font-medium text-ink-2">Who handles the repair quote?</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {HANDLER_OPTIONS.map((option) => (
                    <ChoiceButton key={option.value} selected={values.handler === option.value} onClick={() => setValue('handler', option.value)} className="text-left">
                      <span className="block text-sm font-semibold">{option.label}</span>
                      <span className="mt-0.5 block text-xs text-ink-3">{option.hint}</span>
                    </ChoiceButton>
                  ))}
                </div>
                <FieldError message={errorFor('handler')} />
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span className="text-xs text-ink-3">Fields marked * are required</span>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

function StepTitle({ number, title }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 font-semibold">
      <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs text-primary">{number}</span>
      {title}
    </h2>
  );
}

// clickable tile for scope, category, priority and handler
function ChoiceButton({ selected, onClick, className = '', children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-lg border px-3 py-3 transition ${
        selected ? 'border-primary bg-primary-soft text-primary ring-1 ring-primary' : 'border-line hover:bg-page'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function PhotoThumb({ src, onRemove }) {
  return (
    <div className="relative size-24 overflow-hidden rounded-lg border border-line">
      <img src={src} alt="" className="size-full object-cover" />
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove photo"
        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}

function FieldError({ message }) {
  return message ? <p className="mt-1 text-xs text-danger">{message}</p> : null;
}
