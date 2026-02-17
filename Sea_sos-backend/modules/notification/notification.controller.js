const NotificationService = require("./notification.service");

class NotificationController {
    
    //get all notifications
    async getAllNotifications(req, res) {
        try {
            const data = await NotificationService.getAllNotifications({
                user: req.user || null,
                limit: req.query?.limit,
                includeRead: String(req.query?.includeRead || "true").toLowerCase() === "true",
            });
            res.status(200).json(data);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }       
    }

    //get notification by id
    async getNotificationById(req, res) {
        try {
            const data = await NotificationService.getNotificationById(req.params.id, {
                user: req.user || null,
            });
            if (!data) {
                return res.status(404).json({ error: "Notification not found" });
            }
            res.status(200).json(data);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }   
    }

    //mark notification as read
    async markNotificationAsRead(req, res) {
        try {
            const data = await NotificationService.markAsRead(req.params.id, {
                user: req.user || null,
            });
            if (!data) {
                return res.status(404).json({ error: "Notification not found" });
            }
            res.status(200).json(data);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }   
    }

    //delete notification
    async deleteNotification(req, res) {
        try {
            const deleted = await NotificationService.deleteNotif(req.params.id, {
                user: req.user || null,
            });
            if (!deleted) {
                return res.status(404).json({ error: "Notification not found" });
            }
            res.status(200).json({ message: "Notification deleted successfully" });
        } catch (error) {   
            res.status(500).json({ error: error.message });
        }   
    }   

}
module.exports = new NotificationController();
