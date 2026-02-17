import { useEffect, useCallback } from "react";
import { useSocket } from "../context/SocketContext";

export default function useSocketEvents({
  onNew,
  onUpdate,
  onComplete,
}) {
  const socket = useSocket();
 
  const handleNew = useCallback(
    (data) => onNew?.(data),
    [onNew]
  );

  const handleUpdate = useCallback(
    (data) => onUpdate?.(data),
    [onUpdate]
  );

  const handleComplete = useCallback(
    (data) => onComplete?.(data),
    [onComplete]
  );

  useEffect(() => {
    if (!socket) return;

    socket.on("urgence:new", handleNew);
    socket.on("urgence:updated", handleUpdate);
    socket.on("urgence:completed", handleComplete);

    return () => {
      socket.off("urgence:new", handleNew);
      socket.off("urgence:updated", handleUpdate);
      socket.off("urgence:completed", handleComplete);
    };
  }, [socket, handleNew, handleUpdate, handleComplete]);
}

