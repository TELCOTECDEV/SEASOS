import { timeAgo } from "../../utilities/timeAgo";
import { useNavigate } from "react-router-dom";
import { NotificationService } from "services/notification.service";
import "./notification.css";

const TYPE_LABEL_BY_VALUE = {
  MEDICAL: "Medical",
  FIRE: "Fire",
  RESCUE: "Rescue",
  OTHER: "Other",
};

const TYPE_SYMBOL_BY_VALUE = {
  MEDICAL: "M",
  FIRE: "F",
  RESCUE: "R",
  OTHER: "O",
};

const STATUS_LABEL_BY_VALUE = {
  NEW: "Nouveau",
  UPDATED: "Mis a jour",
  IN_PROGRESS: "En cours",
  SEMI_VALIDATED: "Semi valide",
  COMPLETED: "Cloture",
};

const normalizeStatus = (notification) => {
  const raw = notification?.urgence?.status || notification?.type || "UPDATED";
  return String(raw || "UPDATED").trim().toUpperCase();
};

const normalizeType = (notification) => {
  const raw = notification?.urgence?.type || "OTHER";
  const type = String(raw || "OTHER").trim().toUpperCase();
  return TYPE_LABEL_BY_VALUE[type] ? type : "OTHER";
};

const toClassToken = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_");

export default function NotificationItem({ notification, onRead, onClose }) {
  const navigate = useNavigate();

  const status = normalizeStatus(notification);
  const urgenceType = normalizeType(notification);
  const urgenceId = notification?.urgence?._id || null;
  const zone = notification?.urgence?.zone || null;
  const statusClass = `status-${toClassToken(status)}`;
  const typeClass = `type-${toClassToken(urgenceType)}`;
  const symbol = TYPE_SYMBOL_BY_VALUE[urgenceType] || "O";
  const statusLabel = STATUS_LABEL_BY_VALUE[status] || status;
  const typeLabel = TYPE_LABEL_BY_VALUE[urgenceType] || "Other";
  const timestamp = notification?.updatedAt || notification?.createdAt;

  const handleClick = async () => {
    try {
      await NotificationService.markNotificationAsRead(notification._id);
      onRead?.();
    } catch (err) {
      console.error("markNotificationAsRead:", err);
    } finally {
      onClose?.();
    }

    if (urgenceId) {
      navigate(`/map?id=${encodeURIComponent(String(urgenceId))}`, {
        state: { selectedEmergencyId: urgenceId },
      });
    }
  };

  return (
    <button
      type="button"
      className={`notif-item ${statusClass} ${typeClass} ${
        notification?.isRead ? "read" : "unread"
      }`}
      onClick={handleClick}
    >
      <span className={`notif-icon ${statusClass}`}>{symbol}</span>

      <span className="notif-main">
        <span className="notif-row">
          <span className="notif-title">
            {notification?.title || `Urgence ${typeLabel}`}
          </span>
          <span className={`notif-status-chip ${statusClass}`}>{statusLabel}</span>
        </span>

        <span className="notif-row notif-row-tags">
          <span className={`notif-type-chip ${typeClass}`}>{typeLabel}</span>
          {zone && <span className="notif-zone-chip">{zone}</span>}
        </span>

        <span className="notif-meta">{timeAgo(timestamp)}</span>
      </span>
    </button>
  );
}
