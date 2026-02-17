import React from "react";
import "./notification.css";

export default function NotificationFilter({ value, onChange }) {
  return (
    <div className="notif-filters">
      {["NEW", "UPDATED", "COMPLETED"].map(f => (
        <button
          key={f}
          className={value === f ? "active" : ""}
          onClick={() => onChange(f)}
        >
          {f}
        </button>
      ))}
    </div>
  );
}
