import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { declineWithdrawal, disburseWithdrawal, getWithdrawals } from '../../api/money';
import { formatDate } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import { taka } from '../quotes/quoteBits';
import { MoneyRow } from './moneyBits';

// the Withdrawals tab of the building fund: owners asking for their rent
export default function BuildingWithdrawals() {
  const [withdrawals, setWithdrawals] = useState(null);
  const [error, setError] = useState('');
  const [answering, setAnswering] = useState(null); // { withdrawal, type: 'disburse' or 'decline' }
  const [text, setText] = useState('');
  const [errors, setErrors] = useState({});
  const [working, setWorking] = useState(false);

  function load() {
    return getWithdrawals()
      .then((res) => setWithdrawals(res.data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, []);

  function openAnswer(withdrawal, type) {
    setAnswering({ withdrawal, type });
    setText('');
    setErrors({});
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setWorking(true);
    const send = answering.type === 'disburse' ? disburseWithdrawal : declineWithdrawal;
    try {
      const res = await send(answering.withdrawal._id, text);
      toast.success(res.message);
      setAnswering(null);
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      await load();
      setWorking(false);
    }
  }

  if (error) return <EmptyState title="Could not load the withdrawals" text={error} />;
  if (!withdrawals) return <Loader />;

  const disbursing = answering !== null && answering.type === 'disburse';

  return (
    <Card title="Owner withdrawals" subtitle="Send the money by bank first, then disburse it here with the reference number.">
      {withdrawals.length === 0 && <p className="text-sm text-ink-3">No owner has asked for a withdrawal.</p>}
      <ul className="divide-y divide-line">
        {withdrawals.map((withdrawal) => (
          <MoneyRow
            key={withdrawal._id}
            title={withdrawal.owner.name}
            meta={[formatDate(withdrawal.createdAt), withdrawal.bankDetails, withdrawal.reference && `Reference ${withdrawal.reference}`, withdrawal.declineReason].filter(Boolean).join(' · ')}
            amount={withdrawal.amount}
            status={withdrawal.status}
          >
            {withdrawal.status === 'Pending' && (
              <>
                <Button size="sm" onClick={() => openAnswer(withdrawal, 'disburse')}>Disburse</Button>
                <Button size="sm" variant="secondary" onClick={() => openAnswer(withdrawal, 'decline')}>Decline</Button>
              </>
            )}
          </MoneyRow>
        ))}
      </ul>

      {answering && (
        <Modal open onClose={() => setAnswering(null)} title={disbursing ? 'Disburse withdrawal' : 'Decline withdrawal'} description={`${answering.withdrawal.owner.name}, ${taka(answering.withdrawal.amount)}`}>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input label={disbursing ? 'Reference number *' : 'Reason *'} name="answer" value={text} onChange={(e) => setText(e.target.value)} error={errors.reference || errors.reason} />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setAnswering(null)}>Cancel</Button>
              <Button type="submit" variant={disbursing ? 'primary' : 'danger'} loading={working}>{disbursing ? 'Disburse' : 'Decline'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </Card>
  );
}
