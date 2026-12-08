const commentService = require('./comment.service');

// GET /api/comments/:requestId
async function list(req, res) {
  const comments = await commentService.listComments(req.user, req.params.requestId);
  res.json({ success: true, data: comments });
}

// POST /api/comments/:requestId  body: { text }
async function create(req, res) {
  const comment = await commentService.addComment(req.user, req.params.requestId, req.body.text);
  res.status(201).json({ success: true, data: comment, message: 'Comment posted' });
}

module.exports = { list, create };
