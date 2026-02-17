var express = require('express');
var router = express.Router();
const NotificationController = require('../modules/notification/notification.controller');
const { authenticate} = require('../middlewares/AuthMiddleware');
//notification routes
router.get('/', authenticate, NotificationController.getAllNotifications);
router.get('/:id', authenticate, NotificationController.getNotificationById);
router.patch('/:id/read', authenticate, NotificationController.markNotificationAsRead);
router.delete('/:id', authenticate, NotificationController.deleteNotification);
module.exports = router;
