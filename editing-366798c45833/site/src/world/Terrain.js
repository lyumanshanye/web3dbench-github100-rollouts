import * as THREE from 'three';
import { COLORS, WATER_LEVEL, MAX_HEIGHT } from '../config/gameConfig.js';

const SLOPE_SAMPLE_STEP = 0.5;
const STEEP_SLOPE_THRESHOLD = 1.0;
const SHORE_HEIGHT_OFFSET = 0.2;
const HIGH_GROUND_FRACTION = 0.7;

class Terrain {
  constructor(noiseGenerator) {
    this.noiseGenerator = noiseGenerator;
    window.__terrain = this;
    window.log_stat = () => this.getMeshStats(window.__terrainMesh);
  }

  createTerrainMesh(chunkSize, worldOffsetX, worldOffsetZ) {
    // One vertex per world unit, inclusive of both chunk edges.
    const terrainGeometry = new THREE.PlaneGeometry(
      chunkSize,
      chunkSize,
      chunkSize,
      chunkSize
    );
    terrainGeometry.rotateX(-Math.PI / 2);

    // Displace vertices and select colors from world position, height, and slope.
    const vertices = terrainGeometry.attributes.position.array;
    const colors = new Float32Array(vertices.length);
    const color = new THREE.Color();
    const shoreHeight = WATER_LEVEL * MAX_HEIGHT + SHORE_HEIGHT_OFFSET;
    const highGroundHeight = MAX_HEIGHT * HIGH_GROUND_FRACTION;

    for (let i = 0; i < vertices.length; i += 3) {
      const x = vertices[i] + worldOffsetX;
      const z = vertices[i + 2] + worldOffsetZ;
      const height = this.getHeight(x, z);
      vertices[i + 1] = height;

      if (height < shoreHeight) {
        color.setHex(COLORS.dirt);
      } else if (this.getSlope(x, z) > STEEP_SLOPE_THRESHOLD) {
        color.setHex(COLORS.stone);
      } else if (height > highGroundHeight) {
        color.setHex(COLORS.stone);
      } else {
        color.setHex(COLORS.grass);
      }

      colors[i] = color.r;
      colors[i + 1] = color.g;
      colors[i + 2] = color.b;
    }

    terrainGeometry.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(colors, 3)
    );
    terrainGeometry.computeVertexNormals();

    const terrainMaterial = new THREE.MeshLambertMaterial({
      vertexColors: true,
      flatShading: true
    });

    const terrainMesh = new THREE.Mesh(terrainGeometry, terrainMaterial);
    terrainMesh.name = 'terrain';
    window.__terrainMesh = terrainMesh;

    return terrainMesh;
  }

  getHeight(x, z) {
    return this.noiseGenerator.getTerrainNoise(x, z) * MAX_HEIGHT;
  }

  getSlope(x, z) {
    const e = SLOPE_SAMPLE_STEP;
    const sx = (this.getHeight(x + e, z) - this.getHeight(x - e, z)) / (2 * e);
    const sz = (this.getHeight(x, z + e) - this.getHeight(x, z - e)) / (2 * e);
    return Math.hypot(sx, sz);
  }

  getMeshStats(mesh = window.__terrainMesh) {
    const positions = mesh.geometry.attributes.position;
    const colors = mesh.geometry.attributes.color;
    const sourceColors = [COLORS.dirt, COLORS.grass, COLORS.stone];
    const stats = {
      vertices: positions.count,
      dirt: 0,
      grass: 0,
      stone: 0,
      minHeight: Infinity,
      maxHeight: -Infinity
    };

    for (let i = 0; i < positions.count; i++) {
      const height = positions.getY(i);
      stats.minHeight = Math.min(stats.minHeight, height);
      stats.maxHeight = Math.max(stats.maxHeight, height);
    }

    // Vertex colors are stored in Three.js's working color space, so compare
    // against the matching converted source colors rather than raw hex values.
    const color = new THREE.Color();
    const bandNames = ['dirt', 'grass', 'stone'];

    for (let i = 0; i < positions.count; i++) {
      const cr = colors.getX(i);
      const cg = colors.getY(i);
      const cb = colors.getZ(i);
      for (let j = 0; j < sourceColors.length; j++) {
        color.setHex(sourceColors[j]);
        if (Math.abs(cr - color.r) < 1e-3 &&
            Math.abs(cg - color.g) < 1e-3 &&
            Math.abs(cb - color.b) < 1e-3) {
          stats[bandNames[j]]++;
          break;
        }
      }
    }

    return stats;
  }
}

export default Terrain;
