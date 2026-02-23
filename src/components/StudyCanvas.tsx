'use client'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Text, RoundedBox, ContactShadows, Html } from '@react-three/drei'
import * as THREE from 'three'
import { useMemo, useRef, useState } from 'react'

// 1. Strict TypeScript Interfaces
interface StudyBlock {
  hour: number;
  focusLevel: number;
  totalMinutes: number;
  effectiveMinutes: number;
  efficiencyPercent: number;
}

// 2. Scientifically Justified Data
const baseCircadianData = [
  { hour: 0, focus: 0.5 },  { hour: 1, focus: 0.2 },  { hour: 2, focus: 0.1 },  
  { hour: 3, focus: 0.1 },  { hour: 4, focus: 0.2 },  { hour: 5, focus: 0.5 },  
  { hour: 6, focus: 2.0 },  { hour: 7, focus: 4.5 },  { hour: 8, focus: 6.5 },  
  { hour: 9, focus: 8.5 },  { hour: 10, focus: 9.5 }, { hour: 11, focus: 9.0 }, 
  { hour: 12, focus: 7.5 }, { hour: 13, focus: 5.5 }, { hour: 14, focus: 4.5 }, 
  { hour: 15, focus: 5.5 }, { hour: 16, focus: 7.0 }, { hour: 17, focus: 8.0 }, 
  { hour: 18, focus: 7.5 }, { hour: 19, focus: 6.5 }, { hour: 20, focus: 5.0 }, 
  { hour: 21, focus: 3.5 }, { hour: 22, focus: 2.0 }, { hour: 23, focus: 1.0 }, 
];

const getScientificStudyData = (): StudyBlock[] => {
  return baseCircadianData.map(data => {
    const totalMinutes = 60;
    const effectiveMinutes = Math.round((data.focus / 10) * 60);
    const efficiencyPercent = Math.round((effectiveMinutes / totalMinutes) * 100);
    return {
      hour: data.hour, focusLevel: data.focus, totalMinutes, effectiveMinutes, efficiencyPercent
    };
  });
};

// 3. The Sliding Animated Bar Component
function AnimatedBar({ data, index }: { data: StudyBlock, index: number }) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const groupRef = useRef<THREE.Group>(null!); // Ref for sliding the whole column
  const [hovered, setHovered] = useState(false);
  
  if (!data) return null;

  // Infinite Scroll Math Configuration
  const spacing = 1.2; // Distance between bars
  const totalBars = 24;
  const totalWidth = totalBars * spacing; // Total width of the timeline
  const halfWidth = totalWidth / 2;

  useFrame((state, delta) => {
    // 1. Sliding Logic (The Infinite Loop)
    if (groupRef.current) {
      const speed = 1.0; // Units per second. Increase to slide faster.
      const time = state.clock.getElapsedTime();
      
      // Calculate continuous offset. 
      // Subtracting (time * speed) moves it from Right to Left.
      const initialX = index * spacing;
      const currentX = initialX - (time * speed);
      
      // Wrap-around math: when it goes below 0, teleport to the end of the totalWidth
      const wrappedX = ((currentX % totalWidth) + totalWidth) % totalWidth;
      
      // Shift so the center of the total loop sits at X=0
      groupRef.current.position.x = wrappedX - halfWidth;
    }

    // 2. Bar Hover/Entry Animation Logic
    if (meshRef.current) {
      const targetHeight = hovered ? data.focusLevel + 0.5 : data.focusLevel;
      const targetDepth = hovered ? 1.5 : 1;

      meshRef.current.scale.y = THREE.MathUtils.lerp(meshRef.current.scale.y, Math.max(targetHeight, 0.1), delta * 6);
      meshRef.current.scale.z = THREE.MathUtils.lerp(meshRef.current.scale.z, targetDepth, delta * 6);
      meshRef.current.position.y = meshRef.current.scale.y / 2;
    }
  });

  const color = data.focusLevel >= 8.0 ? "#10b981" : 
                data.focusLevel >= 5.0 ? "#f59e0b" : 
                "#3b82f6";

  const ampm = data.hour >= 12 ? 'PM' : 'AM';
  const displayHour = data.hour % 12 === 0 ? 12 : data.hour % 12;

  return (
    <group ref={groupRef}>
      <RoundedBox
        ref={meshRef}
        args={[0.7, 1, 0.2]} 
        radius={0.1}
        smoothness={4}
        scale={[1, 0.01, 1]} 
        position={[0, 0, 0]}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={(e) => { setHovered(false); document.body.style.cursor = 'default'; }}
      >
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hovered ? 0.4 : 0.1} roughness={0.4} />
      </RoundedBox>

      {hovered && (
        <Html position={[0, data.focusLevel + 1.5, 0]} center zIndexRange={[100, 0]}>
          <div className="pointer-events-none w-52 rounded-2xl border border-white/10 bg-[#0f172a]/90 p-4 backdrop-blur-xl shadow-[0_0_30px_rgba(0,0,0,0.5)] animate-in fade-in zoom-in-95 duration-200">
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                {`${displayHour}:00 ${ampm}`}
              </span>
              <span className="text-xs font-bold text-emerald-400">
                {data.efficiencyPercent}% EFF
              </span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-3xl font-black text-white">{data.effectiveMinutes}<span className="text-sm font-medium text-slate-500">m</span></div>
                <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">Effective</div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-slate-300">{data.totalMinutes}<span className="text-xs font-medium text-slate-500">m</span></div>
                <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">Total</div>
              </div>
            </div>
          </div>
        </Html>
      )}

      <Text position={[0, -0.8, 0]} fontSize={0.25} color={hovered ? "#ffffff" : "#64748b"} anchorX="center" anchorY="middle">
        {`${displayHour}${ampm}`}
      </Text>
    </group>
  );
}

    // // 4. Center Playhead Indicator
    // function Playhead() {
    //   return (
    //     <group position={[0, -6, 0.5]}>
    //       {/* Glowing vertical line marking the "Current Time" */}
    //       <mesh position={[0, 4, 0]}>
    //         <cylinderGeometry args={[0.02, 0.02, 10, 8]} />
    //         <meshBasicMaterial color="#38bdf8" transparent opacity={0.3} />
    //       </mesh>
    //       {/* Base ring */}
    //       <mesh position={[0, -0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    //         <ringGeometry args={[0.4, 0.5, 32]} />
    //         <meshBasicMaterial color="#38bdf8" transparent opacity={0.8} />
    //       </mesh>
    //     </group>
    //   );
    // }

// 5. Main Canvas Scene
export default function StudyCanvas() {
  const chartData = useMemo(() => getScientificStudyData(), []);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#020617] cursor-default overflow-hidden z-0 font-sans">
      <Canvas camera={{ position: [0, 0, 25], fov: 40 }} dpr={[1, 2]}>
        
        <ambientLight intensity={1.5} />
        <directionalLight position={[5, 10, 15]} intensity={1.5} />
        
        {/* The Playhead (Fixed) */}
        {/* <Playhead /> */}

        <group position={[0, -5, 0]}>
          {/* The Timeline (Moving) */}
          {chartData.map((item, index) => (
            <AnimatedBar key={item.hour} index={index} data={item} />
          ))}

          <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={40} blur={2} far={10} color="#000000" resolution={512} />
        </group>
        
        <OrbitControls makeDefault enableRotate={false} enableZoom={false} enablePan={false} />
      </Canvas>
      
      <div className="absolute top-10 left-10 pointer-events-none">
        <h1 className="text-3xl font-bold text-white tracking-tight">Circadian Focus Analysis</h1>
        <p className="text-slate-400 mt-2 text-sm max-w-md leading-relaxed">
          Real-time cognitive performance sliding timeline. Hover over any block to view granular efficiency data based on the Two-Process Sleep Model.
        </p>
      </div>
    </div>
  );
}