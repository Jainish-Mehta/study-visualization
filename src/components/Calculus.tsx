'use client'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, OrbitControls, Html, Grid, Sparkles, Float } from '@react-three/drei'
import * as THREE from 'three'
import { useState, useRef, Suspense, useMemo } from 'react'

// --- 1. THE SURFACE COMPONENT ---
function MathSurface({ funcType, resolution, showRiemann }: { funcType: string, resolution: number, showRiemann: boolean }) {
  // Generate Surface Geometry dynamically based on the selected function
  const geometry = useMemo(() => {
    const size = 10;
    const geo = new THREE.PlaneGeometry(size, size, resolution, resolution);
    const vertices = geo.attributes.position.array;

    for (let i = 0; i < vertices.length; i += 3) {
      const x = vertices[i];
      const y = vertices[i + 1];
      
      let z = 0;
      if (funcType === 'SINE') z = Math.sin(x) * Math.cos(y);
      if (funcType === 'PARABOLOID') z = (x * x + y * y) / 10;
      if (funcType === 'SADDLE') z = (x * x - y * y) / 10;
      if (funcType === 'RIPPLE') z = Math.sin(Math.sqrt(x * x + y * y));

      vertices[i + 2] = z;
    }
    geo.computeVertexNormals();
    return geo;
  }, [funcType, resolution]);

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} receiveShadow castShadow>
      {/* Pristine White Glass Material */}
      <meshPhysicalMaterial 
        color="#ffffff" 
        metalness={0.2} 
        roughness={0.1} 
        transmission={0.4} 
        thickness={1.5} 
        transparent 
        opacity={showRiemann ? 0.1 : 0.9} 
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// --- 2. TANGENT PLANE COMPONENT ---
function TangentPlane({ funcType, px, py }: { funcType: string, px: number, py: number }) {
  const planeRef = useRef<THREE.Group>(null!);

  const getZ = (x: number, y: number) => {
    if (funcType === 'SINE') return Math.sin(x) * Math.cos(y);
    if (funcType === 'PARABOLOID') return (x * x + y * y) / 10;
    if (funcType === 'SADDLE') return (x * x - y * y) / 10;
    if (funcType === 'RIPPLE') return Math.sin(Math.sqrt(x * x + y * y));
    return 0;
  };

  // Finite Difference for partial derivatives (f_x and f_y)
  const h = 0.01;
  const f0 = getZ(px, py);
  const fx = (getZ(px + h, py) - f0) / h;
  const fy = (getZ(px, py + h) - f0) / h;

  useFrame(() => {
    if (!planeRef.current) return;
    planeRef.current.position.set(px, f0 + 0.05, -py);
    
    const v1 = new THREE.Vector3(1, fx, 0).normalize();
    const v2 = new THREE.Vector3(0, fy, -1).normalize();
    const normal = new THREE.Vector3().crossVectors(v1, v2).normalize();
    
    const targetPos = new THREE.Vector3().addVectors(planeRef.current.position, normal);
    planeRef.current.lookAt(targetPos);
  });

  return (
    <group ref={planeRef}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2, 2]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.5]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <Html position={[0, 1, 0]} center>
        <div className="bg-white text-black px-2 py-1 rounded-md text-[10px] font-black font-mono shadow-xl border border-white/20 whitespace-nowrap">
          ∇f({px.toFixed(1)}, {py.toFixed(1)}) = [{fx.toFixed(2)}, {fy.toFixed(2)}]
        </div>
      </Html>
    </group>
  );
}

// --- 3. RIEMANN SUM COMPONENT ---
function RiemannSum({ funcType, visible }: { funcType: string, visible: boolean }) {
  const steps = 12;
  const size = 10;
  const stepSize = size / steps;

  const getZ = (x: number, y: number) => {
    if (funcType === 'SINE') return Math.sin(x) * Math.cos(y);
    if (funcType === 'PARABOLOID') return (x * x + y * y) / 10;
    if (funcType === 'SADDLE') return (x * x - y * y) / 10;
    if (funcType === 'RIPPLE') return Math.sin(Math.sqrt(x * x + y * y));
    return 0;
  };

  if (!visible) return null;

  const bars = [];
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < steps; j++) {
      const x = (i - steps / 2) * stepSize + stepSize / 2;
      const y = (j - steps / 2) * stepSize + stepSize / 2;
      const z = getZ(x, y);
      
      bars.push(
        <mesh key={`${i}-${j}`} position={[x, z / 2, -y]}>
          <boxGeometry args={[stepSize * 0.9, Math.abs(z), stepSize * 0.9]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.3} metalness={0.5} roughness={0.2} />
        </mesh>
      );
    }
  }

  return <group>{bars}</group>;
}

// --- 4. MAIN PAGE ---
export default function CalculusVisualizer() {
  const [funcType, setFuncType] = useState('SINE');
  const [point, setPoint] = useState({ x: 1, y: 1 });
  const [showRiemann, setShowRiemann] = useState(false);
  const [resolution, setResolution] = useState(50);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#050507] overflow-hidden font-sans select-none z-0">
      
      {/* UI: TOP HUD */}
      <div className="absolute top-0 left-0 right-0 z-50 p-8 flex justify-between items-start pointer-events-none">
        <div className="bg-zinc-900/90 backdrop-blur-md p-6 rounded-3xl border border-white/10 shadow-2xl pointer-events-auto w-80">
          <h1 className="text-3xl font-black text-white tracking-tighter mb-4 uppercase">
            Calculus
          </h1>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Select Function</span>
              <select 
                value={funcType} 
                onChange={(e) => setFuncType(e.target.value)}
                className="bg-zinc-800 border border-white/10 rounded-xl px-4 py-2 text-white font-bold outline-none cursor-pointer hover:bg-zinc-700 transition-colors"
              >
                <option value="SINE">Sin(x)Cos(y)</option>
                <option value="PARABOLOID">Paraboloid</option>
                <option value="SADDLE">Saddle Point</option>
                <option value="RIPPLE">Ripple Wave</option>
              </select>
            </div>
            
            <div className="flex flex-col gap-1">
               <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Mesh Quality</span>
               <input 
                type="range" min="10" max="100" value={resolution} 
                onChange={(e) => setResolution(parseInt(e.target.value))} 
                className="accent-white w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer" 
               />
            </div>
          </div>
        </div>

        {/* CONTROLS HUD */}
        <div className="bg-zinc-900/90 backdrop-blur-2xl border border-white/10 p-6 rounded-3xl shadow-xl pointer-events-auto text-right w-72">
          <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest mb-4">Operations</p>
          <div className="space-y-4">
             <button 
              onClick={() => setShowRiemann(!showRiemann)}
              className={`w-full py-2 px-6 rounded-xl font-black uppercase text-xs tracking-widest transition-all ${showRiemann ? 'bg-white text-black' : 'bg-zinc-800 text-white border border-white/5 hover:bg-zinc-700'}`}
             >
               {showRiemann ? 'Hide Integral' : 'Show Riemann Sum'}
             </button>
             
             <div className="pt-4 border-t border-white/5 space-y-3">
                <div className="flex justify-between items-center">
                   <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-tighter">X-Input</span>
                   <span className="text-white font-mono font-bold">{point.x.toFixed(1)}</span>
                </div>
                <input type="range" min="-5" max="5" step="0.1" value={point.x} onChange={(e) => setPoint({...point, x: parseFloat(e.target.value)})} className="w-full accent-white" />
                
                <div className="flex justify-between items-center mt-2">
                   <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-tighter">Y-Input</span>
                   <span className="text-white font-mono font-bold">{point.y.toFixed(1)}</span>
                </div>
                <input type="range" min="-5" max="5" step="0.1" value={point.y} onChange={(e) => setPoint({...point, y: parseFloat(e.target.value)})} className="w-full accent-white" />
             </div>
          </div>
        </div>
      </div>

      {/* --- 3D CANVAS --- */}
      <Suspense fallback={null}>
        <Canvas camera={{ position: [10, 10, 10], fov: 45 }} dpr={[1, 2]} shadows>
          <ambientLight intensity={1.5} />
          <pointLight position={[10, 10, 10]} intensity={2} color="#ffffff" castShadow />
          
          <group position={[0, 0, 0]}>
            <MathSurface funcType={funcType} resolution={resolution} showRiemann={showRiemann} />
            <TangentPlane funcType={funcType} px={point.x} py={point.y} />
            <RiemannSum funcType={funcType} visible={showRiemann} />

            <Sparkles count={100} scale={15} size={2} speed={0.4} opacity={0.2} color="#ffffff" />
            <Grid 
              position={[0, -0.1, 0]} 
              infiniteGrid 
              fadeDistance={40} 
              sectionColor="#333333" 
              sectionThickness={1.5} 
              cellColor="#111111" 
              cellThickness={0.5} 
              args={[10, 10]}
            />
            
            <ContactShadows position={[0, -0.05, 0]} opacity={0.4} scale={20} blur={2.5} far={10} color="#000000" />
          </group>

          <OrbitControls 
            makeDefault 
            enableZoom={true} 
            minDistance={5} 
            maxDistance={40} 
            maxPolarAngle={Math.PI / 2.1} 
          />
        </Canvas>
      </Suspense>
    </div>
  );
}