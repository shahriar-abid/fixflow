import { ClipboardCheck, ClipboardList, FileText, MessageSquareWarning, Receipt, Send, Truck, Wallet } from 'lucide-react';

import { REQUEST_STATUS } from '../../constants';
import { Figure } from '../money/moneyBits';
import { taka } from '../quotes/quoteBits';
import { Attention, NextMeeting } from './homeBits';

export default function ManagerHome({ data }) {
  const { fund, unpaidBills, nextMeeting } = data;
  const requests = (tab) => `/manager/requests?tab=${encodeURIComponent(tab)}`;

  return (
    <>
      <Attention
        items={[
          { icon: ClipboardList, title: 'New requests to review', count: data.toReview, to: requests(REQUEST_STATUS.SUBMITTED) },
          { icon: Send, title: 'Approved jobs to send to a vendor', count: data.toSend, to: requests(REQUEST_STATUS.APPROVED) },
          { icon: FileText, title: 'Quotes to answer', count: data.quotesToAnswer.length, to: '/manager/quotes' },
          { icon: ClipboardCheck, title: 'Finished or reopened jobs to check', count: data.toCheck, to: requests('to-close') },
          { icon: Truck, title: 'Vendors to pay', count: data.vendorsToPay, to: '/manager/fund' },
          { icon: Wallet, title: 'Owner withdrawals to send', count: data.withdrawals, to: '/manager/fund?tab=withdrawals' },
          { icon: MessageSquareWarning, title: 'Complaints without a reply', count: data.openComplaints, to: '/community?tab=complaints' },
        ]}
      />

      <Attention
        title="Waiting for others"
        empty="No vendor or resident is holding anything up."
        items={[
          { icon: Truck, title: 'Jobs waiting for the vendor', count: data.waitingForVendor, to: requests(REQUEST_STATUS.VENDOR_REQUESTED) },
          { icon: Receipt, title: 'Unpaid bills', meta: `${taka(unpaidBills.amount)} together`, count: unpaidBills.bills, to: '/manager/fund?tab=bills' },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Figure label="The building can spend" value={taka(fund.balance)} />
        <Figure label="Held for owners" value={taka(fund.owed)} />
        <Figure label="Total in the fund" value={taka(fund.total)} />
      </div>

      <NextMeeting meeting={nextMeeting} />
    </>
  );
}
