import { useFrame } from "@react-three/fiber";
import {
  advanceCharacter,
  characterStateSnapshot,
  createCharacterState,
  FIXED_SUBSTEP,
  normalizePath,
} from "../characterPath";
import { getCharacters, setCharacters } from "./SocketManager";

const simulation = { autoAdvance: true };

const stepCharacter = (character, seconds) => {
  const next = advanceCharacter(createCharacterState(character), seconds);
  return {
    ...character,
    position: next.position,
    path: next.path,
    pathIndex: next.pathIndex,
    yaw: Number.isFinite(next.yaw) ? next.yaw : 0,
  };
};

const stepCharacters = (characters, seconds) =>
  characters.map((character) => stepCharacter(character, seconds));

export const advanceSimulatedTime = (characters, seconds) => {
  const totalSeconds = Math.max(0, Number(seconds) || 0);
  if (totalSeconds === 0) {
    return characters;
  }

  const totalSteps = Math.ceil(totalSeconds / FIXED_SUBSTEP - 1e-9);
  let result = characters;
  for (let step = 0; step < totalSteps; step += 1) {
    const remaining = totalSeconds - step * FIXED_SUBSTEP;
    result = stepCharacters(result, Math.min(FIXED_SUBSTEP, remaining));
  }
  return result;
};

const withCharacterStates = (characters) =>
  characters.map((character) =>
    characterStateSnapshot(createCharacterState(character))
  );

const logCharacterState = () => withCharacterStates(getCharacters());

const installDebugApi = () => {
  window.setCharacterPath = (id, path) => {
    const nextPath = normalizePath(path);
    const next = getCharacters().map((character) =>
      String(character.id) === String(id)
        ? { ...character, path: nextPath, pathIndex: 0 }
        : character
    );
    setCharacters(next);
  };
  window.setAutoAdvance = (enabled) => {
    simulation.autoAdvance = Boolean(enabled);
  };
  window.advanceSimulation = (seconds) => {
    const next = advanceSimulatedTime(getCharacters(), seconds);
    setCharacters(next);
    return withCharacterStates(next);
  };
  window.logCharacterState = logCharacterState;
};

export const CharacterSimulation = () => {
  useFrame((_state, delta) => {
    const safeDelta = Math.min(Math.max(Number(delta) || 0, 0), 0.25);
    if (simulation.autoAdvance) {
      setCharacters(advanceSimulatedTime(getCharacters(), safeDelta));
    }

  });

  return null;
};

installDebugApi();
