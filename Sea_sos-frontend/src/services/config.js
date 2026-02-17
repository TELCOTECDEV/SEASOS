const trimTrailingSlash = (value) => String(value || "").replace(/\/+$/, "");

const apiBaseUrl = trimTrailingSlash(
  process.env.REACT_APP_API_BASE_URL || "http://localhost:5000"
);

const socketBaseUrl = trimTrailingSlash(
  process.env.REACT_APP_SOCKET_URL || apiBaseUrl
);

const globalConfig = {
  BACKEND_URL: apiBaseUrl,
  SOCKET_URL: socketBaseUrl,
};

export default globalConfig;
  
