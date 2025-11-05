const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const auth = require('../middleware/authMiddleware');
const crypto = require('crypto');
const admin = require('../middleware/adminMiddleware');
const Resource = require('../models/resourceModel');
const User = require('../models/userModel');
const Invitation = require('../models/invitationModel');
const sendEmail = require('../utils/sendEmail');

// @route   GET /api/admin/pending
// @desc    Get all unapproved resources
// @access  Private (Admin)
router.get('/pending', auth, admin, async (req, res) => {
  try {
    const pending = await Resource.find({ approved: false })
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: 'desc' });
    res.json(pending);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT /api/admin/approve/:id
// @desc    Approve a resource
// @access  Private (Admin)
router.put('/approve/:id', auth, admin, async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ msg: 'Resource not found' });
    }

    resource.approved = true;
    await resource.save();

    res.json(resource);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/admin/reject/:id
// @desc    Reject (delete) a resource
// @access  Private (Admin)
router.delete('/reject/:id', auth, admin, async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return res.status(404).json({ msg: 'Resource not found' });
    }

    // Delete the file from the filesystem
    const filePath = path.join(__dirname, '..', resource.fileUrl);
    fs.unlink(filePath, (err) => {
      if (err) console.error("Error deleting file on rejection:", err);
    });

    await resource.deleteOne();

    res.json({ msg: 'Resource rejected and removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/admin/invite
// @desc    Invite a user to become a teacher or admin
// @access  Private (Admin)
router.post('/invite', auth, admin, async (req, res) => {
  const { email, role } = req.body;

  if (!email || !role) {
    return res.status(400).json({ msg: 'Please provide an email and a role.' });
  }

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ msg: 'A user with this email already exists.' });
    }

    // Create invitation token
    const invitationToken = crypto.randomBytes(20).toString('hex');
    const expires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    // Upsert invitation (create new or update existing for the same email)
    await Invitation.findOneAndUpdate(
      { email },
      { token: invitationToken, role, expires },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Send invitation email
    const registrationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/register?invitation=${invitationToken}`;
    const message = `You have been invited to join the College Resource Portal as a ${role}. Please click the link below to register:\n\n${registrationUrl}\n\nThis link will expire in 24 hours.`;

    await sendEmail({
      email: email,
      subject: `You're invited to be a ${role}!`,
      message,
    });

    res.status(200).json({ success: true, msg: `Invitation sent to ${email}.` });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
