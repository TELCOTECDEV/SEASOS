exports.joinDefaultRooms = (socket) => {
  socket.join("URG_GLOBAL");

  if (socket.user?.sub) {
    socket.join(`USER_${socket.user.sub}`);
  }

  if (socket.user?.role) {
    socket.join(`ROLE_${String(socket.user.role).toUpperCase()}`);
  }

  if (socket.user.zone) {
    socket.join(`ZONE_${socket.user.zone}`);
  }
};
