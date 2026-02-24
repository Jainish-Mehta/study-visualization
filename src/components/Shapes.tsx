'use client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls, Line, Html, RoundedBox, Grid, Sparkles, Float } from '@react-three/drei'
import * as THREE from 'three'
import { useState, useRef, Suspense, useMemo } from 'react'

// --- 1. PREMIUM VEDIC ALTAR COMPONENT (CONSTRUCTION ANIMATED) ---
function SulbaAltar({ 
  size, ropeCenter, rotation, growAxis, color, label, phase, showArea 
}: { 
  size: number, ropeCenter: [number, number, number], rotation: number, growAxis: 'x' | '-x' | 'y' | '-y', color: string, label: string, phase: string, showArea: boolean
}) {
  const meshGroupRef = useRef<THREE.Group>(null!);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null!);

  // When 'ALTARS' begins, the target scale becomes 1 (Full size)
  const targetScale = phase === 'ALTARS' || phase === 'PROOF' ? 1 : 0.0001;

  // Calculate the internal offset so the edge of the square sits exactly on the rope
  const offset = [0, 0, 0] as [number, number, number];
  if (growAxis === 'x') offset[0] = size / 2;
  if (growAxis === '-x') offset[0] = -size / 2;
  if (growAxis === 'y') offset[1] = size / 2;
  if (growAxis === '-y') offset[1] = -size / 2;

  useFrame((state, delta) => {
    if (!meshGroupRef.current || !materialRef.current) return;

    // --- CONSTRUCT ANIMATION ---
    const currentScale = meshGroupRef.current.scale;
    const axis = growAxis.includes('x') ? 'x' : 'y';
    
    // 1. Unroll outward from the rope line
    currentScale[axis] = THREE.MathUtils.lerp(currentScale[axis], targetScale, delta * 4.5);
    
    // 2. Extrude upward (Thickness grows slightly slower for a 3D-printer effect)
    currentScale.z = THREE.MathUtils.lerp(currentScale.z, targetScale, delta * 3.0);

    // Dynamic Glow effect during the final proof
    if (phase === 'PROOF') {
      const glow = Math.sin(state.clock.elapsedTime * 2) * 0.5 + 0.5;
      materialRef.current.emissiveIntensity = 0.4 + (glow * 0.8);
    } else {
      materialRef.current.emissiveIntensity = THREE.MathUtils.lerp(materialRef.current.emissiveIntensity, 0.2, delta * 5);
    }
  });

  return (
    // Anchor the group to the exact center of the rope line
    <group position={ropeCenter} rotation={[0, 0, rotation]}>
      
      {/* The Scaling Group that creates the "Unrolling" effect */}
      <group 
        ref={meshGroupRef} 
        scale={[
          growAxis.includes('x') ? 0.0001 : 1, // Start flat on X if growing along X
          growAxis.includes('y') ? 0.0001 : 1, // Start flat on Y if growing along Y
          0.0001 // Always start with 0 thickness
        ]}
      >
        {/* The Mesh itself, shifted by the offset so it expands away from the rope */}
        <group position={offset}>
          <RoundedBox args={[size, size, 0.5]} radius={0.08} smoothness={4} castShadow receiveShadow>
            <meshPhysicalMaterial 
              ref={materialRef} 
              color={color} metalness={0.7} roughness={0.15} 
              clearcoat={1.0} clearcoatRoughness={0.1} emissive={color} emissiveIntensity={0.2}
            />
          </RoundedBox>
        </group>
      </group>

      {/* Floating Mathematical Labels (Placed safely outside the scaling group so they don't stretch) */}
      {showArea && (
        <Float position={[offset[0], offset[1], 0.8]} speed={2} rotationIntensity={0.1} floatIntensity={0.5}>
          <Html center zIndexRange={[100, 0]}>
            <div className="flex flex-col items-center justify-center select-none pointer-events-none mix-blend-screen animate-[popIn_0.5s_cubic-bezier(0.175,0.885,0.32,1.275)_forwards]">
              <span className="text-white/80 font-bold text-xl font-serif italic drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">
                {label}²
              </span>
              <span className="text-white font-black text-4xl drop-shadow-[0_0_15px_rgba(255,255,255,1)] tracking-tighter">
                {Math.round(size * size * 100) / 100}
              </span>
            </div>
          </Html>
        </Float>
      )}
    </group>
  );
}

// --- 2. GLOWING ROPE (TRIANGLE) COMPONENT ---
function VedicRope({ a, b, phase }: { a: number, b: number, phase: string }) {
  const opacity = phase !== 'IDLE' ? 1 : 0;
  const points = useMemo(() => [
    new THREE.Vector3(0, 0, 0.3),
    new THREE.Vector3(a, 0, 0.3),
    new THREE.Vector3(0, b, 0.3),
    new THREE.Vector3(0, 0, 0.3),
  ], [a, b]);

  return (
    <Line 
      points={points} 
      color="#ffd700" 
      lineWidth={6} 
      transparent 
      opacity={opacity}
    />
  );
}

// --- 3. THE SACRED GEOMETRY ARENA ---
function GeometryScene({ a, b, phase }: { a: number, b: number, phase: string }) {
  const { viewport } = useThree();
  const c = Math.sqrt(a * a + b * b);
  
  const centerX = a / 2;
  const centerY = b / 2;
  
  const maxDimension = Math.max(a, b, c);
  const scale = Math.min(10 / maxDimension, viewport.width * 0.7 / maxDimension);

  const angleC = Math.atan2(b, -a); 

  return (
    <group scale={scale} position={[-centerX * scale, -centerY * scale, 0]}>
      <VedicRope a={a} b={b} phase={phase} />

      {/* Altar A (Base): Rope is on X axis, so it unrolls downwards (-y) */}
      <SulbaAltar 
        size={a} ropeCenter={[a / 2, 0, 0]} rotation={0} growAxis="-y"
        color="#059669" label="A" phase={phase} showArea={phase === 'ALTARS' || phase === 'PROOF'} 
      />
      
      {/* Altar B (Height): Rope is on Y axis, so it unrolls leftwards (-x) */}
      <SulbaAltar 
        size={b} ropeCenter={[0, b / 2, 0]} rotation={0} growAxis="-x"
        color="#2563eb" label="B" phase={phase} showArea={phase === 'ALTARS' || phase === 'PROOF'} 
      />
      
      {/* Altar C (Hypotenuse): Unrolls perfectly outward from the slanted diagonal (-y relative to its rotation) */}
      <SulbaAltar 
        size={c} ropeCenter={[a / 2, b / 2, 0]} rotation={angleC} growAxis="-y"
        color="#d97706" label="C" phase={phase} showArea={phase === 'ALTARS' || phase === 'PROOF'} 
      />
    </group>
  );
}

// --- 4. MAIN UI WRAPPER ---
export default function Shapes() {
  const [inputA, setInputA] = useState(3);
  const [inputB, setInputB] = useState(4);
  const [phase, setPhase] = useState<'IDLE' | 'ROPES' | 'ALTARS' | 'PROOF'>('IDLE');
  
  const handleInputChange = (setter: React.Dispatch<React.SetStateAction<number>>, value: string) => {
    let parsed = parseInt(value);
    if (isNaN(parsed) || parsed < 1) parsed = 1;
    setter(parsed);
    setPhase('IDLE'); 
  };

  const startRitual = () => {
    setPhase('IDLE');
    setTimeout(() => setPhase('ROPES'), 300);
    setTimeout(() => setPhase('ALTARS'), 1500);
    setTimeout(() => setPhase('PROOF'), 3500);
  };

  const c = Math.sqrt(inputA * inputA + inputB * inputB);
  const isPerfectInteger = Number.isInteger(c);

  return (
    <div className="relative w-full h-full min-h-screen bg-[#030305] overflow-hidden font-sans select-none z-0">
      
      {/* Add Custom Keyframe for the Text Pop-In */}
      <style>{`
        @keyframes popIn {
          0% { transform: scale(0.5); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      {/* UI: TOP BAR */}
      <div className="absolute top-0 left-0 right-0 z-50 p-8 flex justify-between items-start pointer-events-none">
        <div className="bg-black/20 backdrop-blur-md p-6 rounded-3xl border border-white/5 shadow-2xl">
          <h1 className="text-5xl font-black text-transparent bg-clip-text bg-linear-to-r from-[#ffd700] to-[#ffaa00] tracking-tighter mb-1 font-serif">
            BAUDHAYANA SUTRA
          </h1>
          <p className="text-white/40 tracking-[0.4em] uppercase text-[10px] font-bold">
            Sulba Sutras • Algebraic Geometry • c. 800 BCE
          </p>
        </div>

        <div className={`transition-all duration-1000 ${phase === 'PROOF' ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}>
          <div className="bg-black/40 backdrop-blur-2xl border border-white/10 p-8 rounded-3xl text-right shadow-[0_0_50px_rgba(217,119,6,0.15)]">
            <p className="text-white/30 text-xs tracking-[0.3em] mb-3 uppercase font-bold">The Area Theorem</p>
            <div className="text-4xl font-black text-white flex items-center gap-4">
              <span className="text-emerald-400 drop-shadow-[0_0_10px_rgba(5,150,105,0.8)]">{inputA * inputA}</span>
              <span className="text-white/20">+</span>
              <span className="text-blue-400 drop-shadow-[0_0_10px_rgba(37,99,235,0.8)]">{inputB * inputB}</span>
              <span className="text-white/20">=</span>
              <span className="text-amber-400 drop-shadow-[0_0_15px_rgba(217,119,6,0.8)]">{parseFloat((c * c).toFixed(2))}</span>
            </div>
            {!isPerfectInteger && (
              <p className="text-amber-500/60 text-[11px] mt-4 font-mono tracking-widest bg-amber-500/10 inline-block px-3 py-1 rounded-md">
                Irrational Root: √{inputA * inputA + inputB * inputB}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* UI: CONTROL PANEL (BOTTOM LEFT) */}
      <div className="absolute bottom-12 left-12 z-50 bg-black/60 backdrop-blur-xl border border-white/10 p-8 rounded-4xl shadow-2xl pointer-events-auto">
        <p className="text-white/40 text-[10px] tracking-[0.3em] uppercase mb-6 font-bold flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Define Dimensions
        </p>
        
        <div className="flex gap-8 mb-8">
          <div className="flex flex-col relative group">
            <label className="text-emerald-400 font-bold mb-3 text-xs tracking-widest uppercase">Base (A)</label>
            <input 
              type="number" min="1" value={inputA} 
              onChange={e => handleInputChange(setInputA, e.target.value)} 
              className="w-24 bg-emerald-950/20 border border-emerald-500/30 rounded-xl py-3 text-center text-white font-black text-3xl outline-none focus:border-emerald-400 focus:bg-emerald-900/40 transition-all shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]" 
            />
          </div>
          
          <div className="flex flex-col relative group">
            <label className="text-blue-400 font-bold mb-3 text-xs tracking-widest uppercase">Height (B)</label>
            <input 
              type="number" min="1" value={inputB} 
              onChange={e => handleInputChange(setInputB, e.target.value)} 
              className="w-24 bg-blue-950/20 border border-blue-500/30 rounded-xl py-3 text-center text-white font-black text-3xl outline-none focus:border-blue-400 focus:bg-blue-900/40 transition-all shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]" 
            />
          </div>
        </div>

        <button 
          onClick={startRitual} 
          className="w-full relative overflow-hidden group bg-linear-to-r from-[#d4af37] to-[#b48600] text-black py-4 rounded-xl font-black tracking-[0.2em] uppercase hover:scale-[1.02] transition-all active:scale-95 shadow-[0_0_30px_rgba(212,175,55,0.2)]"
        >
          <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
          <span className="relative z-10">Construct</span>
        </button>
      </div>

      {/* --- 3D CANVAS --- */}
      <Suspense fallback={<div className="text-white flex items-center justify-center h-full font-mono text-sm tracking-widest">INITIALIZING SCENE...</div>}>
        <Canvas camera={{ position: [0, -8, 25], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={1.5} />
          <directionalLight position={[10, 20, 15]} intensity={2.5} color="#ffffff" />
          <pointLight position={[-10, -10, -10]} intensity={1} color="#3b82f6" />
          
          <group position={[0, -1, 0]}>
            <GeometryScene a={inputA} b={inputB} phase={phase} />

            <Sparkles count={150} scale={25} size={2} speed={0.4} opacity={0.3} color="#ffd700" />
            
            <Grid 
              position={[0, 0, -0.5]} infiniteGrid fadeDistance={40} 
              sectionColor="#ffffff" sectionThickness={1.5} cellColor="#ffffff" cellThickness={0.5} 
              args={[10, 10]} rotation={[Math.PI / 2, 0, 0]}
            />
            
            <mesh position={[0, 0, -0.6]} receiveShadow>
              <planeGeometry args={[200, 200]} />
              <meshBasicMaterial color="#020203" />
            </mesh>
            
            <ContactShadows position={[0, 0, -0.49]} opacity={1} scale={50} blur={2.5} far={10} color="#000000" />
          </group>

          <OrbitControls 
            makeDefault enableZoom={true} minDistance={5} maxDistance={40} maxPolarAngle={Math.PI / 2 + 0.1}
            autoRotate={phase === 'PROOF'} autoRotateSpeed={0.8}
            target={[0, -1, 0]}
          />
        </Canvas>
      </Suspense>
    </div>
  );
}