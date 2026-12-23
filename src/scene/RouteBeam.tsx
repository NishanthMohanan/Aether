import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, MAX_ROUTE_SEGMENTS } from '../config';
import { toScene } from '../core/orbits';
import { simulation } from '../services/simulation';

const PACKETS = 28;
const PACKET_SPEED = 0.55;
const UP = new THREE.Vector3(0, 1, 0);

const matrix = new THREE.Matrix4();
const direction = new THREE.Vector3();
const middle = new THREE.Vector3();
const turn = new THREE.Quaternion();
const scale = new THREE.Vector3();
const nodes = Array.from({ length: MAX_ROUTE_SEGMENTS + 1 }, () => new THREE.Vector3());

interface Props {
  kind: 'primary' | 'standby';
}

/** The path data takes: one thin cylinder per hop, with packets moving along it. */
export function RouteBeam({ kind }: Props) {
  const beam = useRef<THREE.InstancedMesh>(null);
  const packets = useRef<THREE.InstancedMesh>(null);
  const isPrimary = kind === 'primary';

  useFrame(({ clock }) => {
    if (!beam.current) return;
    const route = simulation[kind];
    if (!route || route.sats.length + 1 > MAX_ROUTE_SEGMENTS) {
      beam.current.count = 0;
      if (packets.current) packets.current.count = 0;
      return;
    }

    const segments = route.sats.length + 1;
    nodes[0].set(...toScene(simulation.origin.lat, simulation.origin.lon));
    route.sats.forEach((s, i) => nodes[i + 1].fromArray(simulation.positions, s * 3));
    nodes[segments].set(...toScene(simulation.destination.lat, simulation.destination.lon));

    let total = 0;
    const thickness = isPrimary ? 1 : 0.45;
    for (let i = 0; i < segments; i++) {
      direction.subVectors(nodes[i + 1], nodes[i]);
      const length = direction.length();
      total += length;
      middle.addVectors(nodes[i], nodes[i + 1]).multiplyScalar(0.5);
      turn.setFromUnitVectors(UP, direction.divideScalar(length));
      beam.current.setMatrixAt(i, matrix.compose(middle, turn, scale.set(thickness, length, thickness)));
    }
    beam.current.count = segments;
    beam.current.instanceMatrix.needsUpdate = true;

    if (!packets.current) return;
    for (let k = 0; k < PACKETS; k++) {
      let along = ((k / PACKETS) * total + clock.elapsedTime * PACKET_SPEED) % total;
      for (let i = 0; i < segments; i++) {
        const length = nodes[i].distanceTo(nodes[i + 1]);
        if (along <= length || i === segments - 1) {
          middle.lerpVectors(nodes[i], nodes[i + 1], Math.min(1, along / length));
          break;
        }
        along -= length;
      }
      packets.current.setMatrixAt(k, matrix.makeTranslation(middle));
    }
    packets.current.count = PACKETS;
    packets.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={beam} args={[undefined, undefined, MAX_ROUTE_SEGMENTS]} frustumCulled={false}>
        <cylinderGeometry args={[0.0042, 0.0042, 1, 6]} />
        <meshBasicMaterial
          color={isPrimary ? COLORS.route : COLORS.standby}
          transparent
          opacity={isPrimary ? 1 : 0.5}
          toneMapped={false}
        />
      </instancedMesh>
      {isPrimary && (
        <instancedMesh ref={packets} args={[undefined, undefined, PACKETS]} frustumCulled={false}>
          <sphereGeometry args={[0.0095, 8, 8]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </instancedMesh>
      )}
    </group>
  );
}
