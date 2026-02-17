import { useEffect } from "react";
import SocketService from "../../../services/socket.service";

export default function useUrgenceSocket(onRefresh) {
  useEffect(() => {
    SocketService.connect();

    const events = [
      "urgence:new",
      "urgence:updated",
      "urgence:completed",
    ];

    events.forEach(event =>
      SocketService.on(event, onRefresh)
    );

    return () => {
      events.forEach(event =>
        SocketService.off(event, onRefresh)
      );
    };
  }, [onRefresh]);
}
