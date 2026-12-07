import { useState } from 'react';
import toast from 'react-hot-toast';
import { Upload, X } from 'lucide-react';

import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Textarea from '../../components/Textarea';
import { CATEGORY_OPTIONS, URGENCY_OPTIONS } from './requestOptions';

const MAX_PHOTOS = 5;
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB, same as the server
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_DESCRIPTION = 1000;

// Shared by New Request and Edit Request. The page decides what to send:
// onSubmit({ values, newFiles, removedPhotoIds })
export default function RequestForm({
  location,
  initialValues,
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
        {/* own flat, cannot be changed */}
        <section>
          <StepTitle number="1" title="Where is the problem?" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Property"
              name="property"
              value={location.propertyId}
              options={[{ value: location.propertyId, label: location.propertyName }]}
              disabled
            />
            <Select
              label="Unit"
              name="unit"
              value={location.unitId}
              options={[{ value: location.unitId, label: location.unitLabel }]}
              disabled
            />
          </div>
        </section>

        <section className="border-t border-line pt-8">
          <StepTitle number="2" title="What kind of issue is it?" />

          <p className="mb-2 text-sm font-medium text-ink-2">Category *</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {CATEGORY_OPTIONS.map(({ value, label, icon: Icon }) => (
              <ChoiceButton key={value} selected={values.category === value} onClick={() => setValue('category', value)}>
                <Icon className="mx-auto mb-1.5 size-5" />
                <span className="text-sm">{label}</span>
              </ChoiceButton>
            ))}
          </div>
          <FieldError message={errorFor('category')} />

          <p className="mb-2 mt-5 text-sm font-medium text-ink-2">Urgency *</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {URGENCY_OPTIONS.map(({ value, label, hint, dot }) => (
              <ChoiceButton key={value} selected={values.urgency === value} onClick={() => setValue('urgency', value)} className="text-left">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <span className={`size-2 rounded-full ${dot}`} />
                  {label}
                </span>
                <span className="mt-0.5 block text-xs text-ink-3">{hint}</span>
              </ChoiceButton>
            ))}
          </div>
          <FieldError message={errorFor('urgency')} />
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

// clickable tile for category and urgency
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
