import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import { getCostJobs, getMyPayments } from '../../api/costs';
import { HOME_PATH } from '../../constants';
import { formatDate } from '../../lib/format';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import { taka } from '../quotes/quoteBits';

// Member-4: every job with an accepted quote and what it costs.
// The same page for every role: the server decides which jobs each one gets.
export default function CostList() {
  const { user } = useAuth();
  const isVendor = user.role === 'vendor';

  const [jobs, setJobs] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // only a vendor has a payment history
    Promise.all([getCostJobs(), isVendor ? getMyPayments() : { data: [] }])
      .then(([jobRes, paymentRes]) => {
        setJobs(jobRes.data);
        setPayments(paymentRes.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [isVendor]);

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load the costs" text={error} />;

  return (
    <div>
      <PageHeader title="Job costs" subtitle="Estimated is the accepted quote. Actual adds the approved extra costs." />

      {jobs.length === 0 && <EmptyState title="No job costs yet" text="A job appears here after its quote is accepted." />}

      {jobs.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
          {jobs.map((job) => (
            <li key={job._id}>
              <Link to={`${HOME_PATH[user.role]}/costs/${job._id}`} className="block px-5 py-4 transition-colors hover:bg-page sm:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-ink-3">{job.code}</p>
                    <p className="truncate font-semibold">{job.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusBadge status={job.status} />
                      {job.pendingExtras > 0 && (
                        <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning">
                          Extra cost waiting
                        </span>
                      )}
                      {job.vendorPaid && (
                        <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
                          Vendor paid
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-6 text-sm sm:text-right">
                    <div>
                      <p className="text-xs text-ink-3">Estimated</p>
                      <p className="font-semibold">{taka(job.estimated)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-3">Actual</p>
                      <p className="font-semibold">{taka(job.actual)}</p>
                    </div>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {isVendor && (
        <section className="mt-8">
          <h2 className="mb-3 text-xl font-semibold">Payments received</h2>
          {payments.length === 0 && <EmptyState title="No payments yet" />}
          {payments.length > 0 && (
            <ul className="divide-y divide-line rounded-xl bg-surface">
              {payments.map((payment) => (
                <li key={payment._id} className="flex items-center justify-between gap-3 px-5 py-4 text-sm sm:px-6">
                  <div>
                    <p className="font-semibold">
                      {payment.request.code}: {payment.request.title}
                    </p>
                    <p className="text-xs text-ink-3">{formatDate(payment.at)}{payment.kind === 'visitFee' ? ' · visit fee' : ''}</p>
                  </div>
                  {/* money out of the fund is money in for the vendor */}
                  <p className="font-semibold text-success">+{taka(-payment.amount)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
