import { io } from "socket.io-client";
import globalConfig from "./config";

class SocketService {
  socket = null;
  _lastToken = null;

  connect() {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token") || "";

    if (!token) {
      this.disconnect();
      return null;
    }

    // Reconnect if token changed (login/logout switch)
    if (this.socket && this._lastToken === token) return this.socket;
    if (this.socket && this._lastToken !== token) {
      this.socket.disconnect();
      this.socket = null;
    }
    this._lastToken = token;

    this.socket = io(globalConfig.SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      auth: {
        token,
      },
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      timeout: 10000,
    });

    this.socket.on("connect", () => {
      console.log("Socket connected:", this.socket.id);
    });

    this.socket.on("disconnect", () => {
      console.log("Socket disconnected");
    });

    this.socket.on("connect_error", (err) => {
      console.error("Socket connect_error:", err?.message || err);
    });

    this.socket.on("error", (err) => {
      console.error("Socket error:", err?.message || err);
    });

    return this.socket;
  }

  on(event, callback) {
    this.socket?.on(event, callback);
  }

  off(event, callback) {
    this.socket?.off(event, callback);
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
    this._lastToken = null;
  }
}

const socketService = new SocketService();
export default socketService;
