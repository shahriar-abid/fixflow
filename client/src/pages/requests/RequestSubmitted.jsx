import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, Plus } from 'lucide-react';

import Button from '../../components/Button';
import StatusBadge from '../../components/StatusBadge';
import { UrgencyLabel } from './RequestBits';
import { categoryLabel } from './requestOptions';

// Mockup 03: shown by NewRequest right after a request is saved.
// `request` is what the server sent back (property and unit names filled in).
export default function RequestSubmitted({ request, onSubmitAnother }) {
  const navigate = useNavigate();

  const rows = [
    ['Request ID', <span className="font-mono font-semibold">{request.code}</span>],
    ['Issue', request.title],
    ['Location', `${request.property.name} · Unit ${request.unit.unitNo}`],
    ['Category', categoryLabel(request.category)],
    ['Urgency', <UrgencyLabel urgency={request.urgency} />],
    ['Status', <StatusBadge status={request.status} />],
  ];

  return (
    <div className="mx-auto max-w-lg rounded-xl border border-line bg-surface p-6 text-center sm:p-8">
      <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
        <Check className="size-7" />
      </div>
      <h1 className="text-xl font-bold">Request submitted</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your property manager can see it now. You'll get an update when a work order is created.
      </p>

      <dl className="mt-6 divide-y divide-line rounded-lg border border-line text-left text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-col-reverse justify-center gap-2 sm:flex-row">
        <Button variant="secondary" onClick={onSubmitAnother}>
          <Plus /> Submit another
        </Button>
        <Button onClick={() => navigate(`/resident/requests/${request._id}`)}>
          View request <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
