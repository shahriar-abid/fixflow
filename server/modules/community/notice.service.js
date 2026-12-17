const AppError = require('../../shared/AppError');
const { REQUEST_STATUS: S } = require('../../shared/constants');
const Flat = require('../buildings/flat.model');
const { notifyMany } = require('../notifications/notification.service');
const Request = require('../requests/request.model');
const { postToBuildingChannel } = require('../telegram/telegram.service');
const { managerOnly } = require('./community.access');
const Notice = require('./notice.model');

// a common-area issue is on the board from approval until it is completed
const NOT_ON_BOARD = [S.SUBMITTED, S.REJECTED, S.CANCELLED, S.COMPLETED];

// the manager's notices, and the ongoing issues, which come straight from the requests
async function listNotices(board) {
  const building = board.building._id;
  const [notices, issues] = await Promise.all([
    Notice.find({ building, $or: [{ until: null }, { until: { $gt: new Date() } }] }).sort({ createdAt: -1 }).populate('createdBy', 'name'),
    Request.find({ building, scope: 'common', status: { $nin: NOT_ON_BOARD } }).sort({ createdAt: -1 }).select('title area floor status'),
  ]);
  return { notices, issues };
}

async function createNotice(manager, board, { title, body, until }) {
  managerOnly(board);
  const building = board.building._id;
  const notice = await Notice.create({ building, title, body, until: until || null, createdBy: manager._id });

  const residents = await Flat.distinct('occupant', { building, occupant: { $ne: null } });
  await notifyMany(residents, `New notice: ${notice.title}`);
  await postToBuildingChannel(building, `${notice.title}\n${notice.body}`);
  return notice;
}

async function deleteNotice(board, id) {
  managerOnly(board);
  const deleted = await Notice.findOneAndDelete({ _id: id, building: board.building._id });
  if (!deleted) throw new AppError(404, 'Notice not found');
}

module.exports = { Notice, listNotices, createNotice, deleteNotice };
