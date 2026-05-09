const express = require('express');
const { getOverview, getTrends, getTopicMastery, getWeakAreas } = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/overview',       getOverview);
router.get('/trends',         getTrends);
router.get('/topic-mastery',  getTopicMastery);
router.get('/weak-areas',     getWeakAreas);

module.exports = router;
