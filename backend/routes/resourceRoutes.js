const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Resource = require('../models/resourceModel');
const mongoose = require('mongoose'); // Import mongoose for ObjectId
const auth = require('../middleware/authMiddleware');
const { check, validationResult } = require('express-validator');

// Multer storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = 'uploads/';
    // Create uploads directory if it doesn't exist
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir);
    }
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    // Keep original file name with a timestamp prefix
    const uniquePrefix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniquePrefix + '-' + file.originalname);
  }
});

// Multer file filter and limits
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png'
  ];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only documents and images are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB file size limit
  fileFilter: fileFilter
});

// @route   GET /api/resources
// @desc    Get all approved resources
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { search, subject, semester, page = 1, limit = 9 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Base aggregation pipeline
    let pipeline = [];

    // 1. $search stage (only if a search query is present)
    if (search) {
      pipeline.push({
        $search: {
          index: 'default', // Use the index name you created in Atlas
          text: {
            query: search,
            path: ['title', 'description', 'subject', 'tags'],
            fuzzy: {
              maxEdits: 1 // Allows for some typos
            }
          }
        }
      });
    }

    // 2. $match stage for all other filters
    const matchStage = { approved: true };
    if (subject) {
      matchStage.subject = { $regex: subject, $options: 'i' };
    }
    if (semester && !isNaN(parseInt(semester))) {
      matchStage.semester = parseInt(semester);
    }
    pipeline.push({ $match: matchStage });

    // 3. $facet stage to get both total count and paginated data in one query
    pipeline.push({
      $facet: {
        metadata: [{ $count: 'total' }],
        data: [
          { $sort: { createdAt: -1 } },
          { $skip: skip },
          { $limit: limitNum },
          { $lookup: { from: 'users', localField: 'uploadedBy', foreignField: '_id', as: 'uploadedBy' } },
          { $unwind: '$uploadedBy' },
          { $project: { 'uploadedBy.password': 0, 'uploadedBy.email': 0 } } // Exclude sensitive fields
        ]
      }
    });

    const results = await Resource.aggregate(pipeline);

    const resources = results[0].data;
    const total = results[0].metadata[0] ? results[0].metadata[0].total : 0;
    const totalPages = Math.ceil(total / limitNum);

    res.json({ resources, page: pageNum, totalPages, totalResources: total });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/resources/my-uploads
// @desc    Get all resources uploaded by the current user
// @access  Private
router.get('/my-uploads', auth, async (req, res) => {
  try {
    const resources = await Resource.find({ uploadedBy: req.user.id }).sort({
      createdAt: -1,
    });
    res.json(resources);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/resources/dashboard-stats
// @desc    Get stats for user dashboard
// @access  Private
router.get('/dashboard-stats', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const totalUploads = await Resource.countDocuments({ uploadedBy: userId });
    const approvedUploads = await Resource.countDocuments({ uploadedBy: userId, approved: true });
    const pendingUploads = totalUploads - approvedUploads;

    const recentUploads = await Resource.find({ uploadedBy: userId })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('title approved createdAt'); // Select only needed fields

    res.json({
      totalUploads,
      approvedUploads,
      pendingUploads,
      recentUploads,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/resources/dashboard-analytics
// @desc    Get analytics data for user dashboard charts
// @access  Private
router.get('/dashboard-analytics', auth, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    // Aggregation for top subjects
    const topSubjects = await Resource.aggregate([
      { $match: { uploadedBy: userId } },
      { $group: { _id: '$subject', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    // Aggregation for monthly uploads over the last 12 months
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const monthlyUploads = await Resource.aggregate([
      { $match: { uploadedBy: userId, createdAt: { $gte: twelveMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.json({
      topSubjects,
      monthlyUploads
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/resources/:id
// @desc    Get a single resource by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id).populate('uploadedBy', 'name');
    if (!resource) {
      return res.status(404).json({ msg: 'Resource not found' });
    }
    res.json(resource);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Resource not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/resources
// @desc    Upload a new resource
// @access  Private
router.post(
  '/',
  [
    auth,
    upload.single('file'),
    [
      check('title', 'Title is required').not().isEmpty(),
      check('subject', 'Subject is required').not().isEmpty(),
      check('semester', 'Semester must be a number between 1 and 8').isInt({ min: 1, max: 8 }),
    ]
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    try {
    const { title, description, subject, semester, tags } = req.body;

    if (!req.file) {
      return res.status(400).json({ msg: 'File is required' });
    }

    const fileUrl = `/uploads/${req.file.filename}`; // Path to access the file

    const resource = new Resource({
      title, description, subject, semester,
      fileUrl, uploadedBy: req.user.id,
      tags: tags ? tags.split(',').map(t => t.trim()) : []
    });

    await resource.save();
    res.status(201).json(resource);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT /api/resources/:id
// @desc    Update a resource's details
// @access  Private
router.put(
  '/:id',
  [
    auth,
    [
      check('title', 'Title is required').not().isEmpty(),
      check('subject', 'Subject is required').not().isEmpty(),
      check('semester', 'Semester must be a number between 1 and 8').isInt({ min: 1, max: 8 }),
    ]
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
  const { title, description, subject, semester, tags } = req.body;

  try {
    let resource = await Resource.findById(req.params.id);

    if (!resource) {
      return res.status(404).json({ msg: 'Resource not found' });
    }

    // Check if the user is the owner
    if (resource.uploadedBy.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'User not authorized' });
    }

    // Build resource object
    const resourceFields = { title, description, subject, semester };
    if (tags) {
      resourceFields.tags = tags.split(',').map(t => t.trim());
    }
    // Reset approval status on edit to require re-approval
    resourceFields.approved = false;

    resource = await Resource.findByIdAndUpdate(req.params.id, { $set: resourceFields }, { new: true });

    res.json(resource);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT /api/resources/:id/download
// @desc    Increment download count for a resource
// @access  Public
router.put('/:id/download', async (req, res) => {
  try {
    const resource = await Resource.findByIdAndUpdate(
      req.params.id,
      { $inc: { downloads: 1 } },
      { new: true }
    );

    if (!resource) {
      return res.status(404).json({ msg: 'Resource not found' });
    }

    res.json({ downloads: resource.downloads });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT /api/resources/:id/rate
// @desc    Rate a resource
// @access  Private
router.put('/:id/rate', auth, async (req, res) => {
  const { rating } = req.body;
  const userId = req.user.id;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ msg: 'Please provide a rating between 1 and 5.' });
  }

  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return res.status(404).json({ msg: 'Resource not found' });
    }

    const existingRatingIndex = resource.ratings.findIndex(
      (r) => r.userId.toString() === userId
    );

    if (existingRatingIndex > -1) {
      // Update existing rating
      resource.ratings[existingRatingIndex].rating = rating;
    } else {
      // Add new rating
      resource.ratings.push({ userId, rating });
    }

    // Recalculate average rating
    const total = resource.ratings.reduce((acc, item) => item.rating + acc, 0);
    resource.averageRating = total / resource.ratings.length;

    await resource.save();
    res.json(resource);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/resources/:id
// @desc    Delete a resource
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return res.status(404).json({ msg: 'Resource not found' });
    }

    // Check if the user is the owner or an admin
    if (resource.uploadedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ msg: 'User not authorized' });
    }

    // Delete the file from the filesystem
    const filePath = path.join(__dirname, '..', resource.fileUrl);
    fs.unlink(filePath, (err) => {
      if (err) console.error("Error deleting file:", err);
    });

    await resource.deleteOne();

    res.json({ msg: 'Resource removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
