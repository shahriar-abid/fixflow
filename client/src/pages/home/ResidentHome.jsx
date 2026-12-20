import { Link } from 'react-router-dom';
import { ClipboardCheck, FileText, Wallet, Wrench } from 'lucide-react';

import { REQUEST_STATUS } from '../../constants';
import FlatCards from '../setup/FlatCards';
import { taka } from '../quotes/quoteBits';
import RequestTable from '../../components/RequestTable';
import { Attention, News } from './homeBits';

export default function ResidentHome({ data }) {
  const { requests, owed, quotesToAnswer, moveInDue, flats, news } = data;
  const toCheck = requests.filter((request) => request.status === REQUEST_STATUS.PENDING_VERIFICATION);

  return (
    <>
      <Attention
        items={[
          { icon: Wallet, title: `You owe ${taka(owed.amount)}`, meta: 'Pay your bills', count: owed.bills, to: '/resident/money' },
          ...toCheck.map((request) => ({ icon: Wrench, title: `Is it fixed? ${request.title}`, meta: 'Confirm the repair or reopen it', count: 1, to: `/resident/requests/${request._id}` })),
          ...quotesToAnswer.map((job) => ({ icon: FileText, title: `Answer the quote: ${job.title}`, meta: <span className="mono">{job.code}</span>, count: 1, to: `/resident/quotes/${job._id}` })),
          { icon: ClipboardCheck, title: 'Do your move-in check', meta: 'Record the condition of the appliances in your flat', count: moveInDue ? 1 : 0, to: '/resident/move-in' },
        ]}
      />

      <section className="overflow-hidden box">
        <h2 className="px-5 pb-3 pt-6 text-xl font-semibold sm:px-6">Your open requests</h2>
        {requests.length > 0
          ? <RequestTable requests={requests} path="/resident/requests" />
          : <p className="px-5 pb-6 text-sm text-ink-3 sm:px-6">You have no open requests.</p>}
      </section>
      <Link to="/resident/requests/new" className="inline-flex h-11 items-center rounded-full bg-primary px-5 font-semibold text-white hover:bg-primary-dark">Report a problem</Link>

      {/* only for a resident who also owns flats */}
      {flats.length > 0 && (
        <section className="pt-4">
          <h2 className="mb-3 text-xl font-semibold">Flats you own</h2>
          <FlatCards flats={flats} />
        </section>
      )}

      <News news={news} />
    </>
  );
}
