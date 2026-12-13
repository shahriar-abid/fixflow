import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { addComment, getComments } from '../../api/comments';
import { formatDateTime } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Loader from '../../components/Loader';
import Textarea from '../../components/Textarea';

// comments of one request, for the people involved in it
export default function RequestComments({ requestId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    getComments(requestId)
      .then((res) => setComments(res.data))
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [requestId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setPosting(true);
    try {
      const res = await addComment(requestId, text);
      // the server sends the saved comment back, so no reload is needed
      setComments([...comments, res.data]);
      setText('');
    } catch (err) {
      setError(toFieldErrors(err).text || '');
      toast.error(err.message);
    } finally {
      setPosting(false);
    }
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="font-semibold">Comments</h2>

      {loading && <Loader />}
      {/* 403 for someone who is not involved in the request */}
      {!loading && loadError && <p className="mt-2 text-sm text-ink-3">{loadError}</p>}

      {!loading && !loadError && (
        <>
          {comments.length === 0 && <p className="mt-2 text-sm text-ink-3">No comments yet.</p>}
          <ul className="mt-3 space-y-4">
            {comments.map((comment) => (
              <li key={comment._id}>
                <p className="text-sm">
                  <span className="font-medium">{comment.author.name}</span>{' '}
                  <span className="capitalize text-ink-3">({comment.author.role})</span>
                  <span className="text-ink-3"> · {formatDateTime(comment.createdAt)}</span>
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-ink-2">{comment.text}</p>
              </li>
            ))}
          </ul>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-2 border-t border-line pt-4">
            <Textarea
              label="Add a comment"
              name="comment"
              rows={2}
              maxLength={500}
              placeholder="The resident, manager, vendor and technician of this request can read it"
              value={text}
              onChange={(e) => setText(e.target.value)}
              error={error}
            />
            <Button type="submit" loading={posting}>
              Post comment
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
