const SocketEmitter = require("../real_time/socket.emitter");

class UrgenceEvents {
  static async create(urgence) {
    SocketEmitter.emit("urgence:new", urgence);
    console.log("urgence est émise d'urgence Event :" , urgence)

  }
  static async update(urgence) {
    SocketEmitter.emit("urgence:updated", urgence);
    console.log("urgence est émise d'urgence Event :" , urgence)
  }

  static async complete(urgence) {
    SocketEmitter.emit("urgence:completed", urgence);
    console.log("urgence est émise d'urgence Event :" , urgence)
  }
  
}

module.exports = UrgenceEvents;
