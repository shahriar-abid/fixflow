const moveInService = require('./moveIn.service');

async function getMine(req, res) {
  const data = await moveInService.getMine(req.user);
  res.json({ success: true, data });
}

async function submit(req, res) {
  const check = await moveInService.submit(req.user, req.body, req.files || []);
  res.status(201).json({ success: true, data: check, message: 'Move-in check sent' });
}

async function listForFlat(req, res) {
  const checks = await moveInService.listForFlat(req.user, req.params.flatId);
  res.json({ success: true, data: checks });
}

async function answerNewItem(req, res) {
  const { id, itemId } = req.params;
  const check = await moveInService.answerNewItem(req.user, id, itemId, req.body.decision);
  const message = req.body.decision === 'Approved' ? 'Added to the assets of the flat' : 'Item rejected';
  res.json({ success: true, data: check, message });
}

module.exports = { getMine, submit, listForFlat, answerNewItem };
