const { getIO } = require("./socket.server");

class SocketEmitter {
  
  emit(event, payload, options = {}) {
    const io = getIO();

    if (options.zone) {
      io.to(`ZONE_${options.zone}`).emit(event, payload);
    } else {
      io.emit(event, payload);
    }
  }
}

module.exports = new SocketEmitter();
