/*
 * PROTOTYPE — throwaway. Redesign direction D, "the desk".
 *
 * Answers one question: does a desk of pick-up-able objects read better than a
 * lone laptop? Reached only at /concept-desk (see Root.tsx). Every object
 * except the Mac is built from primitives, so judge the idea and the staging,
 * not the modelling. Delete this folder and the Root.tsx branch when decided.
 */
import * as THREE from 'three'
import { Suspense, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Html, RoundedBox, useGLTF, useTexture } from '@react-three/drei'
import wallpaper from '../assets/background.webp'
import { projects } from '../data/projects'
import './desk-concept.css'

interface Item {
  id: string
  /** Project slug in projects.ts; the Mac has none. */
  slug?: string
  label: string
  /** Where it sits on the desk: [x, z]. */
  pos: [number, number]
  /** Height of the floating tag above the desk. */
  top: number
  /** Close-up distance multiplier. */
  view: number
}

const ITEMS: Item[] = [
  { id: 'mac', label: 'Resume and Mac apps', pos: [0, -6], top: 30, view: 1.55 },
  { id: 'turntable', slug: 'unstream', label: 'Unstream', pos: [47, -6], top: 10, view: 1.05 },
  { id: 'camera', slug: 'latent', label: 'Latent', pos: [-47, -10], top: 15, view: 0.9 },
  { id: 'phone', slug: 'pass', label: 'Pass', pos: [-31, 19], top: 6, view: 0.75 },
  { id: 'notebook', slug: 'marky', label: 'Marky', pos: [30, 21], top: 6, view: 0.85 },
  { id: 'coins', slug: 'ganjino', label: 'Ganjino', pos: [57, 22], top: 7, view: 0.7 },
]

const ACCENT = '#d9532f'

function Mat({ color, rough = 0.6, metal = 0 }: { color: string; rough?: number; metal?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
}

/* ---------- objects ---------- */

const MAC_PARTS: [string, string][] = [
  ['Object_10', 'PaletteMaterial001'],
  ['Object_16', 'zhGRTuGrQoJflBD'],
  ['Object_20', 'PaletteMaterial002'],
  ['Object_22', 'lmWQsEjxpsebDlK'],
  ['Object_30', 'LtEafgAVRolQqRw'],
  ['Object_32', 'iyDJFXmHelnMTbD'],
  ['Object_34', 'eJObPwhgFzvfaoZ'],
  ['Object_38', 'nDsMUuDKliqGFdU'],
  ['Object_42', 'CRQixVLpahJzhJc'],
  ['Object_48', 'YYwBgwvcyZVOOAA'],
  ['Object_54', 'SLGkCohDDelqXBu'],
  ['Object_58', 'WnHKXHhScfUbJQi'],
  ['Object_66', 'fNHiBfcxHUJCahl'],
  ['Object_74', 'LpqXZqhaGCeSzdu'],
  ['Object_82', 'gMtYExgrEUqPfln'],
  ['Object_96', 'PaletteMaterial003'],
  ['Object_107', 'JvMFZolVCdpPqjj'],
  ['Object_127', 'ZCDwChwkbBfITSW'],
]

function Mac() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { nodes, materials } = useGLTF('/macbook-16.glb', '/draco/') as any
  const map = useTexture(wallpaper)
  return (
    <group>
      {MAC_PARTS.map(([n, m]) => (
        <mesh key={n} geometry={nodes[n].geometry} material={materials[m]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      <mesh geometry={nodes.Object_123.geometry} rotation={[Math.PI / 2, 0, 0]}>
        <meshBasicMaterial color="#050505" />
      </mesh>
      {/* Stand-in for the live OS: wallpaper plus one window. */}
      <group position={[0, 11.78, -16.8]} rotation-x={-0.349}>
        <mesh>
          <planeGeometry args={[34.39, 22.24]} />
          <meshBasicMaterial map={map} toneMapped={false} />
        </mesh>
        <mesh position={[-2, 0.6, 0.03]}>
          <planeGeometry args={[21, 13.5]} />
          <meshBasicMaterial color="#1c1d26" toneMapped={false} />
        </mesh>
        <mesh position={[0, -9.6, 0.03]}>
          <planeGeometry args={[11, 1.7]} />
          <meshBasicMaterial color="#55565e" toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

function Turntable() {
  const record = useRef<THREE.Group>(null)
  useFrame((_, d) => {
    if (record.current) record.current.rotation.y -= d * 1.4
  })
  return (
    <group rotation-y={-0.12}>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[27, 2.4, 21]} />
        <Mat color="#1d1d21" rough={0.45} />
      </mesh>
      <mesh position={[-3, 2.75, 0]}>
        <cylinderGeometry args={[9.7, 9.7, 0.7, 64]} />
        <Mat color="#9c9ca4" rough={0.3} metal={0.9} />
      </mesh>
      <group ref={record} position={[-3, 3.25, 0]}>
        <mesh>
          <cylinderGeometry args={[9.1, 9.1, 0.25, 64]} />
          <Mat color="#09090b" rough={0.32} metal={0.2} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[3.1, 3.1, 0.27, 48]} />
          <Mat color={ACCENT} rough={0.7} />
        </mesh>
        <mesh position={[1.4, 0.17, 0]}>
          <boxGeometry args={[1.5, 0.02, 0.5]} />
          <Mat color="#f1efe8" />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.6, 16]} />
          <Mat color="#c9c9cf" metal={1} rough={0.2} />
        </mesh>
      </group>
      <mesh position={[9.8, 3.3, -6.5]}>
        <cylinderGeometry args={[1.3, 1.3, 1.9, 24]} />
        <Mat color="#c9c9cf" metal={1} rough={0.25} />
      </mesh>
      <group position={[9.8, 4.4, -6.5]} rotation-y={-0.45}>
        <mesh position={[0, 0, 6.5]}>
          <boxGeometry args={[0.45, 0.45, 13]} />
          <Mat color="#c9c9cf" metal={1} rough={0.25} />
        </mesh>
        <mesh position={[0, -0.25, 13]}>
          <boxGeometry args={[1.3, 0.7, 2.2]} />
          <Mat color="#101012" />
        </mesh>
      </group>
      <mesh position={[10.2, 2.7, 7.2]}>
        <cylinderGeometry args={[1, 1, 0.7, 24]} />
        <Mat color="#c9c9cf" metal={1} rough={0.25} />
      </mesh>
    </group>
  )
}

function Camera() {
  return (
    <group rotation-y={0.42}>
      <mesh position={[0, 4.75, 0]}>
        <boxGeometry args={[15, 9.5, 6]} />
        <Mat color="#19191c" rough={0.85} />
      </mesh>
      <mesh position={[0, 10.3, 0]}>
        <boxGeometry args={[15.2, 1.6, 6.2]} />
        <Mat color="#b9b9be" rough={0.35} metal={0.85} />
      </mesh>
      <mesh position={[-4.5, 11.9, 0]}>
        <boxGeometry args={[3.4, 1.6, 4]} />
        <Mat color="#b9b9be" rough={0.35} metal={0.85} />
      </mesh>
      <mesh position={[5, 11.5, 0.5]}>
        <cylinderGeometry args={[0.95, 0.95, 0.8, 24]} />
        <Mat color={ACCENT} rough={0.5} />
      </mesh>
      <group position={[0, 4.7, 3]} rotation-x={Math.PI / 2}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[4.2, 4.2, 0.9, 48]} />
          <Mat color="#b9b9be" rough={0.3} metal={0.9} />
        </mesh>
        <mesh position={[0, 2.6, 0]}>
          <cylinderGeometry args={[3.7, 3.9, 4, 48]} />
          <Mat color="#0e0e10" rough={0.6} />
        </mesh>
        <mesh position={[0, 4.62, 0]}>
          <cylinderGeometry args={[2.9, 2.9, 0.1, 48]} />
          <Mat color="#1d2c36" rough={0.05} metal={1} />
        </mesh>
      </group>
    </group>
  )
}

function Phone() {
  return (
    <group rotation-y={0.32}>
      <RoundedBox args={[8, 0.8, 16.5]} radius={0.35} smoothness={4} position={[0, 0.4, 0]}>
        <Mat color="#17171a" rough={0.4} metal={0.5} />
      </RoundedBox>
      <group position={[0, 0.81, 0]} rotation-x={-Math.PI / 2}>
        <mesh>
          <planeGeometry args={[7.2, 15.7]} />
          <meshBasicMaterial color="#101014" toneMapped={false} />
        </mesh>
        {[4.6, 0, -4.6].map((y, i) => (
          <mesh key={y} position={[0, y, 0.01]}>
            <planeGeometry args={[6.2, 3.9]} />
            <meshBasicMaterial color={i === 1 ? ACCENT : '#2a2b34'} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Notebook() {
  return (
    <group rotation-y={-0.2}>
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[15, 1.2, 20]} />
        <Mat color="#ebe8de" rough={0.95} />
      </mesh>
      <group position={[0, 1.21, 0]} rotation-x={-Math.PI / 2}>
        <mesh position={[-2.6, 7, 0]}>
          <planeGeometry args={[6, 0.7]} />
          <meshBasicMaterial color="#16161c" />
        </mesh>
        {[4.6, 3, 1.4, -0.2, -1.8, -3.4, -5].map((y, i) => (
          <mesh key={y} position={[i % 3 === 2 ? -1.4 : 0, y, 0]}>
            <planeGeometry args={[i % 3 === 2 ? 8.4 : 11.2, 0.22]} />
            <meshBasicMaterial color="#aaa79b" />
          </mesh>
        ))}
      </group>
      <mesh position={[10.2, 0.4, 1]} rotation={[Math.PI / 2, 0, 0.12]}>
        <cylinderGeometry args={[0.38, 0.38, 14, 16]} />
        <Mat color={ACCENT} rough={0.4} />
      </mesh>
    </group>
  )
}

function Coins() {
  const stacks: [number, number, number][] = [
    [0, 0, 5],
    [5.2, 1.6, 3],
    [1.8, 5.4, 1],
  ]
  return (
    <group>
      {stacks.flatMap(([x, z, n]) =>
        Array.from({ length: n }, (_, i) => (
          <mesh key={`${x}-${i}`} position={[x + (i % 2) * 0.15, 0.3 + i * 0.6, z]}>
            <cylinderGeometry args={[2.6, 2.6, 0.5, 40]} />
            <Mat color="#c9a24a" rough={0.3} metal={1} />
          </mesh>
        )),
      )}
    </group>
  )
}

const MODELS: Record<string, () => ReactNode> = {
  mac: Mac,
  turntable: Turntable,
  camera: Camera,
  phone: Phone,
  notebook: Notebook,
  coins: Coins,
}

/* ---------- staging ---------- */

function Prop({
  item,
  active,
  showTag,
  onPick,
  children,
}: {
  item: Item
  active: boolean
  showTag: boolean
  onPick: (id: string) => void
  children: ReactNode
}) {
  const lift = useRef<THREE.Group>(null)
  const [hover, setHover] = useState(false)

  useEffect(() => {
    lift.current?.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
  }, [])

  useFrame((_, d) => {
    const g = lift.current
    if (g) g.position.y = THREE.MathUtils.damp(g.position.y, hover || active ? 1.8 : 0, 8, d)
  })

  return (
    <group position={[item.pos[0], 0, item.pos[1]]}>
      <group
        ref={lift}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHover(false)
          document.body.style.cursor = 'auto'
        }}
        onClick={(e) => {
          e.stopPropagation()
          onPick(item.id)
        }}
      >
        {children}
      </group>
      {showTag && (
        <Html position={[0, item.top, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`desk-tag${hover ? ' on' : ''}`}>{item.label}</div>
        </Html>
      )}
    </group>
  )
}

const pos = new THREE.Vector3()
const tgt = new THREE.Vector3()

function Rig({ focus }: { focus: Item | null }) {
  const look = useRef(new THREE.Vector3(0, 6, 0))
  useFrame((state, d) => {
    const { camera, pointer, size } = state
    const aspect = size.width / size.height
    if (focus) {
      // Narrow windows lose more of the frame to the panel, so back off further.
      const v = focus.view * (aspect > 1 ? Math.max(1, 1.7 / aspect) : 1)
      // Wide: slide the subject left of the side panel. Tall: lift it above the sheet.
      const shift = aspect > 1 ? 11 * v : 0
      tgt.set(focus.pos[0] + shift, focus.top * 0.4 - (aspect > 1 ? 0 : 9 * v), focus.pos[1])
      pos.set(tgt.x, tgt.y + 26 * v, tgt.z + 46 * v)
    } else {
      const k = Math.max(1, 1.8 / aspect)
      tgt.set(0, 6, 0)
      pos.set(pointer.x * 7, 6 + 54 * k - pointer.y * 3, 128 * k)
    }
    const l = look.current
    camera.position.set(
      THREE.MathUtils.damp(camera.position.x, pos.x, 3.2, d),
      THREE.MathUtils.damp(camera.position.y, pos.y, 3.2, d),
      THREE.MathUtils.damp(camera.position.z, pos.z, 3.2, d),
    )
    l.set(
      THREE.MathUtils.damp(l.x, tgt.x, 3.2, d),
      THREE.MathUtils.damp(l.y, tgt.y, 3.2, d),
      THREE.MathUtils.damp(l.z, tgt.z, 3.2, d),
    )
    camera.lookAt(l)
  })
  return null
}

function Room() {
  return (
    <>
      <mesh position={[0, -1.5, 2]} receiveShadow>
        <boxGeometry args={[184, 3, 86]} />
        <Mat color="#2c2622" rough={0.78} />
      </mesh>
      <mesh position={[0, 0.15, 3]} receiveShadow>
        <boxGeometry args={[74, 0.3, 40]} />
        <Mat color="#17171a" rough={0.95} />
      </mesh>
      <mesh position={[0, 160, -41]} receiveShadow>
        <planeGeometry args={[700, 320]} />
        <Mat color="#17171c" rough={1} />
      </mesh>
    </>
  )
}

/* ---------- page ---------- */

export default function DeskConcept() {
  const [focusId, setFocusId] = useState<string | null>(null)
  const focus = ITEMS.find((i) => i.id === focusId) ?? null
  const project = focus?.slug ? projects.find((p) => p.slug === focus.slug) : undefined

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="desk-concept">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 90, 190], fov: 35 }}
        onPointerMissed={() => setFocusId(null)}
      >
        <color attach="background" args={['#0d0d11']} />
        <ambientLight intensity={0.45} />
        <spotLight
          position={[-50, 110, 60]}
          angle={0.62}
          penumbra={0.9}
          decay={0}
          intensity={3.2}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
        />
        <Suspense fallback={null}>
          <Environment files="/hdri/potsdamer_platz_1k.hdr" environmentIntensity={0.3} />
          <Room />
          {ITEMS.map((item) => {
            const Model = MODELS[item.id]
            return (
              <Prop
                key={item.id}
                item={item}
                active={focusId === item.id}
                showTag={!focusId}
                onPick={setFocusId}
              >
                <Model />
              </Prop>
            )
          })}
        </Suspense>
        <Rig focus={focus} />
      </Canvas>

      <header className="desk-head">
        <div>
          <strong>Amirali Beigi</strong>
          <span>Full-stack engineer</span>
        </div>
        <em>Concept · direction D</em>
      </header>

      {!focus && <p className="desk-hint">Pick something up</p>}

      {focus && (
        <aside className="desk-panel" key={focus.id}>
          {project ? (
            <>
              <p className="desk-meta">
                {project.kind} · {project.year}
              </p>
              <h2>{project.name}</h2>
              <p className="desk-tagline">{project.tagline}</p>
              {project.cover && <img src={project.cover} alt="" />}
              <ul>
                {project.tech.slice(0, 5).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <a className="desk-cta" href={`/#projects/${project.slug}`}>
                Open case study
              </a>
            </>
          ) : (
            <>
              <p className="desk-meta">macOS · the rest of the work</p>
              <h2>The Mac</h2>
              <p className="desk-tagline">
                Resume, experience, and the Mac apps: Wake, Weft, Redistal. Opening it flies the camera through
                the screen into the full-size desktop, which is direction A.
              </p>
              <a className="desk-cta" href="/">
                Boot the OS
              </a>
            </>
          )}
          <button type="button" onClick={() => setFocusId(null)}>
            Back to the desk
          </button>
        </aside>
      )}
    </div>
  )
}
