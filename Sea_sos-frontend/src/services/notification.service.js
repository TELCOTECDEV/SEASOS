import apiClient from "../axios";

export const NotificationService = {
        getAllNotifications:({ includeRead = true, limit = 100 } = {}) =>
          apiClient
            .get(`/api/notifications`, { params: { includeRead, limit } })
            .then((res) => res.data),
        markNotificationAsRead:(id) =>
          apiClient.patch(`/api/notifications/${id}/read`, {}),
        deleteNotification:(id) =>
          apiClient.delete(`/api/notifications/${id}`),
    };
export default NotificationService;
