import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS } from '../config';
import { simulation } from '../services/simulation';
import { useAether } from '../store/useAether';

const MAX_SATELLITES = 1024;
const PICK_RADIUS_PX = 22;
const idle = new THREE.Color(COLORS.ice).multiplyScalar(0.75);
const active = new THREE.Color(COLORS.route).multiplyScalar(1.6);
const hovered = new THREE.Color('#ffffff').multiplyScalar(2);
const matrix = new THREE.Matrix4();
const point = new THREE.Vector3();
const toCamera = new THREE.Vector3();

/** Finds the satellite nearest to a screen position, ignoring those behind the Earth. */
function pick(x: number, y: number, camera: THREE.Camera, width: number, height: number): number {
  let best = -1;
  let bestDistance = PICK_RADIUS_PX;
  for (let i = 0; i < simulation.total; i++) {
    if (!simulation.alive[i]) continue;
    point.fromArray(simulation.positions, i * 3);
    toCamera.copy(camera.position).sub(point).normalize();
    const along = -point.dot(toCamera);
    const closest = Math.sqrt(Math.max(0, point.lengthSq() - along * along));
    if (along > 0 && closest < 1) continue;
    point.project(camera);
    const d = Math.hypot(((point.x + 1) / 2) * width - x, ((1 - point.y) / 2) * height - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  return best;
}

export function Satellites() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const hover = useRef(-1);
  const { gl, camera, size } = useThree();

  // Satellites are tiny and fast, so we pick by screen distance, not by ray.
  useEffect(() => {
    const canvas = gl.domElement;
    let downX = 0;
    let downY = 0;
    const locate = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return pick(e.clientX - box.left, e.clientY - box.top, camera, size.width, size.height);
    };
    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (e.buttons) return;
      hover.current = locate(e);
      canvas.style.cursor = hover.current >= 0 ? 'crosshair' : 'grab';
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const target = locate(e);
      if (target >= 0) simulation.destroy([target]);
      hover.current = -1;
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
    };
  }, [gl, camera, size]);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const { positions, alive, primary, total } = simulation;
    const onRoute = new Set(primary?.sats);
    m.count = total;
    for (let i = 0; i < total; i++) {
      const isHovered = i === hover.current;
      const scale = !alive[i] ? 0 : isHovered ? 2.6 : onRoute.has(i) ? 1.9 : 1;
      matrix.makeScale(scale, scale, scale);
      matrix.setPosition(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, isHovered ? hovered : onRoute.has(i) ? active : idle);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  const constellationId = useAether((s) => s.constellationId);
  return (
    <instancedMesh key={constellationId} ref={mesh} args={[undefined, undefined, MAX_SATELLITES]} frustumCulled={false}>
      <octahedronGeometry args={[0.0085]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}
