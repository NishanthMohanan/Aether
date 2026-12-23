import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS } from '../config';
import { simulation } from '../services/simulation';

const LIFETIME_MS = 900;
const MAX_BLASTS = 80;
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const scale = new THREE.Vector3();
const color = new THREE.Color();
const base = new THREE.Color(COLORS.route);

/** Expanding rings where satellites were just lost. */
export function Blasts() {
  const mesh = useRef<THREE.InstancedMesh>(null);

  useFrame(({ camera }) => {
    const m = mesh.current;
    if (!m) return;
    const now = performance.now();
    simulation.strikes = simulation.strikes.filter((s) => now - s.at < LIFETIME_MS);
    const strikes = simulation.strikes;
    m.count = Math.min(strikes.length, MAX_BLASTS);
    for (let i = 0; i < m.count; i++) {
      const age = (now - strikes[i].at) / LIFETIME_MS;
      const size = 0.02 + 0.16 * (1 - (1 - age) ** 3);
      position.fromArray(simulation.positions, strikes[i].index * 3);
      m.setMatrixAt(i, matrix.compose(position, camera.quaternion, scale.setScalar(size)));
      m.setColorAt(i, color.copy(base).multiplyScalar((1 - age) * 2));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_BLASTS]} frustumCulled={false}>
      <ringGeometry args={[0.86, 1, 48]} />
      <meshBasicMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </instancedMesh>
  );
}
