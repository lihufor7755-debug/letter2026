// 【暫時】開場試做 A：真 3D（three.js + React Three Fiber）
// 故事：雪夜遠景 → 推近小屋 → 門打開、有人走出來招手 → 鏡頭轉向信箱 → 信箱打開、信浮出來 → 淡出
// 模型：Kenney Holiday Kit（CC0）、RobotExpressive（CC0）。信箱是用基本形狀拼的。
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'

const K = (name) => `models/kenney-holiday/${name}.glb`
const ROBOT = 'models/characters/RobotExpressive.glb'

// 小屋：3 格寬 × 2 格深，每格 1 單位。牆片預設在格子的 +z 邊。
const FRONT = [
  { m: 'cabin-window-a', x: -1 },
  { m: 'cabin-door-rotate', x: 0 },
  { m: 'cabin-window-a', x: 1 },
]

function Piece({ name, position = [0, 0, 0], rotation = 0, scale = 1 }) {
  const { scene } = useGLTF(K(name))
  const obj = useMemo(() => scene.clone(true), [scene])
  return <primitive object={obj} position={position} rotation={[0, rotation, 0]} scale={scale} />
}

function Door({ doorRef }) {
  const { scene } = useGLTF(K('cabin-door-rotate'))
  const obj = useMemo(() => scene.clone(true), [scene])
  useEffect(() => {
    doorRef.current = obj.getObjectByName('door')
  }, [obj, doorRef])
  return <primitive object={obj} position={[0, 0, 0]} />
}

function Roof() {
  // 自己拼的雪屋頂：三角柱 + 一層白雪
  const geo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.35, 0)
    s.lineTo(0, 0.95)
    s.lineTo(1.35, 0)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 3.5, bevelEnabled: false })
    g.translate(0, 0, -1.75)
    g.rotateY(Math.PI / 2)
    return g
  }, [])
  return (
    <group position={[0, 1, -0.5]}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#6b3f25" />
      </mesh>
      <mesh geometry={geo} position={[0, 0.07, 0]} scale={[1.02, 1, 1.04]}>
        <meshStandardMaterial color="#f4f8ff" roughness={0.9} />
      </mesh>
    </group>
  )
}

function Cabin({ doorRef }) {
  const walls = []
  // 前牆（z = 0 那一排）
  FRONT.forEach((p) => {
    if (p.m !== 'cabin-door-rotate') walls.push(<Piece key={'f' + p.x} name={p.m} position={[p.x, 0, 0]} />)
  })
  // 後牆
  for (const x of [-1, 0, 1]) walls.push(<Piece key={'b' + x} name={x === 0 ? 'cabin-window-a' : 'cabin-wall'} position={[x, 0, -1]} rotation={Math.PI} />)
  // 側牆
  for (const z of [0, -1]) {
    walls.push(<Piece key={'l' + z} name="cabin-wall" position={[-1, 0, z]} rotation={-Math.PI / 2} />)
    walls.push(<Piece key={'r' + z} name={z === 0 ? 'cabin-window-a' : 'cabin-wall'} position={[1, 0, z]} rotation={Math.PI / 2} />)
  }
  return (
    <group>
      {walls}
      <Door doorRef={doorRef} />
      <Piece name="cabin-corner" position={[-1, 0, 0]} />
      <Piece name="cabin-corner" position={[1, 0, 0]} rotation={Math.PI / 2} />
      <Piece name="cabin-corner" position={[1, 0, -1]} rotation={Math.PI} />
      <Piece name="cabin-corner" position={[-1, 0, -1]} rotation={-Math.PI / 2} />
      <Roof />
      {/* 屋內暖光：一個會發光的盒子，從窗戶和門看得到 */}
      <mesh position={[0, 0.5, -0.5]}>
        <boxGeometry args={[2.6, 0.98, 1.6]} />
        <meshBasicMaterial color="#ffb060" side={THREE.BackSide} />
      </mesh>
      <pointLight position={[0, 0.5, 0.9]} color="#ffa04a" intensity={0.9} distance={2.6} decay={1.5} />
      <Piece name="wreath-decorated" position={[0.05, 0.82, 0.72]} scale={0.35} />
      <Piece name="lantern" position={[-0.75, 0, 0.95]} scale={0.45} />
      <pointLight position={[-0.75, 0.7, 1.05]} color="#ffcf7a" intensity={1.2} distance={2.5} />
    </group>
  )
}

function Robot({ robotRef, actionsRef }) {
  const { scene, animations } = useGLTF(ROBOT)
  const group = useRef()
  const { actions } = useAnimations(animations, group)
  const scale = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene)
    return 0.62 / (box.max.y - box.min.y)
  }, [scene])
  useEffect(() => {
    actionsRef.current = actions
    actions.Idle?.play()
  }, [actions, actionsRef])
  return (
    <group ref={robotRef} position={[0, 0, 0.1]}>
      <group ref={group} scale={scale}>
        <primitive object={scene} />
      </group>
    </group>
  )
}

function Mailbox({ lidRef, letterRef }) {
  // 用基本形狀拼的信箱：木柱 + 紅色箱身 + 前蓋（以底邊為軸往下打開）+ 小旗子
  return (
    <group position={[1.9, 0, 1.9]} rotation={[0, -0.5, 0]}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.08, 0.7, 0.08]} />
        <meshStandardMaterial color="#6b3f25" />
      </mesh>
      <group position={[0, 0.78, 0]}>
        <mesh>
          <boxGeometry args={[0.3, 0.2, 0.46]} />
          <meshStandardMaterial color="#c8323a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.46, 20, 1, false, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#c8323a" roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
        {/* 雪 */}
        <mesh position={[0, 0.24, 0]} scale={[1, 0.35, 1]}>
          <sphereGeometry args={[0.17, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#f4f8ff" />
        </mesh>
        {/* 前蓋：轉軸在底邊 */}
        <group ref={lidRef} position={[0, -0.1, 0.235]}>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.31, 0.33, 0.02]} />
            <meshStandardMaterial color="#a8262e" />
          </mesh>
          <mesh position={[0, 0.2, 0.02]}>
            <sphereGeometry args={[0.025, 10, 10]} />
            <meshStandardMaterial color="#f6c66b" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
        {/* 旗子 */}
        <mesh position={[0.17, 0.12, -0.05]}>
          <boxGeometry args={[0.02, 0.22, 0.03]} />
          <meshStandardMaterial color="#f6c66b" />
        </mesh>
        <mesh position={[0.17, 0.2, -0.0]}>
          <boxGeometry args={[0.02, 0.08, 0.1]} />
          <meshStandardMaterial color="#f6c66b" />
        </mesh>
        {/* 信：一開始藏在箱子裡 */}
        <group ref={letterRef} position={[0, 0.02, 0]} scale={0.001}>
          <mesh rotation={[0, 0, 0]}>
            <boxGeometry args={[0.34, 0.22, 0.008]} />
            <meshStandardMaterial color="#fff8ec" emissive="#fff3d6" emissiveIntensity={0.25} />
          </mesh>
          {/* 信封的三角封口 */}
          <mesh position={[0, 0.05, 0.0045]} rotation={[0, 0, Math.PI]} scale={[0.98, 0.6, 1]}>
            <circleGeometry args={[0.2, 3, -Math.PI / 6, Math.PI * 2]} />
            <meshStandardMaterial color="#f1e4cc" />
          </mesh>
          <mesh position={[0, 0, 0.006]}>
            <circleGeometry args={[0.035, 20]} />
            <meshStandardMaterial color="#b3263a" />
          </mesh>
          <pointLight color="#fff1c4" intensity={0.8} distance={1.2} />
        </group>
      </group>
      <pointLight position={[0, 1.3, 0.5]} color="#cfe0ff" intensity={0.6} distance={2.5} />
    </group>
  )
}

function Scenery() {
  const trees = [
    ['tree-snow-a', -3.2, -1.5, 1.3], ['tree-snow-b', -2.4, -3.2, 1.6], ['tree-snow-c', 2.8, -2.6, 1.5],
    ['tree-snow-a', 3.6, -0.4, 1.1], ['tree-snow-b', -4.2, 1.2, 1.2], ['tree-snow-c', 0.6, -4.2, 1.8],
    ['tree-snow-a', -1.2, -5.5, 2], ['tree-snow-b', 4.5, -4.5, 1.9], ['tree-snow-c', -5.5, -3, 1.7],
    ['tree-snow-a', 5.5, 1.5, 1.3], ['tree-snow-b', -3.4, 3.4, 1.1],
  ]
  return (
    <group>
      {trees.map(([m, x, z, s], i) => <Piece key={i} name={m} position={[x, 0, z]} scale={s} rotation={i * 1.3} />)}
      <Piece name="snowman" position={[-1.9, 0, 1.6]} scale={0.55} rotation={0.6} />
      <Piece name="rocks-small" position={[2.6, 0, 0.6]} scale={0.8} />
      <Piece name="snow-pile" position={[-2.4, 0, 0.2]} scale={1.2} />
      <Piece name="present-a-cube" position={[0.55, 0, 0.95]} scale={0.45} rotation={0.4} />
    </group>
  )
}

function Snow({ count = 1200 }) {
  const ref = useRef()
  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16
      positions[i * 3 + 1] = Math.random() * 8
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16
      speeds[i] = 0.25 + Math.random() * 0.45
    }
    return { positions, speeds }
  }, [count])
  useFrame((state, dt) => {
    const a = ref.current.geometry.attributes.position
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i++) {
      let y = a.array[i * 3 + 1] - speeds[i] * dt
      if (y < 0) y += 8
      a.array[i * 3 + 1] = y
      a.array[i * 3] += Math.sin(t * 0.8 + i) * 0.002
    }
    a.needsUpdate = true
  })
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#ffffff" size={0.05} sizeAttenuation transparent opacity={0.9} depthWrite={false} />
    </points>
  )
}

function Stars() {
  const geo = useMemo(() => {
    const n = 400
    const p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2
      const ph = Math.random() * 0.45 * Math.PI
      p[i * 3] = 60 * Math.cos(th) * Math.cos(ph)
      p[i * 3 + 1] = 60 * Math.sin(ph) + 3
      p[i * 3 + 2] = 60 * Math.sin(th) * Math.cos(ph)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [])
  return (
    <points geometry={geo}>
      <pointsMaterial color="#fff6d8" size={0.35} sizeAttenuation={false} fog={false} />
    </points>
  )
}

// 鏡頭：位置 + 看向的點，都交給 GSAP 補間
const SHOTS = {
  wide: { p: [7, 5.5, 11], t: [0, 0.8, -1] },
  cabin: { p: [0.6, 1.4, 4.2], t: [0, 0.6, 0] },
  door: { p: [0.2, 0.9, 2.4], t: [0, 0.45, 0.6] },
  mailboxWide: { p: [0.7, 1.6, 4.6], t: [1.7, 0.8, 1.9] },
  mailbox: { p: [1.2, 1.15, 3.25], t: [1.88, 0.9, 1.95] },
  letter: { p: [1.3, 1.42, 3.0], t: [1.8, 1.28, 2.1] },
}

function Story({ onDone, fadeRef }) {
  const { camera } = useThree()
  const doorRef = useRef()
  const robotRef = useRef()
  const actionsRef = useRef({})
  const lidRef = useRef()
  const letterRef = useRef()
  const cam = useRef({ px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0 })
  const look = useMemo(() => new THREE.Vector3(), [])
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  useEffect(() => {
    const c = cam.current
    const set = (s) => ({ px: s.p[0], py: s.p[1], pz: s.p[2], tx: s.t[0], ty: s.t[1], tz: s.t[2] })
    Object.assign(c, set(SHOTS.wide))
    const fade = (name, to = 0.6) => {
      const a = actionsRef.current
      const next = a[name]
      if (!next) return
      Object.values(a).forEach((x) => x !== next && x?.fadeOut(to))
      next.reset().fadeIn(to).play()
    }
    const tl = gsap.timeline({ delay: 0.3, onComplete: () => doneRef.current() })
    tl.to(c, { ...set(SHOTS.cabin), duration: 5, ease: 'power2.inOut' })
      .to(c, { ...set(SHOTS.door), duration: 2, ease: 'power1.inOut' })
      .to(doorRef.current?.rotation ?? {}, { y: -1.9, duration: 1.2, ease: 'back.out(1.2)' }, '-=0.6')
      .call(() => fade('Walking', 0.3))
      .to(robotRef.current.position, { z: 1.05, duration: 1.6, ease: 'none' })
      .call(() => fade('Wave', 0.4))
      .to(c, { ...set(SHOTS.cabin), duration: 1.6, ease: 'power1.inOut' }, '<')
      .to({}, { duration: 1.6 })
      .call(() => fade('Idle', 0.5))
      .to(robotRef.current.rotation, { y: 0.9, duration: 0.8 })
      .to(c, { ...set(SHOTS.mailboxWide), duration: 2.4, ease: 'power2.inOut' }, '<')
      .to(c, { ...set(SHOTS.mailbox), duration: 1.4, ease: 'power1.inOut' })
      .to(lidRef.current.rotation, { x: 1.7, duration: 0.9, ease: 'back.out(1.6)' }, '-=0.3')
      .set(letterRef.current.scale, { x: 1, y: 1, z: 1 })
      .to(letterRef.current.position, { y: 0.52, z: 0.22, duration: 1.4, ease: 'power2.out' })
      .to(letterRef.current.rotation, { y: 0.15, x: -0.1, duration: 1.4, ease: 'power2.out' }, '<')
      .to(c, { ...set(SHOTS.letter), duration: 1.8, ease: 'power2.inOut' }, '<0.3')
      .to(fadeRef.current, { opacity: 1, duration: 0.9, ease: 'power1.in' }, '-=0.5')
    return () => tl.kill()
  }, [fadeRef])

  useFrame(() => {
    const c = cam.current
    camera.position.set(c.px, c.py, c.pz)
    look.set(c.tx, c.ty, c.tz)
    camera.lookAt(look)
  })

  return (
    <>
      <Cabin doorRef={doorRef} />
      <Robot robotRef={robotRef} actionsRef={actionsRef} />
      <Mailbox lidRef={lidRef} letterRef={letterRef} />
    </>
  )
}

function World({ onDone, fadeRef }) {
  return (
    <>
      <color attach="background" args={['#0d1838']} />
      <fog attach="fog" args={['#0d1838', 7, 22]} />
      <hemisphereLight args={['#9fb6ff', '#1a2140', 0.9]} />
      <directionalLight position={[-4, 8, 3]} color="#b8c8ff" intensity={0.9} />
      {/* 月亮 */}
      <mesh position={[-14, 14, -30]}>
        <circleGeometry args={[2, 40]} />
        <meshBasicMaterial color="#fff3cf" fog={false} />
      </mesh>
      <Stars />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial color="#dfe8ff" roughness={1} />
      </mesh>
      <Scenery />
      <Story onDone={onDone} fadeRef={fadeRef} />
      <Snow />
    </>
  )
}

export default function ProtoA({ onDone, skipped }) {
  const fadeRef = useRef()
  useEffect(() => {
    if (skipped) onDone()
  }, [skipped, onDone])
  return (
    <>
      <Canvas dpr={[1, 2]} camera={{ fov: 50, near: 0.05, far: 120, position: SHOTS.wide.p }} gl={{ antialias: true }}>
        <Suspense fallback={null}>
          <World onDone={onDone} fadeRef={fadeRef} />
        </Suspense>
      </Canvas>
      <div ref={fadeRef} className="proto-fade" />
    </>
  )
}
