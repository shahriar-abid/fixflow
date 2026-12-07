// server: [{ field: 'title', message: '...' }]  ->  form: { title: '...' }
export function toFieldErrors(err) {
  const fieldErrors = {};
  (err.errors || []).forEach((e) => (fieldErrors[e.field] = e.message));
  return fieldErrors;
}
