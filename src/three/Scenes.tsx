import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Line, OrbitControls, RoundedBox } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

/** CSS stand-in used when WebGL is unavailable — the app must never depend on 3D to work. */
function FlatTower({ verified }: { verified: number }) {
  const floors = Math.min(Math.max(verified, 1), 26)
  return (
    <div className="relative grid h-full w-full place-items-end justify-center overflow-hidden pb-6">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(300px_150px_at_50%_0%,rgba(56,225,255,0.12),transparent)]" />
      <div
        className="relative flex flex-col-reverse items-center gap-[3px]"
        style={{ transform: 'perspective(700px) rotateX(14deg)', transformStyle: 'preserve-3d' }}
      >
        {Array.from({ length: floors }).map((_, i) => {
          const t = floors <= 1 ? 0 : i / (floors - 1)
          const w = 150 - t * 62
          return (
            <div
              key={i}
              style={{
                width: w,
                height: 9,
                background: `linear-gradient(90deg, rgba(139,92,246,${0.3 + t * 0.4}), rgba(56,225,255,${0.45 + t * 0.45}))`,
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: 3,
                boxShadow: `0 0 12px rgba(56,225,255,${0.06 + t * 0.12})`,
              }}
            />
          )
        })}
        <div className="mt-2 h-[6px] w-[190px] rounded-full bg-white/10" />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Citadel */

function Floor({ y, i, total, crack }: { y: number; i: number; total: number; crack: boolean }) {
  const t = total <= 1 ? 0 : i / (total - 1)
  const color = new THREE.Color().lerpColors(new THREE.Color('#38E1FF'), new THREE.Color('#8B5CF6'), t)
  const size = 1.5 - (i / Math.max(total, 1)) * 0.42
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!ref.current) return
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.22 + i * 0.5) * 0.06 + i * 0.14
  })
  return (
    <group ref={ref} position={[0, y, 0]}>
      <RoundedBox args={[size, 0.26, size]} radius={0.045} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial
          color="#0d1424"
          metalness={0.55}
          roughness={0.35}
          emissive={color}
          emissiveIntensity={0.14}
        />
      </RoundedBox>
      <mesh position={[0, 0.135, 0]}>
        <boxGeometry args={[size * 0.96, 0.012, size * 0.96]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} />
      </mesh>
      {/* lit windows: one per floor, brighter as the tower grows */}
      <mesh position={[size * 0.3, 0.02, size * 0.3]}>
        <boxGeometry args={[0.09, 0.2, 0.09]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <pointLight color={color} intensity={0.6} distance={3} position={[0, 0.3, 0]} />
      {crack && (
        <mesh position={[size * 0.1, 0.14, -size * 0.12]} rotation={[0, 0.7, 0]}>
          <boxGeometry args={[0.02, 0.02, size * 0.7]} />
          <meshBasicMaterial color="#FB7185" transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  )
}

function Dust({ count = 260 }: { count?: number }) {
  const positions = useMemo(() => {
    const a = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = 2.4 + Math.random() * 4
      const th = Math.random() * Math.PI * 2
      a[i * 3] = Math.cos(th) * r
      a[i * 3 + 1] = (Math.random() - 0.2) * 7
      a[i * 3 + 2] = Math.sin(th) * r
    }
    return a
  }, [count])
  const ref = useRef<THREE.Points>(null)
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = s.clock.elapsedTime * 0.03
  })
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.022} color="#7fd8ff" transparent opacity={0.5} sizeAttenuation depthWrite={false} />
    </points>
  )
}

export function Citadel({
  verified,
  failures,
  height = 320,
  fill = false,
}: {
  verified: number
  failures: number
  /** fixed pixel height; ignored when `fill` is set */
  height?: number
  /** stretch to the height of its container instead of a fixed size */
  fill?: boolean
}) {
  const boxStyle = fill ? undefined : { height }
  const boxClass = fill ? 'h-full w-full' : 'w-full'
  const floors = Math.min(Math.max(verified, 1), 34)
  // hooks first — the WebGL branch only decides what gets rendered
  const crackSet = useMemo(() => {
    const s = new Set<number>()
    for (let i = 0; i < Math.min(failures, 6); i++) s.add(Math.floor((i * 7 + 3) % floors))
    return s
  }, [failures, floors])

  if (!hasWebGL()) {
    return (
      <div style={boxStyle} className={boxClass}>
        <FlatTower verified={verified} />
      </div>
    )
  }

  return (
    <div style={boxStyle} className={boxClass}>
      <Canvas dpr={[1, 1.6]} camera={{ position: [3.6, 2.6, 4.4], fov: 42 }} gl={{ antialias: true, alpha: true }}>
        <color attach="background" args={['#070a12']} />
        <fog attach="fog" args={['#070a12', 8, 18]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 8, 3]} intensity={1.1} color="#bcd8ff" />
        <pointLight position={[-4, 3, -3]} intensity={6} color="#8B5CF6" distance={14} />
        <pointLight position={[4, 1, 3]} intensity={4} color="#38E1FF" distance={12} />

        <group position={[0, -1.5, 0]}>
          {Array.from({ length: floors }).map((_, i) => (
            <Floor key={i} i={i} total={floors} y={i * 0.29} crack={crackSet.has(i)} />
          ))}
          {/* pedestal */}
          <mesh position={[0, -0.18, 0]} receiveShadow>
            <cylinderGeometry args={[1.9, 2.1, 0.16, 64]} />
            <meshStandardMaterial color="#0a1020" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.92, 2.02, 96]} />
            <meshBasicMaterial color="#38E1FF" transparent opacity={0.5} side={THREE.DoubleSide} />
          </mesh>
        </group>

        <Float speed={1.1} rotationIntensity={0.15} floatIntensity={0.25}>
          <mesh position={[0, 8.6, 0]}>
            <icosahedronGeometry args={[0.18, 1]} />
            <meshBasicMaterial color="#38E1FF" />
          </mesh>
        </Float>

        <Dust />
        <OrbitControls
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.55}
          minDistance={4}
          maxDistance={12}
          minPolarAngle={0.6}
          maxPolarAngle={1.9}
          enableDamping
          dampingFactor={0.06}
        />
      </Canvas>
    </div>
  )
}

/* ------------------------------------------------------------ Constellation */

function nodePos(i: number, total: number): [number, number, number] {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / Math.max(total, 1))
  const theta = Math.PI * (1 + Math.sqrt(5)) * i
  const r = 3.1
  return [Math.cos(theta) * Math.sin(phi) * r, Math.cos(phi) * r * 0.8, Math.sin(theta) * Math.sin(phi) * r]
}

export function Constellation({
  nodes,
  height = 300,
  fill = false,
  onPick,
}: {
  nodes: { id: string; name: string; mastery: number; tested: number }[]
  height?: number
  /** stretch to the height of its container instead of a fixed size */
  fill?: boolean
  onPick?: (id: string) => void
}) {
  const list0 = nodes.slice(0, 90)
  const boxStyle = fill ? undefined : { height }
  const boxClass = fill ? 'h-full w-full' : 'w-full'
  const list = list0
  // hooks first — the WebGL branch only decides what gets rendered
  const positions = useMemo(() => list.map((_, i) => nodePos(i, list.length)), [list.length])
  const edges = useMemo(() => {
    const out: [number, number][] = []
    for (let i = 0; i < list.length - 1; i++) out.push([i, i + 1])
    for (let i = 0; i < list.length - 1; i += 11) out.push([i, Math.min(list.length - 1, i + 3)])
    return out
  }, [list.length])

  if (!hasWebGL()) {
    return (
      <div
        style={boxStyle}
        className={`grid ${fill ? 'h-full' : ''} w-full grid-cols-8 content-center justify-items-center gap-2 overflow-hidden px-6`}
      >
        {list0.map((n) => {
          const color = n.tested === 0 ? '#3a4557' : n.mastery >= 0.8 ? '#34D399' : n.mastery >= 0.5 ? '#38E1FF' : '#F59E0B'
          const size = 6 + Math.round(n.mastery * 14)
          return (
            <button
              key={n.id}
              onClick={() => onPick?.(n.id)}
              title={n.name}
              style={{ width: size, height: size, background: color, boxShadow: `0 0 ${size}px ${color}66` }}
              className="rounded-full transition hover:scale-125"
            />
          )
        })}
      </div>
    )
  }
  return (
    <div style={boxStyle} className={boxClass}>
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.5, 7.6], fov: 45 }} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.9} />
        <group>
          {edges.map(([a, b], i) => (
            <Line
              key={i}
              points={[positions[a], positions[b]]}
              color="#38E1FF"
              transparent
              opacity={0.1}
              lineWidth={0.6}
            />
          ))}
          {list.map((n, i) => {
            const color = n.tested === 0 ? '#3a4557' : n.mastery >= 0.8 ? '#34D399' : n.mastery >= 0.5 ? '#38E1FF' : '#F59E0B'
            const size = 0.055 + n.mastery * 0.1
            return (
              <mesh
                key={n.id}
                position={positions[i]}
                onClick={() => onPick?.(n.id)}
                onPointerOver={() => (document.body.style.cursor = 'pointer')}
                onPointerOut={() => (document.body.style.cursor = 'auto')}
              >
                <sphereGeometry args={[size, 16, 16]} />
                <meshBasicMaterial color={color} />
              </mesh>
            )
          })}
        </group>
        <OrbitControls autoRotate autoRotateSpeed={0.7} enablePan={false} minDistance={5} maxDistance={12} enableZoom={false} />
      </Canvas>
    </div>
  )
}

/* ---------------------------------------------------------------- MentorOrb */

export function MentorOrb({ state = 'calm', size = 64 }: { state?: 'calm' | 'idle' | 'teacher'; size?: number }) {
  const color = state === 'idle' ? '#F59E0B' : state === 'teacher' ? '#8B5CF6' : '#38E1FF'
  if (!hasWebGL()) {
    return (
      <div style={{ width: size, height: size }} className="relative grid place-items-center">
        <div
          className="rounded-full"
          style={{
            width: size * 0.72,
            height: size * 0.72,
            background: `radial-gradient(circle at 35% 30%, #ffffff, ${color} 45%, rgba(7,10,18,0.9) 100%)`,
            boxShadow: `0 0 ${size * 0.6}px ${color}55`,
          }}
        />
        <div
          className="absolute rounded-full border"
          style={{ width: size * 0.92, height: size * 0.92, borderColor: `${color}55` }}
        />
      </div>
    )
  }
  return (
    <div style={{ width: size, height: size }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 3.1], fov: 40 }} gl={{ alpha: true, antialias: true }}>
        <ambientLight intensity={1.4} />
        <pointLight position={[2, 2, 3]} intensity={8} color="#ffffff" />
        <OrbBody color={color} />
      </Canvas>
    </div>
  )
}

function OrbBody({ color }: { color: string }) {
  const inner = useRef<THREE.Mesh>(null)
  const outer = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    if (inner.current) inner.current.rotation.y = s.clock.elapsedTime * 0.4
    if (outer.current) {
      outer.current.rotation.y = -s.clock.elapsedTime * 0.25
      outer.current.rotation.x = Math.sin(s.clock.elapsedTime * 0.3) * 0.3
    }
  })
  return (
    <group>
      <mesh ref={inner}>
        <icosahedronGeometry args={[0.78, 4]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} roughness={0.25} metalness={0.2} />
      </mesh>
      <mesh ref={outer} scale={1.5}>
        <icosahedronGeometry args={[0.78, 1]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.35} />
      </mesh>
    </group>
  )
}
