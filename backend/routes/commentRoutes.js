const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const Comment = require('../models/commentModel');
const Resource = require('../models/resourceModel');

// @route   GET /api/comments/:resourceId
// @desc    Get all comments for a resource
// @access  Public
router.get('/:resourceId', async (req, res) => {
  try {
    const comments = await Comment.find({ resourceId: req.params.resourceId })
      .populate('userId', 'name')
      .sort({ createdAt: 'desc' });
    res.json(comments);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/comments/:resourceId
// @desc    Add a new comment to a resource
// @access  Private
router.post('/:resourceId', auth, async (req, res) => {
  const { comment } = req.body;
  if (!comment || comment.trim() === '') {
    return res.status(400).json({ msg: 'Comment text is required.' });
  }

  try {
    const newComment = new Comment({
      resourceId: req.params.resourceId,
      userId: req.user.id,
      comment: comment,
    });

    await newComment.save();
    const populatedComment = await newComment.populate('userId', 'name');
    res.status(201).json(populatedComment);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;