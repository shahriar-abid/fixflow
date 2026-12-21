const AppError = require('../../shared/AppError');
const { notifyMany } = require('../notifications/notification.service');
const Request = require('../requests/request.model');
const { involvedIds, isInvolved } = require('../requests/request.access');
const Comment = require('./comment.model');

// the request, only for the people involved in it
async function findRequestForComments(user, requestId) {
  const request = await Request.findById(requestId);
  if (!request) throw new AppError(404, 'Request not found');
  if (!(await isInvolved(user, request))) {
    throw new AppError(403, 'Only the people involved in this request can see its comments');
  }
  return request;
}

async function listComments(user, requestId) {
  await findRequestForComments(user, requestId);
  return Comment.find({ request: requestId }).sort({ createdAt: 1 }).populate('author', 'name role');
}

async function addComment(user, requestId, text) {
  const request = await findRequestForComments(user, requestId);

  const comment = await Comment.create({ request: request._id, author: user._id, text });

  // everyone involved except the writer
  const ids = await involvedIds(request);
  const others = ids.filter((id) => !id.equals(user._id));
  await notifyMany(others, `${request.code}: new comment from ${user.name}: "${text}"`, request._id);

  return Comment.findById(comment._id).populate('author', 'name role');
}

module.exports = { listComments, addComment };
