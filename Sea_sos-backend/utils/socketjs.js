const { Server } = require("socket.io");

// Crée une instance Socket.IO avec CORS configuré
const io = new Server({
  cors: {
    origin: ["http://localhost:3000"], // autoriser ton frontend React
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

// Fonction pour émettre des événements depuis n'importe quel module
const Socket = {
  emit: (event, data) => {
    io.emit(event, data);
  }
};

// Événement de connexion
io.on("connection", (socket) => {
  console.log(`✅ User connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`❌ User disconnected: ${socket.id}`);
  });
  // Exemple pour tester
  socket.emit("message", "Bienvenue sur le chat !");
});

module.exports = { io, Socket };

