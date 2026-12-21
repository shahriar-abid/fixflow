// thumbnails of a request's photos; each opens the full photo in a new tab
export default function Photos({ photos }) {
  if (photos.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {photos.map((photo) => (
        <a key={photo.publicId} href={photo.url} target="_blank" rel="noreferrer">
          <img src={photo.url} alt="Request photo" className="size-28 rounded-xl object-cover hover:opacity-90" />
        </a>
      ))}
    </div>
  );
}
