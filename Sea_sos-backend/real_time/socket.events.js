const { joinDefaultRooms } = require("./socket.rooms");

function register(socket, io) {
  // Joindre les rooms par défaut
  joinDefaultRooms(socket);

  // Déconnecté
  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
}

module.exports = { register }; 
