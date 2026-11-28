import { atom, getDefaultStore } from "jotai";
import { useEffect } from "react";
import { io } from "socket.io-client";

const configuredSocketServer = import.meta.env.VITE_SOCKET_SERVER;
const defaultSocketServer = `${window.location.protocol}//${window.location.hostname}:3001`;
export const socket = io(configuredSocketServer || defaultSocketServer, {
  autoConnect: false,
  reconnection: false,
  transports: ["websocket"],
});

let socketConnectAttempted = false;

export const connectSocket = () => {
  if (socketConnectAttempted) {
    return;
  }
  socketConnectAttempted = true;
  socket.connect();
};
export const mapAtom = atom(null);
export const userAtom = atom(null);
export const serverHelloAtom = atom(false);

const jotaiStore = getDefaultStore();
const characterStateAtom = atom({ characters: [] });
export const charactersAtom = atom(
  (get) => get(characterStateAtom).characters,
  (get, set, update) => {
    const previous = get(characterStateAtom).characters;
    const next = typeof update === "function" ? update(previous) : update;
    set(characterStateAtom, { characters: next });
  }
);

export const OFFLINE_MAP = { size: [10, 10], gridDivision: 2, items: [] };
export const OFFLINE_CHARACTER = {
  id: "local",
  position: [2, 2],
  path: [],
};
export const OFFLINE_DELAY_MS = 1500;

export const setCharacters = (update) => {
  const previous = getCharacters();
  const next = typeof update === "function" ? update(previous) : update;
  jotaiStore.set(characterStateAtom, { characters: next });
};

export const getCharacters = () => jotaiStore.get(characterStateAtom).characters;

export const reconcileCharacters = (serverCharacters) => {
  const previous = getCharacters();
  const previousById = new Map(
    previous.map((character) => [String(character.id), character])
  );
  return (Array.isArray(serverCharacters) ? serverCharacters : [])
    .filter(
      (character) =>
        character &&
        character.id !== undefined &&
        character.id !== null &&
        character.id !== "local"
    )
    .map((character) => {
      const old = previousById.get(String(character.id));
      const samePath =
        JSON.stringify(old?.path || []) ===
        JSON.stringify(character.path || []);
      const pathIndex =
        character.pathIndex ??
        (samePath ? old?.pathIndex ?? 0 : 0);
      return {
        ...character,
        pathIndex,
        yaw:
          character.yaw ??
          (samePath && pathIndex === (character.path || []).length
            ? old?.yaw ?? 0
            : 0),
      };
    });
};

const characterUpdate = (value) => {
  const previous = getCharacters();
  const shouldInsert = !previous.some(
    (character) => String(character.id) === String(value.id)
  );
  const next = previous
    .filter((character) => character.id !== "local")
    .map((character) => {
      if (String(character.id) !== String(value.id)) {
        return character;
      }
      return {
        ...value,
        pathIndex: value.pathIndex ?? 0,
        yaw: value.yaw ?? character.yaw ?? 0,
      };
    });
  if (shouldInsert) {
    next.push({
      ...value,
      pathIndex: value.pathIndex ?? 0,
      yaw: value.yaw ?? 0,
    });
  }
  return next;
};

export const SocketManager = () => {
  useEffect(() => {
    connectSocket();

    function onConnect() {
      console.log("connected");
    }
    function onDisconnect() {
      console.log("disconnected");
    }

    function onHello(value) {
      jotaiStore.set(serverHelloAtom, true);
      jotaiStore.set(mapAtom, value.map);
      jotaiStore.set(userAtom, value.id);
      setCharacters(reconcileCharacters(value.characters));
    }

    function onCharacters(value) {
      setCharacters(reconcileCharacters(value));
    }

    function onPlayerMove(value) {
      setCharacters(characterUpdate(value));
    }
    function onMapUpdate(value) {
      jotaiStore.set(mapAtom, value.map);
      setCharacters(reconcileCharacters(value.characters));
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("hello", onHello);
    socket.on("characters", onCharacters);
    socket.on("playerMove", onPlayerMove);
    socket.on("mapUpdate", onMapUpdate);

    const timeout = window.setTimeout(() => {
      if (jotaiStore.get(serverHelloAtom)) {
        return;
      }
      jotaiStore.set(serverHelloAtom, "fixture");
      jotaiStore.set(mapAtom, { ...OFFLINE_MAP, items: [] });
      jotaiStore.set(userAtom, "local");
      setCharacters([
        {
          ...OFFLINE_CHARACTER,
          position: [...OFFLINE_CHARACTER.position],
          path: [],
        },
      ]);
    }, OFFLINE_DELAY_MS);

    return () => {
      window.clearTimeout(timeout);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("hello", onHello);
      socket.off("characters", onCharacters);
      socket.off("playerMove", onPlayerMove);
      socket.off("mapUpdate", onMapUpdate);
    };
  }, []);
};
