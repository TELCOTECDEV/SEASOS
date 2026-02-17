const express = require("express");
const router = express.Router();

const { authenticate, authorize } = require("../middlewares/AuthMiddleware");
const { getIO } = require("../real_time/socket.server");

router.get("/health", authenticate, authorize(["ADMIN", "AGENT"]), (req, res) => {
  try {
    const io = getIO();
    const namespace = io.of("/");
    const sockets = Array.from(namespace.sockets.values());

    const transportCount = sockets.reduce(
      (acc, socket) => {
        const name = socket?.conn?.transport?.name || "unknown";
        acc[name] = (acc[name] || 0) + 1;
        return acc;
      },
      {}
    );

    const roomSizes = {};
    for (const [room, members] of namespace.adapter.rooms) {
      // Ignore private room by socket id
      if (namespace.sockets.has(room)) continue;
      roomSizes[room] = members.size;
    }

    return res.status(200).json({
      ok: true,
      timestamp: new Date().toISOString(),
      connectedClients: namespace.sockets.size,
      engineClients: io.engine.clientsCount,
      transportCount,
      rooms: roomSizes,
    });
  } catch (err) {
    console.error("socket/health:", err);
    return res.status(500).json({ ok: false, message: "Erreur serveur" });
  }
});

module.exports = router;
