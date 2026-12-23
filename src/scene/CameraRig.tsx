import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { cityById } from '../config';
import { toScene } from '../core/orbits';
import { useAether } from '../store/useAether';

const goal = new THREE.Vector3();
const heading = new THREE.Vector3();

/** Lets the user orbit, and turns the globe to face the route when the cities change. */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const originId = useAether((s) => s.originId);
  const destinationId = useAether((s) => s.destinationId);
  const isTurning = useRef(true);

  useEffect(() => {
    const a = cityById(originId);
    const b = cityById(destinationId);
    goal.set(...toScene(a.lat, a.lon)).add(heading.set(...toScene(b.lat, b.lon)));
    // Stay off the poles, where the controls lock up.
    goal.normalize();
    goal.y = THREE.MathUtils.clamp(goal.y, -0.8, 0.8);
    goal.normalize();
    isTurning.current = true;
  }, [originId, destinationId]);

  useFrame((_, delta) => {
    if (!isTurning.current) return;
    const distance = camera.position.length();
    heading.copy(camera.position).divideScalar(distance);
    if (heading.angleTo(goal) < 0.01) isTurning.current = false;
    heading.lerp(goal, 1 - Math.exp(-3 * Math.min(delta, 0.1))).normalize();
    camera.position.copy(heading.multiplyScalar(distance));
  });

  return (
    <OrbitControls
      enablePan={false}
      enableDamping
      minDistance={1.9}
      maxDistance={7}
      rotateSpeed={0.55}
      onStart={() => (isTurning.current = false)}
    />
  );
}
