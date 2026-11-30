// The server sends field problems as  errors: [{ field: 'title', message: 'Title is required' }]
// Forms want them as  { title: 'Title is required' }  to show under each field.
export function toFieldErrors(err) {
  const fieldErrors = {};
  (err.errors || []).forEach((e) => (fieldErrors[e.field] = e.message));
  return fieldErrors;
}
