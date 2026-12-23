import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { COLORS } from '../config';
import { simulation } from '../services/simulation';
import { useAether } from '../store/useAether';
import { Blasts } from './Blasts';
import { CameraRig } from './CameraRig';
import { Globe } from './Globe';
import { GroundStations } from './GroundStations';
import { LaserMesh } from './LaserMesh';
import { RouteBeam } from './RouteBeam';
import { Satellites } from './Satellites';

/** Moves the simulation forward once per frame, before anything is drawn. */
function Clock() {
  useFrame((_, delta) => {
    const { paused, timeScale } = useAether.getState();
    if (!paused) simulation.advance(Math.min(delta, 0.1), timeScale);
  }, -1);
  return null;
}

export function Scene() {
  const showMesh = useAether((s) => s.showMesh);

  return (
    <Canvas camera={{ position: [2.6, 1.9, 2.1], fov: 42 }} dpr={[1, 2]} gl={{ antialias: false }}>
      <color attach="background" args={[COLORS.ground]} />
      <Clock />
      <Stars radius={60} depth={30} count={1800} factor={2.4} saturation={0} fade speed={0} />
      <Globe />
      {showMesh && <LaserMesh />}
      <Satellites />
      <RouteBeam kind="standby" />
      <RouteBeam kind="primary" />
      <GroundStations />
      <Blasts />
      <CameraRig />
      <EffectComposer multisampling={4}>
        <Bloom intensity={0.7} luminanceThreshold={0.35} luminanceSmoothing={0.3} mipmapBlur />
      </EffectComposer>
    </Canvas>
  );
}
