import { getDefaultStore } from "jotai";
import { charactersAtom } from "./components/SocketManager";

const store = getDefaultStore();

export const getCharacterState = () => store.get(charactersAtom);

export const emitCharacterState = (characters) => {
  store.set(charactersAtom, characters);
};
