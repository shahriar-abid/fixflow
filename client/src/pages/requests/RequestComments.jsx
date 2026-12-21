import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { addComment, getComments } from '../../api/comments';
import { formatDateTime } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Card from '../../components/Card';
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
    <Card title="Comments">
      {loading && <Loader />}
      {/* 403 for someone who is not involved in the request */}
      {!loading && loadError && <p className="text-sm text-ink-3">{loadError}</p>}

      {!loading && !loadError && (
        <>
          {comments.length === 0 && <p className="text-sm text-ink-3">No comments yet. Ask a question or add an update.</p>}
          <ul className="space-y-5">
            {comments.map((comment) => (
              <li key={comment._id} className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
                  {comment.author.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className="font-semibold">{comment.author.name}</span>{' '}
                    <span className="capitalize text-ink-3">{comment.author.role}</span>
                    <span className="mono ml-2 text-ink-3">{formatDateTime(comment.createdAt)}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-ink-2">{comment.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-3 border-t border-line pt-6">
            <Textarea
              label="Add a comment"
              name="comment"
              rows={3}
              maxLength={500}
              placeholder="The resident, manager, vendor and technician of this request can read it"
              value={text}
              onChange={(e) => setText(e.target.value)}
              error={error}
            />
            <div className="flex justify-end">
              <Button type="submit" loading={posting}>
                Post comment
              </Button>
            </div>
          </form>
        </>
      )}
    </Card>
  );
}
