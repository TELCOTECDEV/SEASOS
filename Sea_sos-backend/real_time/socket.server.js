const { Server } = require("socket.io");
const socketAuth = require("./socket.auth");
const socketEvents = require("./socket.events");
const { isOriginAllowed } = require("../utils/corsPolicy");

let io;

function initSocketServer(server) {
  io = new Server(server, {
    cors: {
      origin(origin, callback) {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Socket CORS blocked for origin: ${origin}`));
      },
      methods: ["GET", "POST"],
      credentials:true
    },
  });

  io.use(socketAuth); 

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socketEvents.register(socket, io);

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

function getIO() {
  if (!io) throw new Error("Socket.io not initialized!");
  return io;
}

module.exports = { initSocketServer, getIO };
