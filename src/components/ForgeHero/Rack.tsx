// ACT 5 — THE RACK. The four branches are not cards: they are four blades
// racked on the dark forge wall — even spacing, one consistent angle. Each
// lights at its rim on hover (ember fresnel) and reveals its label; clicking a
// blade routes to that service. A GSAP ScrollTrigger raises them into the rack
// as the section scrolls in.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Html, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { buildSwordGeometry } from './swordGeometry';
import { makeBrushedTextures } from './textures';
import { BRANCHES } from './config';
import { FORGE } from './config';

gsap.registerPlugin(ScrollTrigger);

// scroll-driven entrance progress, read in the render loop
const rackState = { reveal: 0 };

const RACK_VERTEX = /* glsl */ `
varying vec3 vN;
varying vec3 vP;
varying vec2 vUvC;
void main() {
  vUvC = uv;
  vN = normalize(normalMatrix * normal);
  vP = (modelViewMatrix * vec4(position, 1.0)).xyz;
}
`;

const RACK_FRAGMENT = /* glsl */ `
uniform float uGlow;
uniform vec3 uEmber;
uniform sampler2D uRoughMap;
varying vec3 vN;
varying vec3 vP;
varying vec2 vUvC;
void main() {
  float f = pow(1.0 - max(dot(normalize(vN), normalize(-vP)), 0.0), 2.4);
  csm_Emissive = uEmber * f * uGlow * 2.4;
  csm_Roughness = texture2D(uRoughMap, vUvC).r;
  csm_Metalness = 1.0;
}
`;

const POSITIONS_X = [-4.8, -1.6, 1.6, 4.8];

interface RackBladeProps {
  index: number;
  slug: string;
  label: string;
  sub?: string;
  hue: string;
  geometry: THREE.BufferGeometry;
  normalMap: THREE.Texture;
  roughMap: THREE.Texture;
  onSelect: (slug: string) => void;
}

function RackBlade({
  index,
  slug,
  label,
  sub,
  hue,
  geometry,
  normalMap,
  roughMap,
  onSelect,
}: RackBladeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const matRef = useRef<THREE.Material & { uniforms?: Record<string, THREE.IUniform> }>(null);
  const glowRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  const uniforms = useMemo(
    () => ({
      uGlow: { value: 0 },
      uEmber: { value: new THREE.Color(hue) },
      uRoughMap: { value: roughMap },
    }),
    [hue, roughMap],
  );

  const normalScale = useMemo(() => new THREE.Vector2(0.5, 0.5), []);
  const x = POSITIONS_X[index];

  useFrame((_, dt) => {
    const target = hovered ? 1 : 0;
    glowRef.current += (target - glowRef.current) * Math.min(1, dt * 8);
    uniforms.uGlow.value = glowRef.current;

    if (groupRef.current) {
      // staggered scroll entrance: rise + settle into the rack
      const r = THREE.MathUtils.clamp(rackState.reveal * 1.25 - index * 0.06, 0, 1);
      const eased = 1 - Math.pow(1 - r, 3);
      groupRef.current.position.y = -1.0 + eased * 1.0;
      groupRef.current.position.z = -1.4 + eased * 1.4;
      const lift = hovered ? 0.12 : 0;
      groupRef.current.position.x = x + (hovered ? Math.sign(x || 1) * 0.04 : 0);
      groupRef.current.position.y += lift;
      (groupRef.current.children[0] as THREE.Object3D).scale.setScalar(eased);
    }
  });

  return (
    <group
      ref={groupRef}
      rotation={[0.05, 0, 0.16]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(slug);
      }}
    >
      <mesh geometry={geometry} scale={0}>
        <CustomShaderMaterial
          ref={matRef as never}
          baseMaterial={THREE.MeshPhysicalMaterial}
          vertexShader={RACK_VERTEX}
          fragmentShader={RACK_FRAGMENT}
          uniforms={uniforms as unknown as Record<string, THREE.IUniform>}
          metalness={1}
          roughness={0.34}
          normalMap={normalMap}
          normalScale={normalScale}
          anisotropy={0.6}
          anisotropyRotation={Math.PI * 0.5}
          envMapIntensity={1.0}
          side={THREE.DoubleSide}
        />
      </mesh>

      <Html position={[0, -1.95, 0]} center distanceFactor={9} className="rack-label-wrap">
        <div className={`rack-label${hovered ? ' is-hot' : ''}`} style={{ ['--hue' as string]: hue }}>
          <span className="rack-label__index">{String(index + 1).padStart(2, '0')}</span>
          <span className="rack-label__name">{label}</span>
          {sub ? <span className="rack-label__sub">{sub}</span> : null}
        </div>
      </Html>
    </group>
  );
}

function RackScene() {
  const navigate = useNavigate();
  const geometry = useMemo(() => {
    const g = buildSwordGeometry({ bladeLength: 2.2 });
    g.computeBoundingBox();
    return g;
  }, []);
  const { normalMap, roughnessMap } = useMemo(() => makeBrushedTextures(192, 768), []);

  return (
    <>
      <color attach="background" args={['#000000']} />
      <fogExp2 attach="fog" args={[FORGE.fog, 0.06]} />
      <ambientLight intensity={0.06} />
      <directionalLight position={[-3, 4, 3]} intensity={1.8} color={FORGE.steelKey} />
      <directionalLight position={[3, 1, -3]} intensity={0.4} color={'#33425e'} />

      <Environment resolution={128} frames={1} background={false}>
        <Lightformer form="rect" intensity={1.4} color={FORGE.steelKey} scale={[8, 6, 1]} position={[-4, 3, -2]} rotation-y={Math.PI / 4} />
        <Lightformer form="rect" intensity={2.2} color={FORGE.ember} scale={[8, 0.6, 1]} position={[0, -3, 2]} />
      </Environment>

      <group position={[0, 0.6, 0]}>
        {BRANCHES.map((b, i) => (
          <RackBlade
            key={b.slug}
            index={i}
            slug={b.slug}
            label={b.label}
            sub={b.sub}
            hue={b.hue}
            geometry={geometry}
            normalMap={normalMap}
            roughMap={roughnessMap}
            onSelect={(slug) => navigate(`/services/${slug}`)}
          />
        ))}
      </group>

      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom intensity={1.1} luminanceThreshold={1.0} luminanceSmoothing={0.2} mipmapBlur radius={0.7} />
        <Vignette eskil={false} offset={0.3} darkness={0.95} />
      </EffectComposer>
    </>
  );
}

export interface RackProps {
  heading: string;
  low?: boolean;
}

export function Rack({ heading, low = false }: RackProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);

  // pause the canvas loop when the rack is off-screen (perf)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setActive(entries[0]?.isIntersecting ?? false),
      { rootMargin: '120px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // scroll-driven reveal
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      end: 'top 25%',
      scrub: true,
      onUpdate: (self) => {
        rackState.reveal = self.progress;
      },
    });
    return () => st.kill();
  }, []);

  return (
    <section ref={sectionRef} className="rack-section">
      <div className="rack-heading">
        <span className="rack-heading__eyebrow">FOUR BRANCHES · ONE FORGE</span>
        <h2 className="rack-heading__title">{heading}</h2>
      </div>
      <div className="rack-canvas-wrap">
        <Canvas
          frameloop={active ? 'always' : 'never'}
          dpr={low ? [1, 1.5] : [1, 2]}
          gl={{ antialias: !low, powerPreference: 'high-performance', alpha: false }}
          camera={{ position: [0, 0.3, 12], fov: 30, near: 0.1, far: 60 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.0;
          }}
        >
          <RackScene />
        </Canvas>
      </div>
    </section>
  );
}
