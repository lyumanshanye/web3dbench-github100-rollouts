import { Grid, OrbitControls, useCursor } from "@react-three/drei";

import { useThree } from "@react-three/fiber";
import { useAtom } from "jotai";
import { useEffect, useRef, useState } from "react";
import { useGrid } from "../hooks/useGrid";
import { AnimatedWoman } from "./AnimatedWoman";
import { CharacterSimulation } from "./CharacterSimulation";
import { Item } from "./Item";
import {
  charactersAtom,
  connectSocket,
  mapAtom,
  OFFLINE_MAP,
  setCharacters,
  socket,
  userAtom,
} from "./SocketManager";
import { buildModeAtom, draggedItemAtom, draggedItemRotationAtom } from "./UI";

const useSocketReconnect = () => {
  const [, rerender] = useState(0);
  useEffect(() => {
    const update = () => rerender((value) => value + 1);
    connectSocket();
    socket.on("connect", update);
    socket.on("disconnect", update);
    return () => {
      socket.off("connect", update);
      socket.off("disconnect", update);
    };
  }, []);
};

export const Experience = () => {
  useSocketReconnect();
  const [buildMode, setBuildMode] = useAtom(buildModeAtom);
  const [characters] = useAtom(charactersAtom);
  const [mapData] = useAtom(mapAtom);
  const map = mapData || OFFLINE_MAP;
  const [items, setItems] = useState(() => mapData?.items || OFFLINE_MAP.items);
  const [onFloor, setOnFloor] = useState(false);
  useCursor(onFloor);
  const { vector3ToGrid } = useGrid();

  const scene = useThree((state) => state.scene);
  const [user] = useAtom(userAtom);
  const [draggedItem, setDraggedItem] = useAtom(draggedItemAtom);
  const [draggedItemRotation, setDraggedItemRotation] = useAtom(
    draggedItemRotationAtom
  );
  const [dragPosition, setDragPosition] = useState(null);
  const [canDrop, setCanDrop] = useState(false);

  const onPlaneClicked = (e) => {
    if (!buildMode) {
      const character = scene.getObjectByName(`character-${user}`);
      if (!character) {
        return;
      }
      const from = vector3ToGrid(character.position);
      const to = vector3ToGrid(e.point);
      if (socket.connected) {
        socket.emit("move", from, to);
      } else {
        setCharacters((prev) =>
          prev.map((entry) => {
            if (String(entry.id) === String(user)) {
              return { ...entry, path: [to], pathIndex: 0 };
            }
            return entry;
          })
        );
      }
    } else {
      if (draggedItem !== null) {
        if (canDrop) {
          setItems((prev) => {
            const newItems = [...prev];
            newItems[draggedItem].gridPosition = vector3ToGrid(e.point);
            newItems[draggedItem].rotation = draggedItemRotation;
            return newItems;
          });
        }
        setDraggedItem(null);
      }
    }
  };

  useEffect(() => {
    if (!draggedItem) {
      return;
    }
    const item = items[draggedItem];
    const width =
      item.rotation === 1 || item.rotation === 3 ? item.size[1] : item.size[0];
    const height =
      item.rotation === 1 || item.rotation === 3 ? item.size[0] : item.size[1];

    let droppable = true;

    // check if item is in bounds
    if (
      dragPosition[0] < 0 ||
      dragPosition[0] + width > map.size[0] * map.gridDivision
    ) {
      droppable = false;
    }
    if (
      dragPosition[1] < 0 ||
      dragPosition[1] + height > map.size[1] * map.gridDivision
    ) {
      droppable = false;
    }
    // check if item is not colliding with other items
    if (!item.walkable && !item.wall) {
      items.forEach((otherItem, idx) => {
        // ignore self
        if (idx === draggedItem) {
          return;
        }

        // ignore wall & floor
        if (otherItem.walkable || otherItem.wall) {
          return;
        }

        // check item overlap
        const otherWidth =
          otherItem.rotation === 1 || otherItem.rotation === 3
            ? otherItem.size[1]
            : otherItem.size[0];
        const otherHeight =
          otherItem.rotation === 1 || otherItem.rotation === 3
            ? otherItem.size[0]
            : otherItem.size[1];
        if (
          dragPosition[0] < otherItem.gridPosition[0] + otherWidth &&
          dragPosition[0] + width > otherItem.gridPosition[0] &&
          dragPosition[1] < otherItem.gridPosition[1] + otherHeight &&
          dragPosition[1] + height > otherItem.gridPosition[1]
        ) {
          droppable = false;
        }
      });
    }

    setCanDrop(droppable);
  }, [dragPosition, draggedItem, items]);
  const controls = useRef();
  const state = useThree((state) => state);

  useEffect(() => {
    setItems(map.items || []);
  }, [mapData]);

  useEffect(() => {
    if (buildMode) {
      setItems(map?.items || []);
      state.camera.position.set(8, 8, 8);
      controls.current.target.set(0, 0, 0);
    } else {
      if (socket.connected) {
        socket.emit("itemsUpdate", items);
      }
    }
  }, [buildMode]);

  return (
    <>
      <CharacterSimulation />
      <ambientLight intensity={0.7} />
      <hemisphereLight args={["#fff5e6", "#6b7280", 0.8]} />
      <directionalLight
        position={[8, 12, 6]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <OrbitControls
        ref={controls}
        minDistance={5}
        maxDistance={20}
        minPolarAngle={0}
        maxPolarAngle={Math.PI / 2}
        screenSpacePanning={false}
      />

      {(buildMode ? items : map.items).map((item, idx) => (
        <Item
          key={`${item.name}-${idx}`}
          item={item}
          onClick={() => {
            if (buildMode) {
              setDraggedItem((prev) => (prev === null ? idx : prev));
              setDraggedItemRotation(item.rotation || 0);
            }
          }}
          isDragging={draggedItem === idx}
          dragPosition={dragPosition}
          dragRotation={draggedItemRotation}
          canDrop={canDrop}
        />
      ))}
      <mesh
        rotation-x={-Math.PI / 2}
        position-y={-0.002}
        onClick={onPlaneClicked}
        onPointerEnter={() => setOnFloor(true)}
        onPointerLeave={() => setOnFloor(false)}
        onPointerMove={(e) => {
          if (!buildMode) {
            return;
          }
          const newPosition = vector3ToGrid(e.point);
          if (
            !dragPosition ||
            newPosition[0] !== dragPosition[0] ||
            newPosition[1] !== dragPosition[1]
          ) {
            setDragPosition(newPosition);
          }
        }}
        position-x={map.size[0] / 2}
        position-z={map.size[1] / 2}
      >
        <planeGeometry args={map.size} />
        <meshStandardMaterial color="#f0f0f0" />
      </mesh>
      <Grid infiniteGrid fadeDistance={50} fadeStrength={5} />
      {!buildMode &&
        characters.map((character) => (
          <AnimatedWoman
            key={character.id}
            id={character.id}
            path={character.path}
            pathIndex={character.pathIndex}
            gridPosition={character.position}
            gridDivision={map.gridDivision}
            yaw={character.yaw}
            hairColor={character.hairColor}
            topColor={character.topColor}
            bottomColor={character.bottomColor}
          />
        ))}
    </>
  );
};
