const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/AuthMiddleware');
const tripController = require('../modules/trip/tripController');

router.post(
  '/start',
  authenticate,
  authorize(['OWNER', 'ADMIN', 'AGENT']),
  tripController.startTrip
);

router.get(
  '/active',
  authenticate,
  authorize(['OWNER', 'ADMIN', 'AGENT']),
  tripController.getMyActiveTrip
);

router.patch(
  '/:id/end',
  authenticate,
  authorize(['OWNER', 'ADMIN', 'AGENT']),
  tripController.endTrip
);

module.exports = router;
