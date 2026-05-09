const express = require('express');
const {
  generateSessionQuestions,
  submitAnswer,
  getQuestions,
} = require('../controllers/questionController');
const { protect } = require('../middleware/authMiddleware');

// mergeParams lets us read :id (session ID) from the parent /api/sessions/:id path
const router = express.Router({ mergeParams: true });

router.use(protect);

// Static segment 'generate' must be defined before dynamic '/:qid'
router.post('/generate', generateSessionQuestions);
router.get('/',          getQuestions);
router.post('/:qid/answer', submitAnswer);

module.exports = router;
