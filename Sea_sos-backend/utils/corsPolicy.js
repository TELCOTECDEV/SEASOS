const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://10.0.2.2",
];

const DEFAULT_ALLOWED_REGEXES = [
  /^http:\/\/localhost:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
];

const NGROK_REGEX = /^https:\/\/[a-z0-9-]+\.ngrok-free\.(app|dev)$/i;

const parseExtraOrigins = () =>
  String(process.env.CORS_ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const ALLOW_NGROK = String(process.env.CORS_ALLOW_NGROK || "").toLowerCase() === "true";
const ALLOWED_ORIGINS = new Set([...DEFAULT_ALLOWED_ORIGINS, ...parseExtraOrigins()]);

function isOriginAllowed(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (DEFAULT_ALLOWED_REGEXES.some((regex) => regex.test(origin))) return true;
  if (ALLOW_NGROK && NGROK_REGEX.test(origin)) return true;
  return false;
}

function listAllowedOrigins() {
  return Array.from(ALLOWED_ORIGINS);
}

module.exports = {
  isOriginAllowed,
  listAllowedOrigins,
};
