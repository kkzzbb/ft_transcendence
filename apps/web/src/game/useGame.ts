import { useCallback, useEffect, useRef, useState } from "react";
import {
  inputMessage,
  parseServerMessage,
  sandboxStateSchema,
  type SandboxInput,
  type SandboxState,
} from "@transcendence/game-protocol";
import { gameUrl } from "./gameUrl.ts";

export type Connection = "connecting" | "open" | "closed";

export interface GameSession {
  connection: Connection;
  player: number | undefined;
  state: SandboxState | undefined;
  sendInput: (input: SandboxInput) => void;
}

/** Connects to the game server for as long as the component is mounted. */
export function useGame(): GameSession {
  const socketRef = useRef<WebSocket | null>(null);
  const [connection, setConnection] = useState<Connection>("connecting");
  const [player, setPlayer] = useState<number>();
  const [state, setState] = useState<SandboxState>();

  useEffect(() => {
    const socket = new WebSocket(gameUrl(window.location));
    socketRef.current = socket;
    socket.addEventListener("open", () => {
      setConnection("open");
    });
    socket.addEventListener("close", () => {
      setConnection("closed");
    });
    socket.addEventListener("message", (event: MessageEvent<unknown>) => {
      const message = parseServerMessage(event.data);
      if (message?.type === "welcome") setPlayer(message.player);
      if (message?.type === "state") {
        const parsed = sandboxStateSchema.safeParse(message.state);
        if (parsed.success) setState(parsed.data);
      }
      if (message?.type === "error") console.warn("game server:", message.message);
    });
    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, []);

  // Stable across renders, so components can use it in effects.
  const sendInput = useCallback((input: SandboxInput) => {
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) socket.send(inputMessage(input));
  }, []);

  return { connection, player, state, sendInput };
}
