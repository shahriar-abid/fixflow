import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import { getCostJobs, getMyPayments } from '../../api/costs';
import { HOME_PATH } from '../../constants';
import { formatDate } from '../../lib/format';
import Badge from '../../components/Badge';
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
        <div className="overflow-hidden box">
          <table className="list-table">
            <thead>
              <tr>
                <th className="hidden sm:table-cell">Code</th>
                <th>Job</th>
                <th className="hidden sm:table-cell">Status</th>
                <th className="text-right">Estimated</th>
                <th className="text-right">Actual</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job._id}>
                  <td className="mono hidden text-ink-3 sm:table-cell">{job.code}</td>
                  <td><Link to={`${HOME_PATH[user.role]}/costs/${job._id}`} className="font-semibold hover:text-primary">{job.title}</Link>
                    {/* phone: the hidden columns, under the title */}
                    <div className="mt-1 space-y-1 sm:hidden">
                      <p className="mono text-ink-3">{job.code}</p>
                      <StatusBadge status={job.status} />
                    </div>
                  </td>
                  <td className="hidden sm:table-cell">
                    <div className="flex flex-wrap gap-2">
                      <StatusBadge status={job.status} />
                      {job.pendingExtras > 0 && <Badge colour="bg-warning-soft text-warning">Extra cost waiting</Badge>}
                      {job.vendorPaid && <Badge colour="bg-success-soft text-success">Vendor paid</Badge>}
                    </div>
                  </td>
                  <td className="mono text-right">{taka(job.estimated)}</td>
                  <td className="mono text-right">{taka(job.actual)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isVendor && (
        <section className="mt-8">
          <h2 className="mb-3 text-xl font-semibold">Payments received</h2>
          {payments.length === 0 && <EmptyState title="No payments yet" />}
          {payments.length > 0 && (
            <ul className="divide-y divide-line box">
              {payments.map((payment) => (
                <li key={payment._id} className="flex items-center justify-between gap-3 px-5 py-4 text-sm sm:px-6">
                  <div>
                    <p className="font-semibold">
                      <span className="mono text-ink-3">{payment.request.code}</span> {payment.request.title}
                    </p>
                    <p className="text-xs text-ink-3"><span className="mono">{formatDate(payment.at)}</span>{payment.kind === 'visitFee' ? ' · visit fee' : ''}</p>
                  </div>
                  {/* money out of the fund is money in for the vendor */}
                  <p className="mono text-success">+{taka(-payment.amount)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
