import { useState } from 'react';
import toast from 'react-hot-toast';
import { Upload, X } from 'lucide-react';

import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CATEGORY_OPTIONS, URGENCY_OPTIONS } from './requestOptions';

const MAX_PHOTOS = 5;
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB, same limit as the server
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_DESCRIPTION = 1000;

// The form used by both New Request (mockup 02) and Edit Request (mockup 05).
// It only keeps what the user types and picks. The page decides what to send:
//   onSubmit({ values, newFiles, removedPhotoIds })
//
// Props:
//   location        { propertyId, propertyName, unitId, unitLabel }  (shown, not editable)
//   initialValues   { category, urgency, title, description }
//   existingPhotos  [{ url, publicId }]  - Edit only: photos already saved
//   errors          { field: message }   - from the server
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
  const [keptPhotos, setKeptPhotos] = useState(existingPhotos); // saved photos still kept
  const [newPhotos, setNewPhotos] = useState([]); // [{ file, preview }] picked now

  // Fields changed since the last submit. Their old server error is hidden,
  // because the user is fixing it. Cleared again on every submit.
  const [changed, setChanged] = useState({});
  const errorFor = (field) => (changed[field] ? '' : errors[field]);

  const photoCount = keptPhotos.length + newPhotos.length;

  function setValue(name, value) {
    setValues({ ...values, [name]: value });
    setChanged({ ...changed, [name]: true });
  }

  // Files from the file picker or from drag and drop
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
        // A temporary browser URL so the photo can be shown before it is uploaded
        added.push({ file, preview: URL.createObjectURL(file) });
      }
    }
    setNewPhotos([...newPhotos, ...added]);
    setChanged({ ...changed, photos: true });
  }

  function removeNewPhoto(index) {
    URL.revokeObjectURL(newPhotos[index].preview); // free the temporary URL
    setNewPhotos(newPhotos.filter((_, i) => i !== index));
  }

  function removeKeptPhoto(publicId) {
    setKeptPhotos(keptPhotos.filter((p) => p.publicId !== publicId));
  }

  function handleSubmit(e) {
    e.preventDefault();
    // Saved photos that are no longer in keptPhotos were removed by the user
    const removedPhotoIds = existingPhotos
      .filter((p) => !keptPhotos.some((k) => k.publicId === p.publicId))
      .map((p) => p.publicId);
    setChanged({}); // show the server's next answer in full
    onSubmit({ values, newFiles: newPhotos.map((p) => p.file), removedPhotoIds });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-xl border border-line bg-surface">
      <div className="space-y-8 p-5 sm:p-6">
        {/* 1. Where - the resident's own flat, so it cannot be changed */}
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

        {/* 2. What kind */}
        <section className="border-t border-line pt-8">
          <StepTitle number="2" title="What kind of issue is it?" />

          <Label className="mb-2 text-ink-2">Category *</Label>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {CATEGORY_OPTIONS.map(({ value, label, icon: Icon }) => (
              <ChoiceButton key={value} selected={values.category === value} onClick={() => setValue('category', value)}>
                <Icon className="mx-auto mb-1.5 size-5" />
                <span className="text-sm">{label}</span>
              </ChoiceButton>
            ))}
          </div>
          <FieldError message={errorFor('category')} />

          <Label className="mb-2 mt-5 text-ink-2">Urgency *</Label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {URGENCY_OPTIONS.map(({ value, label, hint, dot }) => (
              <ChoiceButton key={value} selected={values.urgency === value} onClick={() => setValue('urgency', value)} className="text-left">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <span className={`size-2 rounded-full ${dot}`} />
                  {label}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>
              </ChoiceButton>
            ))}
          </div>
          <FieldError message={errorFor('urgency')} />
        </section>

        {/* 3. Describe */}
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
              <Label htmlFor="description" className="mb-2 text-ink-2">Description *</Label>
              <Textarea
                id="description"
                rows={5}
                maxLength={MAX_DESCRIPTION}
                placeholder="What is wrong, where exactly, and since when?"
                value={values.description}
                onChange={(e) => setValue('description', e.target.value)}
                aria-invalid={errorFor('description') ? true : undefined}
              />
              <div className="mt-1 flex justify-between text-xs">
                <span className="text-danger">{errorFor('description')}</span>
                <span className="text-muted-foreground">
                  {values.description.length}/{MAX_DESCRIPTION}
                </span>
              </div>
            </div>

            {/* Photos: a dashed drop area that is also a file picker */}
            <div>
              <Label className="mb-2 text-ink-2">
                Photos <span className="font-normal text-muted-foreground">(up to {MAX_PHOTOS})</span>
              </Label>
              {photoCount < MAX_PHOTOS && (
                <label
                  className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-line bg-page px-4 py-6 text-center hover:border-primary"
                  onDragOver={(e) => e.preventDefault()} // needed so the browser allows a drop
                  onDrop={(e) => {
                    e.preventDefault();
                    addFiles(e.dataTransfer.files);
                  }}
                >
                  <Upload className="mb-2 size-5 text-primary" />
                  <span className="text-sm">
                    <span className="font-semibold text-primary">Click to upload</span> or drag and drop
                  </span>
                  <span className="mt-1 text-xs text-muted-foreground">JPG, PNG or WEBP, max 5 MB each</span>
                  <input
                    type="file"
                    accept={PHOTO_TYPES.join(',')}
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = ''; // so picking the same file again still works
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

      {/* Footer */}
      <div className="flex flex-col-reverse gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span className="text-xs text-muted-foreground">Fields marked * are required</span>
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

// ---------- small pieces used only by this form ----------

function StepTitle({ number, title }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 font-semibold">
      <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-xs text-primary">{number}</span>
      {title}
    </h2>
  );
}

// A big clickable tile (category or urgency). Blue border when selected.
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
