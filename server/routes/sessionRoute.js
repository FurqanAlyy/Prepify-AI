const express = require('express');
const {
  createSession,
  getSessions,
  getSessionById,
  deleteSession,
} = require('../controllers/sessionController');
const { analyzeSession } = require('../controllers/matchController');
const { atsAnalyzeSession } = require('../controllers/atsController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

// All session routes require authentication
router.use(protect);

router.post('/', upload.single('resume'), createSession);
router.get('/', getSessions);
router.get('/:id', getSessionById);
router.delete('/:id', deleteSession);
router.post('/:id/analyze', analyzeSession);
router.post('/:id/ats-analyze', atsAnalyzeSession);

module.exports = router;
