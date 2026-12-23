'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BoxGeometry,
  Color,
  MathUtils,
  SRGBColorSpace,
  TextureLoader,
  type Group,
  type PointLight,
  type Texture,
} from 'three';
import type { CrateSleeve } from './crate';

const SIZE = 2;
const THICK = 0.03;
/** Sleeves further than this from the front are not drawn. */
const BEHIND = 9;
const FALLEN = 2.6;
const HEIGHT = 3.35;

type SceneProps = {
  /** Lit by the window rather than by a lamp. */
  day: boolean;
  sleeves: CrateSleeve[];
  index: number;
  onPick: (index: number) => void;
  onReady: () => void;
};

const NIGHT = {
  room: '#090909',
  floor: '#1a1917',
  card: '#a8a297',
  ambient: 0.5,
  lamp: 150,
  fill: 0.7,
  glow: 7,
  fog: [7.4, 11.5],
} as const;
const DAY = {
  room: '#eceded',
  floor: '#dfe0df',
  card: '#f4f3ef',
  ambient: 1.5,
  lamp: 110,
  fill: 1.1,
  glow: 2.5,
  fog: [7.6, 11],
} as const;

export default function CrateScene(props: SceneProps) {
  const light = props.day ? DAY : NIGHT;
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.75]}
      shadows="percentage"
      camera={{ fov: 30, position: [0, HEIGHT, 6.6], near: 0.1, far: 30 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-hidden
    >
      <color attach="background" args={[light.room]} />
      <fog attach="fog" args={[light.room, ...light.fog]} />
      <Crate {...props} />
    </Canvas>
  );
}

/** The average colour of a sleeve, which becomes the colour of the light on the floor. */
function averageColour(texture: Texture): Color {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  try {
    pen?.drawImage(texture.image as CanvasImageSource, 0, 0, 1, 1);
    const [r = 128, g = 128, b = 128] = pen?.getImageData(0, 0, 1, 1).data ?? [];
    const colour = new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
    const hsl = { h: 0, s: 0, l: 0 };
    colour.getHSL(hsl);
    return colour.setHSL(hsl.h, Math.min(1, hsl.s * 1.4), Math.max(0.45, hsl.l));
  } catch {
    return new Color('#ece1c8');
  }
}

function Crate({ sleeves, index, onPick, onReady, day }: SceneProps) {
  const light = day ? DAY : NIGHT;
  const invalidate = useThree((state) => state.invalidate);
  const size = useThree((state) => state.size);
  const at = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const groups = useRef<(Group | null)[]>([]);
  const glow = useRef<PointLight>(null);
  const [textures, setTextures] = useState<(Texture | null)[]>(() => sleeves.map(() => null));
  const colours = useMemo(
    () => textures.map((texture) => (texture ? averageColour(texture) : null)),
    [textures],
  );

  useEffect(() => {
    let live = true;
    const loader = new TextureLoader().setCrossOrigin('anonymous');
    const load = (url: string) =>
      loader.loadAsync(url).then((texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 8;
        return texture;
      });
    let settled = 0;
    sleeves.forEach((sleeve, i) => {
      void load(sleeve.src)
        .catch(() => load(sleeve.fallback))
        .catch(() => null)
        .then((texture) => {
          if (!live) return texture?.dispose();
          setTextures((all) => all.map((old, j) => (j === i ? texture : old)));
          settled += 1;
          if (settled === Math.min(4, sleeves.length)) onReady();
        });
    });
    return () => {
      live = false;
    };
  }, [sleeves, onReady]);

  useEffect(() => () => textures.forEach((texture) => texture?.dispose()), [textures]);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      pointer.current = {
        x: event.clientX / innerWidth - 0.5,
        y: event.clientY / innerHeight - 0.5,
      };
      invalidate();
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [invalidate]);

  useEffect(() => invalidate(), [index, textures, size, day, invalidate]);

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 20);
    at.current = MathUtils.damp(at.current, index, 5.5, delta);
    let moving = Math.abs(at.current - index) > 0.0008;

    groups.current.forEach((group, i) => {
      if (!group) return;
      const d = i - at.current;
      group.visible = d < BEHIND && d > -FALLEN;
      const back = Math.max(0, d);
      const fallen = MathUtils.clamp(-d, 0, 1);
      const eased = fallen * fallen * (3 - 2 * fallen);
      const gone = Math.max(0, -d - 1);
      group.rotation.x = -0.16 - Math.min(back, 7) * 0.012 + eased * 1.68;
      group.rotation.z = Math.sin(i * 12.9898) * 0.012;
      group.position.set(
        Math.sin(i * 78.233) * 0.04,
        0.02 + eased * 0.03,
        -back * 0.42 + eased * 0.12 + gone * 1.6,
      );
    });

    const wide = size.width / size.height > 1.05;
    const x = pointer.current.x * 0.8;
    const y = HEIGHT - pointer.current.y * 0.45;
    camera.position.x = MathUtils.damp(camera.position.x, x, 3, delta);
    camera.position.y = MathUtils.damp(camera.position.y, y, 3, delta);
    camera.position.z = wide ? 7.35 : 7.8;
    camera.lookAt(0, wide ? 0.62 : 0.72, 0);
    moving ||= Math.abs(camera.position.x - x) + Math.abs(camera.position.y - y) > 0.002;

    const colour = colours[Math.round(MathUtils.clamp(at.current, 0, sleeves.length - 1))];
    if (glow.current && colour) {
      glow.current.color.lerp(colour, 1 - Math.exp(-4 * delta));
      moving ||=
        Math.abs(glow.current.color.r - colour.r) + Math.abs(glow.current.color.g - colour.g) >
        0.01;
    }
    if (moving) invalidate();
  });

  return (
    <>
      <ambientLight intensity={light.ambient} />
      <spotLight
        position={[-2.6, 5.2, 4.2]}
        angle={0.5}
        penumbra={0.9}
        intensity={light.lamp}
        color="#fff4e2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
      />
      <directionalLight position={[3, 2.5, 5]} intensity={light.fill} color="#dfe8ff" />
      <pointLight
        ref={glow}
        position={[0, 0.9, 2.1]}
        intensity={light.glow}
        distance={7}
        color="#ece1c8"
      />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color={light.floor} roughness={0.72} metalness={0.1} />
      </mesh>
      {sleeves.map((sleeve, i) => (
        <group
          key={sleeve.id}
          ref={(node) => {
            groups.current[i] = node;
          }}
        >
          <SleeveMesh card={light.card} texture={textures[i] ?? null} onClick={() => onPick(i)} />
        </group>
      ))}
    </>
  );
}

const geometry = new BoxGeometry(SIZE, SIZE, THICK);

function SleeveMesh({
  card,
  texture,
  onClick,
}: {
  card: string;
  texture: Texture | null;
  onClick: () => void;
}) {
  return (
    <mesh
      geometry={geometry}
      position-y={SIZE / 2}
      castShadow
      receiveShadow
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      {[0, 1, 2, 3].map((side) => (
        <meshStandardMaterial key={side} attach={`material-${side}`} color={card} roughness={0.9} />
      ))}
      <meshStandardMaterial
        key={texture?.uuid ?? 'blank'}
        attach="material-4"
        map={texture}
        color={texture ? '#ffffff' : '#2a2a2a'}
        emissive={texture ? '#ffffff' : '#000000'}
        emissiveMap={texture}
        emissiveIntensity={0.22}
        roughness={0.6}
      />
      <meshStandardMaterial
        key={`${texture?.uuid ?? 'blank'}-back`}
        attach="material-5"
        map={texture}
        color={texture ? '#4b4843' : '#24221f'}
        roughness={0.85}
      />
    </mesh>
  );
}
