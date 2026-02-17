import { toast } from "react-toastify";

const MESSAGES_BY_STATUS = {
  NEW: "Nouvelle urgence detectee",
  UPDATED: "Urgence mise a jour",
  IN_PROGRESS: "Urgence en cours de traitement",
  SEMI_VALIDATED: "Rapport inspecteur recu",
  COMPLETED: "Urgence cloturee",
};

const TOAST_BY_STATUS = {
  NEW: toast.error,
  UPDATED: toast.info,
  IN_PROGRESS: toast.warning,
  SEMI_VALIDATED: toast.info,
  COMPLETED: toast.success,
};

const normalizeUrgenceStatus = (payload) => {
  if (!payload || typeof payload !== "object") return "UNKNOWN";
  const rawStatus = payload.status || payload.type;
  const status = typeof rawStatus === "string" ? rawStatus.toUpperCase() : "UNKNOWN";
  return status;
};

export const showUrgenceToast = (urgencePayload) => {
  const status = normalizeUrgenceStatus(urgencePayload);

  const notify = TOAST_BY_STATUS[status] || toast.info;
  const message = MESSAGES_BY_STATUS[status] || `Urgence mise a jour (${status})`;

  notify(message);
};
