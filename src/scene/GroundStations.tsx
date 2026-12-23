import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CITIES, COLORS } from '../config';
import { toScene } from '../core/orbits';
import { useAether } from '../store/useAether';
import type { City } from '../types';

const OUTWARD = new THREE.Vector3(0, 0, 1);
const screen = new THREE.Vector3();

/** A plain HTML label that follows a point on the globe. */
function CityLabel({ name, position }: { name: string; position: THREE.Vector3 }) {
  const label = useRef<HTMLSpanElement | null>(null);
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    const element = document.createElement('span');
    element.className = 'station';
    element.textContent = name;
    gl.domElement.parentElement?.append(element);
    label.current = element;
    return () => element.remove();
  }, [gl, name]);

  useFrame(({ camera, size }) => {
    if (!label.current) return;
    // A surface point is in view only when it is on the camera's side of the horizon.
    const isFacing = position.dot(camera.position) > 1.02;
    screen.copy(position).project(camera);
    const x = ((screen.x + 1) / 2) * size.width;
    const y = ((1 - screen.y) / 2) * size.height;
    label.current.style.opacity = isFacing ? '1' : '0';
    label.current.style.transform = `translate(${x + 16}px, ${y - 12}px)`;
  });

  return null;
}

function Station({ city, selected }: { city: City; selected: boolean }) {
  const { position, rotation } = useMemo(() => {
    const p = new THREE.Vector3(...toScene(city.lat, city.lon, 1.004));
    return { position: p, rotation: new THREE.Quaternion().setFromUnitVectors(OUTWARD, p.clone().normalize()) };
  }, [city]);

  return (
    <>
      <mesh position={position} quaternion={rotation}>
        <ringGeometry args={selected ? [0.013, 0.021, 32] : [0.006, 0.01, 24]} />
        <meshBasicMaterial color={selected ? COLORS.route : COLORS.ice} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {selected && <CityLabel name={city.name} position={position} />}
    </>
  );
}

export function GroundStations() {
  const originId = useAether((s) => s.originId);
  const destinationId = useAether((s) => s.destinationId);
  return CITIES.map((city) => (
    <Station key={city.id} city={city} selected={city.id === originId || city.id === destinationId} />
  ));
}
