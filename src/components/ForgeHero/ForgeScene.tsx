// The forge: an anvil-black WebGL2 scene with cinematic depth. Camera dollies in
// on the cooling blade then pulls back to the hero framing; a dark reflective
// floor grounds it; embers rise, steam quenches, god-rays stream from the ember.
// Stays predominantly black — bloom is emissive-only and the env is dark.

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

import { Blade } from './Blade';
import { Sparks } from './Sparks';
import { Embers } from './Embers';
import { Steam } from './Steam';
import { Effects } from './Effects';
import { forge } from './forgeState';
import { controls } from './controls';
import { FORGE } from './config';

const lerp = THREE.MathUtils.lerp;

// In frozen (perf-fallback) mode the canvas is on-demand; nudge a few renders so
// the final forged frame definitely paints once the GLB + envmap are ready.
function RenderOnce({ active }: { active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!active) return;
    let n = 0;
    const id = setInterval(() => {
      invalidate();
      if (++n > 12) clearInterval(id);
    }, 100);
    return () => clearInterval(id);
  }, [active, invalidate]);
  return null;
}

// Cinematic camera: dolly-in through the acts, gentle orbit, mouse parallax.
function CameraRig() {
  const camera = useThree((s) => s.camera);
  const pointer = useThree((s) => s.pointer);
  const target = useMemo(() => new THREE.Vector3(), []);
  const px = useRef(0.4);
  const py = useRef(0.9);

  useFrame((_, dt) => {
    const d = forge.camDolly;
    const cx = lerp(0.5, 0.15, d);
    const cy = lerp(1.0, 0.3, d);
    const cz = lerp(8.8, 3.7, d);
    const tx = 0;
    const ty = lerp(0.5, 0.15, d);

    // gentle orbit: rotate the (cx, cz) offset about the target on the XZ plane
    const ang = (forge.camOrbit - 0.5) * 0.5;
    const rx = tx + cx * Math.cos(ang) - cz * Math.sin(ang);
    const rz = cx * Math.sin(ang) + cz * Math.cos(ang);

    // mouse parallax (smoothed)
    const k = 1 - Math.pow(0.0015, dt);
    px.current = lerp(px.current, pointer.x * 0.5, k);
    py.current = lerp(py.current, pointer.y * 0.3, k);

    camera.position.set(rx + px.current, cy + py.current, rz);
    target.set(tx, ty, 0);
    camera.lookAt(target);
  });
  return null;
}

function EmberLight() {
  const ref = useRef<THREE.PointLight>(null);
  useFrame((state) => {
    const l = ref.current;
    if (!l) return;
    const t = state.clock.elapsedTime;
    const flicker = 0.85 + Math.sin(t * 9.0) * 0.06 + Math.sin(t * 23.0) * 0.04;
    l.intensity = (1.5 + 9.0 * forge.emberPulse) * flicker + forge.spark * 14.0;
    l.color.set(controls.emberColor);
  });
  return <pointLight ref={ref} position={[1.1, 0.1, 1.9]} distance={16} decay={2} intensity={0} />;
}

// Bright sphere that drives the god-rays (and pulses with the ember).
function GodRaysSun({ sunRef }: { sunRef: React.RefObject<THREE.Mesh | null> }) {
  useFrame(() => {
    const m = sunRef.current;
    if (!m) return;
    const s = 0.12 + 0.5 * forge.emberPulse * (1 - forge.cool * 0.7);
    m.scale.setScalar(Math.max(0.06, s));
  });
  return (
    <mesh ref={sunRef} position={[-0.2, 1.7, -1.4]}>
      <sphereGeometry args={[0.5, 24, 24]} />
      <meshBasicMaterial color={'#ffd8a8'} toneMapped={false} />
    </mesh>
  );
}

function Fog() {
  const ref = useRef<THREE.FogExp2>(null);
  useFrame(() => {
    if (ref.current) ref.current.density = controls.fogDensity;
  });
  return <fogExp2 ref={ref} attach="fog" args={[FORGE.fog, controls.fogDensity]} />;
}

export interface ForgeSceneProps {
  low?: boolean;
  frozen?: boolean;
  active?: boolean;
}

export function ForgeScene({ low = false, frozen = false, active = true }: ForgeSceneProps) {
  const frameloop = frozen ? 'demand' : active ? 'always' : 'never';
  const sunRef = useRef<THREE.Mesh>(null);
  // mount god-rays one tick after the sun mesh ref is populated
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return (
    <Canvas
      frameloop={frameloop}
      gl={{
        antialias: false,
        powerPreference: 'high-performance',
        alpha: false,
        stencil: false,
        depth: true,
      }}
      dpr={low ? [1, 1.5] : [1, 2]}
      camera={{ position: [0.5, 1.0, 8.8], fov: 34, near: 0.1, far: 80 }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        scene.background = new THREE.Color('#000000');
      }}
    >
      <RenderOnce active={frozen} />
      {!frozen && <CameraRig />}

      <color attach="background" args={['#000000']} />
      <Fog />

      <ambientLight intensity={0.05} />
      <directionalLight position={[-3.4, 4.2, 2.6]} intensity={2.6} color={FORGE.steelKey} />
      <directionalLight position={[2.5, 1.5, -3.5]} intensity={0.5} color={'#3a4a66'} />
      {/* warm under-fill from the (implied) coal bed */}
      <pointLight position={[0, -1.6, 1.2]} intensity={2.2} distance={6} decay={2} color={FORGE.ember} />
      <EmberLight />
      <GodRaysSun sunRef={sunRef} />

      {/* dark IBL: real reflections on the steel; background stays black */}
      <Environment resolution={low ? 64 : 256} frames={1} background={false}>
        <Lightformer form="rect" intensity={1.7} color={FORGE.steelKey} scale={[5, 9, 1]} position={[-4, 3, -2]} rotation-y={Math.PI / 4} />
        <Lightformer form="rect" intensity={3.4} color={FORGE.ember} scale={[0.7, 5, 1]} position={[3, 0, 1.5]} rotation-y={-Math.PI / 3} />
        <Lightformer form="rect" intensity={0.35} color={'#1a2233'} scale={[12, 12, 1]} position={[0, 5, -6]} />
      </Environment>

      {/* reflective forge floor (desktop only) */}
      {!low ? (
        <mesh rotation-x={-Math.PI / 2} position={[0, -2.35, 0]}>
          <planeGeometry args={[60, 60]} />
          <MeshReflectorMaterial
            resolution={frozen ? 256 : 512}
            blur={[400, 120]}
            mixBlur={1.2}
            mixStrength={18}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            color="#040404"
            metalness={0.85}
            roughness={0.75}
            mirror={0.35}
          />
        </mesh>
      ) : (
        <mesh rotation-x={-Math.PI / 2} position={[0, -2.35, 0]}>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#040404" metalness={0.6} roughness={0.8} />
        </mesh>
      )}

      {/* distant coal-bed glow for depth */}
      <mesh position={[0, -2.1, -3.4]} rotation-x={-Math.PI / 2.4}>
        <planeGeometry args={[7, 2.4]} />
        <meshBasicMaterial color={'#3a0e02'} toneMapped={false} transparent opacity={0.55} />
      </mesh>

      <Sparkles
        count={low ? 26 : 70}
        scale={[7, 6, 4]}
        position={[0, 0.4, 0]}
        size={low ? 1.6 : 2.2}
        speed={0.3}
        opacity={0.5}
        color={FORGE.ember}
      />
      <Embers low={low} />
      <Steam low={low} origin={[0.1, -0.5, 0.3]} />

      <Suspense fallback={null}>
        <Blade low={low} />
      </Suspense>
      <Sparks origin={[0.15, 0.7, 0.5]} low={low} />

      <Effects
        low={low}
        frozen={frozen}
        bloomIntensity={controls.bloomIntensity}
        enableHaze={!low && !frozen && controls.enableHaze}
        enableGrain={!low && !frozen && controls.enableGrain}
        sun={ready ? sunRef : undefined}
      />
    </Canvas>
  );
}
