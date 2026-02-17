import { useEffect, useMemo, useRef, useState } from "react";
import { Bell } from "lucide-react";
import NotificationItem from "./notification.item";
import { NotificationService } from "services/notification.service";
import "./notification.css";

const getNotificationTimestamp = (notification) => {
  const value = notification?.updatedAt || notification?.createdAt || 0;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
};

const reduceToLatestByUrgence = (items) => {
  const sorted = [...(Array.isArray(items) ? items : [])].sort(
    (a, b) => getNotificationTimestamp(b) - getNotificationTimestamp(a)
  );

  const seenUrgence = new Set();
  const reduced = [];

  for (const notification of sorted) {
    const urgenceId = notification?.urgence?._id;
    if (notification?.category === "URGENCE" && urgenceId) {
      const key = String(urgenceId);
      if (seenUrgence.has(key)) continue;
      seenUrgence.add(key);
    }
    reduced.push(notification);
  }

  return reduced;
};

const NotificationBell = () => {
  const rootRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const data = await NotificationService.getAllNotifications({
        includeRead: true,
        limit: 150,
      });
      setNotifications(reduceToLatestByUrgence(data));
    } catch (err) {
      console.error("fetchNotifications:", err);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const refresh = () => fetchNotifications();
    window.addEventListener("notifications:refresh", refresh);
    return () => {
      window.removeEventListener("notifications:refresh", refresh);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification?.isRead).length,
    [notifications]
  );

  return (
    <div className="notification-bell" ref={rootRef}>
      <button
        type="button"
        className="bell-btn"
        onClick={() => setOpen((prev) => !prev)}
        title="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notification-dropdown">
          <div className="notif-header">
            <span className="notif-title-main">Notifications urgences</span>
            <span className="notif-counter">{notifications.length}</span>
          </div>

          <div className="notif-body">
            {loading ? (
              <div className="notif-empty">Chargement...</div>
            ) : notifications.length === 0 ? (
              <div className="notif-empty">Aucune notification</div>
            ) : (
              notifications.map((notification) => (
                <NotificationItem
                  key={notification._id}
                  notification={notification}
                  onRead={fetchNotifications}
                  onClose={() => setOpen(false)}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
