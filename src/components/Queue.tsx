'use client'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, OrbitControls, Html, RoundedBox, Grid, Sparkles, Float, Ring } from '@react-three/drei'
import * as THREE from 'three'
import { useState, useRef, Suspense, useMemo } from 'react'
import { ArrowDown, ArrowDown01, ChevronDown, ChevronUp } from 'lucide-react'

const MAX_SIZE = 8;
const RADIUS = 4.5;

// --- 1. 3D MEMORY SLOT COMPONENT ---
function MemorySlot({
  index, value, isFront, isRear
}: {
  index: number, value: number | null, isFront: boolean, isRear: boolean
}) {
  const dataCoreRef = useRef<THREE.Mesh>(null!);
  const glassRef = useRef<THREE.Mesh>(null!);
  const frontRingRef = useRef<THREE.Mesh>(null!);
  const rearRingRef = useRef<THREE.Mesh>(null!);

  // Mathematical positioning for a perfect circle on the XZ plane
  const angle = (index / MAX_SIZE) * Math.PI * 2;
  const x = Math.sin(angle) * RADIUS;
  const z = -Math.cos(angle) * RADIUS;

  useFrame((state, delta) => {
    // 1. Animate Data Core (Scale up when value exists, down when null)
    const targetScale = value !== null ? 1 : 0.001;
    if (dataCoreRef.current) {
      dataCoreRef.current.scale.setScalar(THREE.MathUtils.lerp(dataCoreRef.current.scale.x, targetScale, delta * 8));
      // Spin the data core
      dataCoreRef.current.rotation.y += delta * 2;
      dataCoreRef.current.rotation.x += delta * 1;
    }

    // 2. Animate Pointers (Front and Rear indicators)
    if (frontRingRef.current) {
      frontRingRef.current.scale.setScalar(THREE.MathUtils.lerp(frontRingRef.current.scale.x, isFront ? 1 : 0.001, delta * 8));
      frontRingRef.current.rotation.z += delta * 1;
    }
    if (rearRingRef.current) {
      rearRingRef.current.scale.setScalar(THREE.MathUtils.lerp(rearRingRef.current.scale.x, isRear ? 1 : 0.001, delta * 8));
      rearRingRef.current.rotation.z -= delta * 1.5;
    }

    // 3. Glass glow effect based on state
    if (glassRef.current) {
      const mat = glassRef.current.material as THREE.MeshPhysicalMaterial;
      const targetEmissive = value !== null ? 0.4 : 0.05;
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, delta * 5);
    }
  });

  return (
    <group position={[x, 0, z]}>
      {/* The Glass Memory Bank */}
      <RoundedBox ref={glassRef} args={[1.5, 1.5, 1.5]} radius={0.1} smoothness={4} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#0ea5e9" metalness={0.9} roughness={0.1}
          transmission={0.9} thickness={0.5} // High-end glass effect
          emissive="#0ea5e9" emissiveIntensity={0.05} transparent opacity={0.6}
        />
      </RoundedBox>

      {/* The Data Core (Inside the glass) */}
      <mesh ref={dataCoreRef} scale={0.001}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#ffffff" emissive="#0ea5e9" emissiveIntensity={2} />
        {value !== null && (
          <Html center position={[0, 0, 0]} zIndexRange={[100, 0]}>
            <div className="text-white font-black text-2xl drop-shadow-[0_0_10px_rgba(255,255,255,1)] select-none">
              {value}
            </div>
          </Html>
        )}
      </mesh>

      {/* Array Index Label (Below) */}
      <Html position={[0, -1.2, 0]} center>
        <div className="text-white/40 font-mono text-sm tracking-widest bg-black/50 px-2 py-1 rounded border border-white/10 select-none">
          [{index}]
        </div>
      </Html>

      {/* FRONT Pointer Ring (Emerald) */}
      <mesh ref={frontRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, 0]} scale={0.001}>
        <ringGeometry args={[1.0, 1.2, 32]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>

      {/* REAR Pointer Ring (Magenta) - Slightly larger so they don't overlap perfectly if Front==Rear */}
      <mesh ref={rearRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.95, 0]} scale={0.001}>
        <ringGeometry args={[1.3, 1.5, 32]} />
        <meshBasicMaterial color="#d946ef" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// --- 2. MAIN QUEUE VISUALIZER ---
export default function CircularQueueVisualizer() {
  // Queue Data Structure State
  const [queue, setQueue] = useState<(number | null)[]>(Array(MAX_SIZE).fill(null));
  const [front, setFront] = useState(-1);
  const [rear, setRear] = useState(-1);

  const [isActive, setIsActive] = useState(false);

  // UI State
  const [inputValue, setInputValue] = useState(Math.floor(Math.random() * 99) + 1);
  const [logMsg, setLogMsg] = useState("System Initialized. Memory Empty.");
  const [logColor, setLogColor] = useState("text-white");

  const isFull = (front === 0 && rear === MAX_SIZE - 1) || (front === rear + 1);
  const isEmpty = front === -1;
  const currentSize = isEmpty ? 0 : (rear >= front ? rear - front + 1 : MAX_SIZE - front + rear + 1);

  // --- QUEUE OPERATIONS ---
  const enqueue = () => {
    if (isFull) {
      setLogMsg("ERROR: Queue Overflow! Memory is full.");
      setLogColor("text-red-500");
      return;
    }

    let newFront = front;
    let newRear = rear;

    if (front === -1) {
      // First element inserted
      newFront = 0;
      newRear = 0;
    } else {
      // Circular increment
      newRear = (rear + 1) % MAX_SIZE;
    }

    const newQueue = [...queue];
    newQueue[newRear] = inputValue;

    setQueue(newQueue);
    setFront(newFront);
    setRear(newRear);
    setInputValue(Math.floor(Math.random() * 99) + 1); // Generate next random number
    setLogMsg(`ENQUEUE: Inserted ${inputValue} at index [${newRear}]`);
    setLogColor("text-fuchsia-400");
  };

  const dequeue = () => {
    if (isEmpty) {
      setLogMsg("ERROR: Queue Underflow! Memory is empty.");
      setLogColor("text-red-500");
      return;
    }

    const dequeuedValue = queue[front];
    const newQueue = [...queue];
    newQueue[front] = null; // Clear memory visually

    let newFront = front;
    let newRear = rear;

    if (front === rear) {
      // Queue has only one element, reset to empty
      newFront = -1;
      newRear = -1;
    } else {
      // Circular increment
      newFront = (front + 1) % MAX_SIZE;
    }

    setQueue(newQueue);
    setFront(newFront);
    setRear(newRear);
    setLogMsg(`DEQUEUE: Removed ${dequeuedValue} from index [${front}]`);
    setLogColor("text-emerald-400");
  };

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#020205] overflow-hidden font-sans select-none z-0">
      {/* UI: TOP HEADER */}
      <div className="absolute top-0 left-0 right-0 z-50 p-8 flex justify-between items-start pointer-events-none">
        <div className="bg-black/40 backdrop-blur-md p-6 rounded-3xl border border-white/5 shadow-2xl">
          <h1 className="text-5xl font-black text-transparent bg-clip-text bg-white tracking-tighter mb-1 uppercase">
            Circular Queue
          </h1>
          <p className="text-white/40 tracking-[0.4em] uppercase text-[10px] font-bold">
            Ring Buffer Data Structure • O(1) Operations
          </p>
        </div>

        {/* Dynamic Status Board */}
        <div className="bg-black/60 backdrop-blur-2xl border border-white/10 p-6 rounded-3xl shadow-[0_0_30px_rgba(14,165,233,0.15)] pointer-events-auto">
          <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-right">
            <div>
              <p className="text-white/30 text-[10px] tracking-[0.2em] uppercase font-bold">Size</p>
              <p className="text-white font-black text-2xl">{currentSize} / {MAX_SIZE}</p>
            </div>
            <div>
              <p className="text-white/30 text-[10px] tracking-[0.2em] uppercase font-bold">Status</p>
              <p className={`font-black text-xl tracking-widest uppercase ${isFull ? 'text-red-500 animate-pulse' : isEmpty ? 'text-slate-500' : 'text-white'}`}>
                {isFull ? 'FULL' : isEmpty ? 'EMPTY' : 'ACTIVE'}
              </p>
            </div>
            <div className="col-span-2 h-px bg-white/10" />
            {isActive && (
              <>
                <div>
                  <p className="text-emerald-500/80 text-[10px] tracking-[0.2em] uppercase font-bold">
                    Front Ptr
                  </p>
                  <p className="text-emerald-400 font-black text-2xl font-mono">
                    {front === -1 ? "NULL" : `[${front}]`}
                  </p>
                </div>
                <div>
                  <p className="text-fuchsia-500/80 text-[10px] tracking-[0.2em] uppercase font-bold">
                    Rear Ptr
                  </p>
                  <p className="text-fuchsia-400 font-black text-2xl font-mono">
                    {rear === -1 ? "NULL" : `[${rear}]`}
                  </p>
                </div>
              </>
            )}
          </div>
          <button className='w-full flex items-center justify-center'>
            {isActive ? <ChevronUp onClick={() => setIsActive(!isActive)} className="text-white" /> : <ChevronDown onClick={() => setIsActive(!isActive)} className="text-white" />}
          </button>
        </div>
      </div>

      {/* UI: BOTTOM CONTROL PANEL */}
      <div className="absolute bottom-8 left-0 right-0 z-50 flex flex-col items-center pointer-events-none">

        {/* System Log */}
        <div className="mb-6 px-8 py-3 bg-black/50 backdrop-blur-md rounded-full border border-white/5">
          <p className={`font-mono text-sm tracking-widest uppercase font-bold ${logColor} transition-colors duration-300`}>
            {logMsg}
          </p>
        </div>

        {/* Controls */}
        <div className="flex gap-4 pointer-events-auto bg-black/60 backdrop-blur-xl p-4 rounded-3xl border border-white/10 shadow-2xl">

          <div className="flex bg-white/5 rounded-2xl p-2 border border-white/5">
            <input
              type="number" value={inputValue}
              onChange={e => setInputValue(Number(e.target.value) || 0)}
              className="w-16 p-2 mr-1 text-center text-white bg-blue-900 rounded-lg font-black text-xl outline-none font-mono"
            />
            <button
              onClick={enqueue}
              disabled={isFull}
              className={`px-8 py-3 rounded-xl font-black tracking-[0.2em] uppercase transition-all ${isFull ? 'bg-white/10 text-white/30 cursor-not-allowed' : 'bg-fuchsia-900 text-white hover:bg-fuchsia-600 active:scale-95 shadow-[0_0_20px_rgba(217,70,239,0.3)]'}`}
            >
              Enqueue
            </button>
          </div>

          <button
            onClick={dequeue}
            disabled={isEmpty}
            className={`px-10 py-3 rounded-2xl font-black tracking-[0.2em] uppercase transition-all ${isEmpty ? 'bg-white/10 text-white/30 cursor-not-allowed' : 'bg-emerald-900 text-white hover:bg-emerald-600 active:scale-95 shadow-[0_0_20px_rgba(16,185,129,0.3)]'}`}
          >
            Dequeue
          </button>
        </div>
      </div>

      {/* --- 3D CANVAS --- */}
      <Suspense fallback={<div className="text-sky-400 flex items-center justify-center h-full font-mono text-sm tracking-widest animate-pulse">BOOTING MEMORY KERNEL...</div>}>
        <Canvas camera={{ position: [0, 8, 14], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={1.5} />
          <directionalLight position={[5, 15, 10]} intensity={2} color="#ffffff" />
          <pointLight position={[0, 5, 0]} intensity={3} color="#0ea5e9" distance={15} />

          <group position={[0, -1, 0]}>
            {/* Render 8 Memory Slots in a Circle */}
            {queue.map((val, i) => (
              <MemorySlot
                key={i}
                index={i}
                value={val}
                isFront={i === front}
                isRear={i === rear}
              />
            ))}

            {/* Visual Circular Track */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
              <ringGeometry args={[RADIUS - 0.2, RADIUS + 0.2, 64]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.05} side={THREE.DoubleSide} />
            </mesh>

            {/* Cyberspace Environment Details */}
            <Sparkles count={100} scale={15} size={2} speed={0.2} opacity={0.2} color="#0ea5e9" />
            <Grid
              position={[0, -2, 0]} infiniteGrid fadeDistance={50}
              sectionColor="#0ea5e9" sectionThickness={1} cellColor="#0ea5e9" cellThickness={0.5}
              args={[10, 10]}
            />
            <ContactShadows position={[0, -1.9, 0]} opacity={0.8} scale={30} blur={2} far={10} color="#000000" />
          </group>

          <OrbitControls
            makeDefault enableZoom={true} minDistance={8} maxDistance={50}
            maxPolarAngle={Math.PI / 2 - 0.1} autoRotate autoRotateSpeed={0.5}
            target={[0, 0, 0]}
          />
        </Canvas>
      </Suspense>
    </div>
  );
}