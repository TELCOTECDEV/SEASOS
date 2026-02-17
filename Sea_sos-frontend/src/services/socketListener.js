import { useEffect } from "react";
import SocketService from "./socket.service";
import { showUrgenceToast } from "../components/notification/notificationToast";

const playSound = () => {
  const audio = new Audio("/sounds/notification.sound.mp3");
  audio.play().catch(() => {});
};

const normalizeUrgencePayload = (payload, fallbackStatus) => {
  if (payload && typeof payload === "object") return payload;
  return {
    _id: payload || null,
    status: fallbackStatus,
  };
};

export default function SocketListener({
  onNewUrgence,
  onUpdateUrgence,
  onCloseUrgence,
}) {
  useEffect(() => {
    SocketService.connect();

    const processUrgenceEvent = (payload, fallbackStatus, callback) => {
      const urgence = normalizeUrgencePayload(payload, fallbackStatus);
      showUrgenceToast(urgence);
      playSound();
      window.dispatchEvent(new Event("notifications:refresh"));
      callback?.(urgence);
    };

    const handleNewUrgence = (payload) => {
      processUrgenceEvent(payload, "NEW", onNewUrgence);
    };

    const handleUpdateUrgence = (payload) => {
      processUrgenceEvent(payload, "UPDATED", onUpdateUrgence);
    };

    const handleCloseUrgence = (payload) => {
      processUrgenceEvent(payload, "COMPLETED", onCloseUrgence);
    };

    const events = {
      "urgence:new": handleNewUrgence,
      "urgence:updated": handleUpdateUrgence,
      "urgence:completed": handleCloseUrgence,
    };

    Object.entries(events).forEach(([event, handler]) => {
      SocketService.on(event, handler);
    });

    return () => {
      Object.entries(events).forEach(([event, handler]) => {
        SocketService.off(event, handler);
      });
    };
  }, [onCloseUrgence, onNewUrgence, onUpdateUrgence]);

  return null;
}
