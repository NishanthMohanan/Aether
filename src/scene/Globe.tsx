import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, EARTH_SPIN_RAD_S } from '../config';
import { createLandDots } from '../core/landDots';
import { simulation } from '../services/simulation';

const sun = { value: new THREE.Vector3(1, 0.3, 0) };

const surface = new THREE.ShaderMaterial({
  uniforms: { sun, night: { value: new THREE.Color(COLORS.ground) }, day: { value: new THREE.Color(COLORS.ocean) } },
  vertexShader: /* glsl */ `
    varying vec3 vNormalW;
    varying vec3 vView;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      vNormalW = normalize(position);
      vView = normalize(cameraPosition - world.xyz);
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 sun, night, day;
    varying vec3 vNormalW;
    varying vec3 vView;
    void main() {
      float light = smoothstep(-0.25, 0.7, dot(vNormalW, sun));
      float rim = pow(1.0 - max(dot(vNormalW, vView), 0.0), 3.0);
      vec3 color = mix(night * 0.55, day, light);
      gl_FragColor = vec4(color + rim * vec3(0.10, 0.38, 0.48) * (0.35 + light), 1.0);
      #include <colorspace_fragment>
    }`,
});

const glow = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `
    varying vec3 vNormalV;
    varying vec3 vPosV;
    void main() {
      vNormalV = normalize(normalMatrix * normal);
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vPosV = p.xyz;
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vNormalV;
    varying vec3 vPosV;
    void main() {
      float edge = max(dot(normalize(vNormalV), normalize(vPosV)), 0.0);
      gl_FragColor = vec4(0.25, 0.72, 0.88, 1.0) * pow(edge, 3.5) * 0.9;
    }`,
});

const dots = new THREE.ShaderMaterial({
  uniforms: { sun, color: { value: new THREE.Color(COLORS.ice) }, pixels: { value: 1000 } },
  transparent: true,
  vertexShader: /* glsl */ `
    uniform vec3 sun;
    uniform float pixels;
    varying float vLight;
    void main() {
      vLight = 0.2 + 0.55 * smoothstep(-0.25, 0.6, dot(normalize(position), sun));
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * p;
      gl_PointSize = 0.0054 * pixels * projectionMatrix[1][1] / -p.z;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    varying float vLight;
    void main() {
      if (length(gl_PointCoord - 0.5) > 0.5) discard;
      gl_FragColor = vec4(color, vLight);
      #include <colorspace_fragment>
    }`,
});

export function Globe() {
  const land = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(createLandDots(), 3));
    return geometry;
  }, []);

  useFrame(({ size, viewport }) => {
    dots.uniforms.pixels.value = size.height * viewport.dpr;
    const angle = 0.6 - EARTH_SPIN_RAD_S * simulation.seconds;
    sun.value.set(Math.cos(angle), 0.35, -Math.sin(angle)).normalize();
  });

  return (
    <group>
      <mesh material={surface}>
        <sphereGeometry args={[1, 96, 64]} />
      </mesh>
      <mesh material={glow} scale={1.13}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
      <points geometry={land} material={dots} />
    </group>
  );
}
