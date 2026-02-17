const cookie = require("cookie");
const jwt = require("jsonwebtoken");

module.exports = (socket, next) => {
  try {
    const cookies = socket.handshake.headers.cookie || "";
    const parsed = cookies ? cookie.parse(cookies) : {};

    const authToken =
      socket.handshake.auth?.token ||
      socket.handshake.auth?.accessToken ||
      null;

    const authHeader =
      socket.handshake.headers.authorization ||
      socket.handshake.headers.Authorization ||
      "";
    const bearerToken =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;

    const token = parsed.token || authToken || bearerToken;
    if (!token) return next(new Error("Authentication error"));

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = payload;
    next();
  } catch (err) {
    next(new Error("Authentication error"));
  }
};

