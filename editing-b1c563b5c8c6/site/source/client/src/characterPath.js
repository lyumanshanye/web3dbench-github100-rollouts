export const MOVEMENT_SPEED = 2.0;
export const WAYPOINT_EPSILON = 1e-6;
export const FIXED_SUBSTEP = 1 / 60;

const directionTo = (position, target) => {
  const dx = target[0] - position[0];
  const dy = target[1] - position[1];
  return { dx, dy, distance: Math.hypot(dx, dy) };
};

export const normalizePath = (path) =>
  Array.isArray(path)
    ? path
        .filter(
          (point) =>
            Array.isArray(point) &&
            point.length >= 2 &&
            Number.isFinite(point[0]) &&
            Number.isFinite(point[1])
        )
        .map((point) => [point[0], point[1]])
    : [];

export const createCharacterState = (character) => {
  const [gx, gy] = character.position || [0, 0];
  return {
    id: String(character.id),
    position: [gx, gy],
    path: normalizePath(character.path),
    pathIndex: character.pathIndex ?? 0,
    yaw: Number.isFinite(character.yaw) ? character.yaw : 0,
  };
};

export const advanceCharacter = (state, delta) => {
  const travel = Math.max(0, Number(delta) || 0) * MOVEMENT_SPEED;
  if (
    travel === 0 ||
    state.pathIndex >= state.path.length ||
    state.path.length === 0
  ) {
    return state;
  }

  let position = [...state.position];
  let pathIndex = state.pathIndex;
  let yaw = state.yaw;
  let remaining = travel;

  while (pathIndex < state.path.length) {
    const target = state.path[pathIndex];
    const { dx, dy, distance } = directionTo(position, target);

    if (distance <= WAYPOINT_EPSILON) {
      position = [target[0], target[1]];
      pathIndex += 1;
      remaining -= distance;
      continue;
    }

    yaw = Math.atan2(dx / distance, dy / distance);

    if (remaining < distance) {
      position = [
        position[0] + (dx / distance) * remaining,
        position[1] + (dy / distance) * remaining,
      ];
      break;
    }

    position = [target[0], target[1]];
    remaining -= distance;
    pathIndex += 1;
  }

  if (pathIndex < state.path.length) {
    const target = state.path[pathIndex];
    const { dx, dy, distance } = directionTo(position, target);
    if (distance > WAYPOINT_EPSILON) {
      yaw = Math.atan2(dx / distance, dy / distance);
    } else {
      position = [target[0], target[1]];
      pathIndex += 1;
    }
  }

  return { ...state, position, pathIndex, yaw };
};

export const characterStateSnapshot = (state) => ({
  id: state.id,
  gridPosition: [state.position[0], state.position[1]],
  pathIndex: state.pathIndex,
  pathLength: state.path.length,
  yaw: state.yaw,
  clip: state.pathIndex === state.path.length ? "Idle" : "Run",
});
