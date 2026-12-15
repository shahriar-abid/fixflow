import { useState } from 'react';
import toast from 'react-hot-toast';
import { Sparkles } from 'lucide-react';

import { applySuggestion, getSuggestion } from '../../api/ai';
import Button from '../../components/Button';

// Member-4: shown on the manager's review screen while the request is Submitted.
// The AI only suggests. Nothing changes until the manager presses "Use this suggestion".
// onApplied: reload the request after the suggestion is used
export default function AiSuggestion({ request, onApplied }) {
  const [suggestion, setSuggestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);

  async function handleSuggest() {
    setLoading(true);
    try {
      const res = await getSuggestion(request._id);
      setSuggestion(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleApply() {
    setApplying(true);
    try {
      const res = await applySuggestion(request._id, {
        category: suggestion.category,
        priority: suggestion.priority,
      });
      toast.success(res.message);
      onApplied();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setApplying(false);
    }
  }

  if (!suggestion) {
    return (
      <div className="mt-6 rounded-lg border border-dashed border-line p-4">
        <p className="text-sm text-ink-3">Not sure about the category or priority? Ask the AI for a suggestion.</p>
        <Button variant="secondary" size="sm" className="mt-3" loading={loading} onClick={handleSuggest}>
          <Sparkles className="size-4" />
          Get AI suggestion
        </Button>
      </div>
    );
  }

  const sameCategory = suggestion.category === request.category;
  const samePriority = suggestion.priority === request.priority;

  return (
    <div className="mt-6 rounded-lg border border-primary/30 bg-primary-soft p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4 text-primary" />
          AI suggestion
        </h2>
        <span className="text-xs text-ink-3">
          {suggestion.source === 'llm' ? 'by Gemini' : 'by simple rules (AI not available)'}
        </span>
      </div>

      <p className="mt-2 text-sm text-ink-2">{suggestion.summary}</p>

      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-ink-3">Category</dt>
          <dd className="font-medium">
            {sameCategory ? suggestion.category : `${request.category} → ${suggestion.category}`}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-3">Priority</dt>
          <dd className="font-medium">
            {samePriority ? suggestion.priority : `${request.priority} → ${suggestion.priority}`}
          </dd>
        </div>
      </dl>

      {sameCategory && samePriority ? (
        <p className="mt-3 text-sm font-medium text-success">✓ The AI agrees with the current category and priority. Nothing to change.</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" loading={applying} onClick={handleApply}>
            Use this suggestion
          </Button>
          <Button variant="ghost" size="sm" disabled={applying} onClick={() => setSuggestion(null)}>
            Ignore
          </Button>
        </div>
      )}
      <p className="mt-3 text-xs text-ink-3">AI can be wrong. Check it before you approve.</p>
    </div>
  );
}
