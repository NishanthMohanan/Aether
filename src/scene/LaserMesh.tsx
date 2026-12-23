import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS } from '../config';
import { simulation } from '../services/simulation';

const MAX_LINKS = 2048;

/** Every laser link in the constellation, drawn in a single call. */
export function LaserMesh() {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const attribute = new THREE.BufferAttribute(new Float32Array(MAX_LINKS * 6), 3);
    attribute.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', attribute);
    return g;
  }, []);

  useFrame(() => {
    const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;
    const out = attribute.array as Float32Array;
    const { links, positions } = simulation;
    const count = Math.min(links.length, MAX_LINKS * 2);
    for (let i = 0; i < count; i++) {
      const s = links[i] * 3;
      out[i * 3] = positions[s];
      out[i * 3 + 1] = positions[s + 1];
      out[i * 3 + 2] = positions[s + 2];
    }
    geometry.setDrawRange(0, count);
    attribute.needsUpdate = true;
  });

  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial color={COLORS.mesh} transparent opacity={0.2} depthWrite={false} />
    </lineSegments>
  );
}
