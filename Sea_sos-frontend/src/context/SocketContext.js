// src/context/SocketContext.js
import { createContext, useContext, useEffect, useState } from "react";
import SocketService from "../services/socket.service";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const s = SocketService.connect();
    setSocket(s);

    return () => {
      SocketService.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
