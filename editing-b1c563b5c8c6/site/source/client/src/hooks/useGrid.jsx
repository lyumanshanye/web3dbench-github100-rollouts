import { useAtom } from "jotai";
import { mapAtom, OFFLINE_MAP } from "../components/SocketManager";

import * as THREE from "three";

export const useGrid = () => {
  const [mapData] = useAtom(mapAtom);
  const map = mapData || OFFLINE_MAP;

  const vector3ToGrid = (vector3) => {
    return [
      Math.floor(vector3.x * map.gridDivision),
      Math.floor(vector3.z * map.gridDivision),
    ];
  };

  const gridToVector3 = (gridPosition, width = 1, height = 1) => {
    return new THREE.Vector3(
      width / map.gridDivision / 2 + gridPosition[0] / map.gridDivision,
      0,
      height / map.gridDivision / 2 + gridPosition[1] / map.gridDivision
    );
  };

  return {
    vector3ToGrid,
    gridToVector3,
  };
};
