export function timeAgo(date) {
  if (!date) return "—";

  const time = new Date(date).getTime();
  if (isNaN(time)) return "—";

  const diff = Math.floor((Date.now() - time) / 1000);

  if (diff < 60) return "à l’instant";
  if (diff < 3600) return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h`;

  return `${Math.floor(diff / 86400)} j`;
}
