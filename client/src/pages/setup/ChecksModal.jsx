import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { answerNewItem, getFlatChecks } from '../../api/moveIn';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import CheckResult from './CheckResult';

// the move-in checks of one flat; canAnswer shows the manager's buttons on found items
export default function ChecksModal({ flat, canAnswer = false, onClose }) {
  const [checks, setChecks] = useState(null);

  function load() {
    getFlatChecks(flat._id)
      .then((res) => setChecks(res.data))
      .catch((err) => {
        toast.error(err.message);
        onClose();
      });
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAnswer(checkId, itemId, decision) {
    try {
      const res = await answerNewItem(checkId, itemId, decision);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
    load();
  }

  return (
    <Modal open onClose={onClose} title={`Move-in check of flat ${flat.no}`} description="The condition of the appliances when the resident moved in.">
      <div className="max-h-[60vh] space-y-6 overflow-y-auto">
        {!checks && <Loader />}
        {checks && checks.length === 0 && <p className="text-sm text-ink-3">No resident has sent a move-in check for this flat yet.</p>}
        {checks && checks.map((check) => (
          <CheckResult key={check._id} check={check} onAnswer={canAnswer ? (itemId, decision) => handleAnswer(check._id, itemId, decision) : null} />
        ))}
      </div>
    </Modal>
  );
}
