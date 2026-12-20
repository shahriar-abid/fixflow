const router = require('express').Router();
const Post = require('./maintenancePost.model');
const Building = require('./buildings/building.model');
const Flat = require('./buildings/flat.model');
const { protect } = require('../middleware/auth');
const { allow } = require('../middleware/role');
const upload = require('../middleware/upload');
const { uploadToCloudinary, deleteFromCloudinary } = require('../shared/uploadToCloudinary');
const AppError = require('../shared/AppError');
const { MAX_PHOTOS } = require('../shared/constants');

function text(value, max, field) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new AppError(400, 'Enter ' + field + ' (up to ' + max + ' characters)');
  }
  return value.trim();
}

// who may use the board is checked on every call, also for votes and comments
router.use(protect, allow('manager', 'resident', 'owner'), async (req, res, next) => {
  const user = req.user;
  const manager = user.role === 'manager';
  const ids = manager ? [user.building] : await Flat.distinct('building', {
    $or: [{ occupant: user._id }, { owner: user._id }],
  });
  const buildings = await Building.find({ _id: { $in: ids } }).select('name').sort('name');
  const selected = req.query.building;
  const building = selected === undefined ? buildings[0] : buildings.find(b => b.id === selected);
  if (!building) throw new AppError(403, 'You do not belong to this building.');
  req.board = {
    buildings, building: building._id, manager,
    canPoll: manager || Boolean(user.committee?.trim()),
  };
  next();
});

function filter(req) {
  return { _id: req.params.id, building: req.board.building };
}

function results(poll, userId) {
  const totals = poll.options.map(() => 0);
  const votes = Object.values(poll.votes || {});
  for (const index of votes) totals[index]++;
  const highest = Math.max(...totals);
  const closed = poll.deadline <= new Date();
  const winner = closed && highest && totals.indexOf(highest) === totals.lastIndexOf(highest)
    ? totals.indexOf(highest) : null;
  return {
    deadline: poll.deadline, closed, winner, history: poll.history,
    total: votes.length, myVote: poll.votes?.[userId] ?? null,
    options: poll.options.map(({ label, cost }, i) => ({ label, cost, count: totals[i] })),
  };
}

router.get('/', async (req, res) => {
  const posts = await Post.find({ building: req.board.building }).sort({ createdAt: -1 })
    .populate('author comments.author poll.history.author', 'name role committee').lean();
  const items = posts.map(({ reactions, poll, ...post }) => ({
    ...post,
    score: Object.values(reactions || {}).reduce((sum, value) => sum + value, 0),
    myReaction: reactions?.[req.user.id] || 0,
    poll: poll && results(poll, req.user.id),
  }));
  res.json({ success: true, data: { ...req.board, items } });
});

router.post('/', upload.array('photos', MAX_PHOTOS), async (req, res) => {
  const title = text(req.body?.title, 120, 'a title');
  const description = text(req.body?.text, 2000, 'a description');
  const photos = [];
  try {
    for (const file of req.files || []) photos.push(await uploadToCloudinary(file, 'fixflow/maintenance-posts'));
    await Post.create({ building: req.board.building, author: req.user._id, title, text: description, photos });
  } catch (err) {
    await Promise.allSettled(photos.map(photo => deleteFromCloudinary(photo.publicId)));
    throw err;
  }
  res.status(201).json({ success: true });
});

router.post('/polls', async (req, res) => {
  if (!req.board.canPoll) throw new AppError(403, 'Only managers and committee members can create polls.');
  const body = req.body || {};
  const deadline = new Date(body.deadline);
  if (typeof body.deadline !== 'string' || !(deadline > new Date())) throw new AppError(400, 'Choose a future voting deadline.');
  if (!Array.isArray(body.options) || body.options.length < 2) throw new AppError(400, 'Add at least two options.');
  const options = body.options.map(option => {
    const label = text(option?.label, 100, 'an option name');
    if (!Number.isSafeInteger(option.cost) || option.cost < 0) throw new AppError(400, 'Use a non-negative whole taka amount.');
    return { label, cost: option.cost };
  });
  if (new Set(options.map(o => o.label.toLowerCase())).size !== options.length) {
    throw new AppError(400, 'Give each option a different name.');
  }
  await Post.create({
    building: req.board.building, author: req.user._id, title: text(body.title, 120, 'a question'),
    text: body.text ? text(body.text, 2000, 'a description') : '', poll: { options, deadline },
  });
  res.status(201).json({ success: true });
});

router.post('/:id/comments', async (req, res) => {
  const comment = { author: req.user._id, text: text(req.body?.text, 800, 'a comment') };
  const result = await Post.updateOne(filter(req), { $push: { comments: comment } });
  if (!result.matchedCount) throw new AppError(404, 'Post not found');
  res.json({ success: true });
});

router.put('/:id/reaction', async (req, res) => {
  const value = req.body?.value;
  if (![-1, 0, 1].includes(value)) throw new AppError(400, 'Invalid reaction');
  const key = 'reactions.' + req.user.id;
  const change = value ? { $set: { [key]: value } } : { $unset: { [key]: 1 } };
  const result = await Post.updateOne({ ...filter(req), poll: { $exists: false } }, change);
  if (!result.matchedCount) throw new AppError(404, 'Post not found');
  res.json({ success: true });
});

router.post('/:id/vote', allow('resident', 'owner'), async (req, res) => {
  const index = req.body?.option;
  if (!Number.isSafeInteger(index) || index < 0) throw new AppError(400, 'Select a valid option.');
  const key = 'poll.votes.' + req.user.id;
  // checked and saved in one step, so two clicks cannot both count
  const result = await Post.updateOne({
    ...filter(req), [key]: { $exists: false },
    ['poll.options.' + index]: { $exists: true },
    $expr: { $gt: ['$poll.deadline', '$$NOW'] },
  }, { $set: { [key]: index } });
  if (!result.matchedCount) throw new AppError(409, 'This poll is closed, unavailable or already voted on.');
  res.json({ success: true });
});

router.post('/:id/progress', allow('manager'), async (req, res) => {
  const post = await Post.findOne(filter(req)).lean();
  if (!post?.poll) throw new AppError(404, 'Poll not found');
  const { winner, history } = results(post.poll, req.user.id);
  if (winner === null) throw new AppError(409, 'Approval needs a closed poll with a single leading option.');
  const previous = history.at(-1)?.status;
  const status = req.body?.status;
  const allowed = !previous ? ['Approved', 'Declined'] :
    ['Approved', 'In progress'].includes(previous) ? ['In progress', 'Completed'] : [];
  if (!allowed.includes(status)) throw new AppError(409, 'Invalid decision or progress stage.');
  const entry = { status, note: text(req.body.note, 600, 'a progress note'), author: req.user._id };
  const result = await Post.updateOne({ ...filter(req), 'poll.history': { $size: history.length } },
    { $push: { 'poll.history': entry } });
  if (!result.matchedCount) throw new AppError(409, 'This decision changed. Refresh and try again.');
  res.json({ success: true });
});

module.exports = router;
