'use client'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, OrbitControls, Grid, Environment } from '@react-three/drei'
import * as THREE from 'three'
import { useState, Suspense, useMemo, useEffect } from 'react'

// ==========================================
// 1. CORE TYPES & INTERFACES
// ==========================================
type ShapeType = 
  | 'CUBE' | 'CUBOID' | 'CONE' | 'CYLINDER' | 'SPHERE' | 'HEMISPHERE' | 'TORUS' | 'CAPSULE' // 3D Solids
  | 'SQUARE' | 'RECTANGLE' | 'TRIANGLE' | 'CIRCLE' | 'PENTAGON' | 'HEXAGON' // 2D Planes
  | 'COMPOSITE'; // NEW: Supports grouped/merged shapes

type OpMode = 'ADD' | 'SUBTRACT' | 'INTERSECT';

interface ShapeData {
  id: string;
  type: ShapeType;
  pos: [number, number, number];
  rot: [number, number, number];
  scale: number;
  op: OpMode;
  color: string;
  parts?: ShapeData[]; // Holds the individual geometries for merged objects
}

const SHAPE_COLORS = ['#fb7185', '#a78bfa', '#34d399', '#60a5fa', '#fbbf24', '#f472b6', '#2dd4bf', '#38bdf8'];

// ==========================================
// 2. ADVANCED MATHEMATICAL ENGINE
// ==========================================
const getMetrics = (type: ShapeType, scale: number) => {
  const s = scale;
  let volume = 0;
  let surfaceArea = 0;

  switch (type) {
    case 'CUBE': volume = Math.pow(2 * s, 3); surfaceArea = 6 * Math.pow(2 * s, 2); break;
    case 'SPHERE': volume = (4 / 3) * Math.PI * Math.pow(1.2 * s, 3); surfaceArea = 4 * Math.PI * Math.pow(1.2 * s, 2); break;
    case 'CYLINDER': const cr = 1 * s; const ch = 2 * s; volume = Math.PI * Math.pow(cr, 2) * ch; surfaceArea = 2 * Math.PI * cr * (cr + ch); break;
    case 'CONE': const cor = 1 * s; const coh = 2 * s; volume = (1 / 3) * Math.PI * Math.pow(cor, 2) * coh; surfaceArea = Math.PI * cor * (cor + Math.sqrt(coh * coh + cor * cor)); break;
    case 'HEMISPHERE': volume = (2 / 3) * Math.PI * Math.pow(1.2 * s, 3); surfaceArea = 3 * Math.PI * Math.pow(1.2 * s, 2); break;
    case 'TORUS': volume = (Math.PI * Math.pow(0.4 * s, 2)) * (2 * Math.PI * 1 * s); surfaceArea = (2 * Math.PI * 1 * s) * (2 * Math.PI * 0.4 * s); break;
    case 'CUBOID': volume = (3 * s) * (1.5 * s) * (1 * s); surfaceArea = 2 * ((3 * s) * (1.5 * s) + (1.5 * s) * (1 * s) + (1 * s) * (3 * s)); break;
    case 'CAPSULE': volume = Math.PI * Math.pow(0.8 * s, 2) * ((4 / 3) * 0.8 * s + 1.2 * s); surfaceArea = 2 * Math.PI * 0.8 * s * (2 * 0.8 * s + 1.2 * s); break;
    case 'CIRCLE': volume = 0; surfaceArea = Math.PI * Math.pow(1.2 * s, 2); break;
    case 'SQUARE': volume = 0; surfaceArea = Math.pow(2 * s, 2); break;
    case 'RECTANGLE': volume = 0; surfaceArea = (3 * s) * (1.5 * s); break;
    case 'TRIANGLE': volume = 0; surfaceArea = (3 * Math.sqrt(3) / 4) * Math.pow(1.5 * s, 2); break;
    case 'PENTAGON': volume = 0; surfaceArea = (5 / 2) * Math.pow(1.2 * s, 2) * Math.sin((72 * Math.PI) / 180); break;
    case 'HEXAGON': volume = 0; surfaceArea = ((3 * Math.sqrt(3)) / 2) * Math.pow(1.2 * s, 2); break;
    default: volume = Math.pow(s, 3); surfaceArea = 6 * Math.pow(s, 2);
  }
  return { volume, surfaceArea };
};

// Recursive function to handle nested composite math
const getShapeOutput = (item: ShapeData): { volume: number, surfaceArea: number } => {
    if (item.type === 'COMPOSITE' && item.parts) {
        let v = 0; let sa = 0;
        item.parts.forEach(p => {
            const res = getShapeOutput(p);
            if (p.op === 'ADD') { v += res.volume; sa += res.surfaceArea; }
            else if (p.op === 'SUBTRACT') { v = Math.max(0, v - res.volume); sa += res.surfaceArea * 0.5; }
            else if (p.op === 'INTERSECT') { v = Math.min(v, res.volume); sa = Math.min(sa, res.surfaceArea); }
        });
        return { volume: v * Math.pow(item.scale, 3), surfaceArea: sa * Math.pow(item.scale, 2) };
    }
    return getMetrics(item.type, item.scale);
};

// ==========================================
// 3. THREE.JS GEOMETRY FACTORY
// ==========================================
const getGeometry = (type: ShapeType) => {
  switch (type) {
    case 'CUBE': return new THREE.BoxGeometry(2, 2, 2);
    case 'CUBOID': return new THREE.BoxGeometry(3, 1.5, 1);
    case 'CONE': return new THREE.ConeGeometry(1, 2, 32);
    case 'CYLINDER': return new THREE.CylinderGeometry(1, 1, 2, 32);
    case 'SPHERE': return new THREE.SphereGeometry(1.2, 32, 32);
    case 'HEMISPHERE': return new THREE.SphereGeometry(1.2, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    case 'TORUS': return new THREE.TorusGeometry(1, 0.4, 16, 100);
    case 'CAPSULE': return new THREE.CapsuleGeometry(0.8, 1.2, 4, 16);
    case 'SQUARE': return new THREE.BoxGeometry(2, 2, 0.01);
    case 'RECTANGLE': return new THREE.BoxGeometry(3, 1.5, 0.01);
    case 'TRIANGLE': return new THREE.ConeGeometry(1.5, 0.01, 3);
    case 'CIRCLE': return new THREE.CylinderGeometry(1.2, 1.2, 0.01, 32);
    case 'PENTAGON': return new THREE.CylinderGeometry(1.2, 1.2, 0.01, 5);
    case 'HEXAGON': return new THREE.CylinderGeometry(1.2, 1.2, 0.01, 6);
    default: return new THREE.BoxGeometry(1, 1, 1);
  }
};

// ==========================================
// 4. REACT COMPONENTS
// ==========================================
function SceneObject({ item, isSelected, onSelect }: { item: ShapeData; isSelected: boolean; onSelect: (id: string) => void }) {
  // If it is a merged composite shape, render all its internal parts
  if (item.type === 'COMPOSITE' && item.parts) {
      return (
          <group 
            position={item.pos} rotation={item.rot} scale={item.scale} 
            onClick={(e) => { e.stopPropagation(); onSelect(item.id); }}
          >
              {item.parts.map(p => (
                  <mesh key={p.id} position={p.pos} rotation={p.rot} scale={p.scale} castShadow receiveShadow>
                      <primitive object={getGeometry(p.type)} attach="geometry" />
                      <meshPhysicalMaterial 
                          color={p.color} 
                          emissive={isSelected ? "#ffffff" : "#000000"} 
                          emissiveIntensity={isSelected ? 0.2 : 0}
                          metalness={0.1} roughness={0.25} clearcoat={0.5}
                          transmission={p.op === 'SUBTRACT' ? 0.9 : 0.05} 
                          thickness={p.op === 'SUBTRACT' ? 2 : 0.5}
                          transparent opacity={p.op === 'SUBTRACT' ? 0.3 : 1}
                      />
                  </mesh>
              ))}
          </group>
      );
  }

  // Standard primitive shape render
  return (
    <mesh 
      position={item.pos} rotation={item.rot} scale={item.scale} 
      onClick={(e) => { e.stopPropagation(); onSelect(item.id); }}
      castShadow receiveShadow
    >
      <primitive object={getGeometry(item.type)} attach="geometry" />
      <meshPhysicalMaterial 
        color={item.color} 
        emissive={isSelected ? "#ffffff" : "#000000"} 
        emissiveIntensity={isSelected ? 0.15 : 0}
        metalness={0.1} roughness={0.25} clearcoat={0.5}
        transmission={item.op === 'SUBTRACT' ? 0.9 : 0.05} 
        thickness={item.op === 'SUBTRACT' ? 2 : 0.5}
        transparent opacity={item.op === 'SUBTRACT' ? 0.3 : item.op === 'INTERSECT' ? 0.5 : 1}
        wireframe={item.op === 'INTERSECT'}
      />
    </mesh>
  );
}

function TransformSlider({ label, value, min, max, step, onChange, colorClass }: any) {
  return (
    <div className="flex items-center gap-3 w-full">
      <span className="w-4 font-mono text-[10px] font-bold text-zinc-500">{label}</span>
      <input 
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`flex-1 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer ${colorClass}`}
      />
      <span className="w-10 text-right font-mono text-[10px] text-white bg-black/50 py-1 rounded">{value.toFixed(1)}</span>
    </div>
  );
}

// ==========================================
// 5. MAIN APPLICATION COMPONENT
// ==========================================
export default function GeometryStudio() {
  const [shapes, setShapes] = useState<ShapeData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const globalMetrics = useMemo(() => {
    let totalVol = 0; let totalArea = 0;
    shapes.forEach((s) => {
      const res = getShapeOutput(s);
      if (s.op === 'ADD') { totalVol += res.volume; totalArea += res.surfaceArea; } 
      else if (s.op === 'SUBTRACT') { totalVol = Math.max(0, totalVol - res.volume); totalArea += res.surfaceArea * 0.75; } 
      else if (s.op === 'INTERSECT') { totalVol = Math.min(totalVol, res.volume) * 0.4; totalArea = Math.min(totalArea, res.surfaceArea) * 0.8; }
    });
    return { totalVol, totalArea };
  }, [shapes]);

  // --- FIXED MERGE LOGIC: Structural Grouping ---
  const handleMerge = () => {
    if (!selectedId) {
      setToast({ msg: "Select a shape to merge its neighbors into it.", type: 'error' });
      return;
    }

    const baseShape = shapes.find(s => s.id === selectedId);
    if (!baseShape) return;

    // Find overlapping geometries
    const touching = shapes.filter(s => {
      if (s.id === baseShape.id) return false;
      const dist = Math.sqrt(
        Math.pow(s.pos[0] - baseShape.pos[0], 2) + 
        Math.pow(s.pos[1] - baseShape.pos[1], 2) + 
        Math.pow(s.pos[2] - baseShape.pos[2], 2)
      );
      return dist < (s.scale + baseShape.scale) * 2;
    });

    if (touching.length === 0) {
      setToast({ msg: "No overlapping shapes found to merge.", type: 'error' });
      return;
    }

    // Flatten hierarchies and calculate relative positions to form a new grouped structure
    const allParts = [baseShape, ...touching].flatMap(s => {
        if (s.type === 'COMPOSITE' && s.parts) {
             return s.parts.map(p => ({
                 ...p,
                 pos: [
                     (s.pos[0] + p.pos[0]) - baseShape.pos[0],
                     (s.pos[1] + p.pos[1]) - baseShape.pos[1],
                     (s.pos[2] + p.pos[2]) - baseShape.pos[2]
                 ]
             }));
        }
        return [{
            ...s,
            pos: [
                s.pos[0] - baseShape.pos[0],
                s.pos[1] - baseShape.pos[1],
                s.pos[2] - baseShape.pos[2]
            ]
        }];
    });

    const compositeShape: ShapeData = {
      id: `comp-${Math.random().toString(36).substring(2, 9)}`,
      type: 'COMPOSITE',
      pos: [...baseShape.pos],
      rot: [0, 0, 0],
      scale: 1,
      op: 'ADD',
      color: baseShape.color,
      parts: allParts as ShapeData[]
    };

    const untouched = shapes.filter(s => s.id !== baseShape.id && !touching.find(t => t.id === s.id));
    setShapes([...untouched, compositeShape]);
    setSelectedId(compositeShape.id);
    setToast({ msg: `Successfully merged ${touching.length + 1} shapes!`, type: 'success' });
  };

  const addShape = (type: ShapeType) => {
    const randomColor = SHAPE_COLORS[Math.floor(Math.random() * SHAPE_COLORS.length)];
    const newShape: ShapeData = {
      id: Math.random().toString(36).substring(2, 10),
      type, pos: [0, 1, 0], rot: [0, 0, 0], scale: 1, op: 'ADD', color: randomColor
    };
    setShapes([...shapes, newShape]);
    setSelectedId(newShape.id);
  };

  const updateSelected = (updates: Partial<ShapeData>) => {
    setShapes(shapes.map(s => s.id === selectedId ? { ...s, ...updates } : s));
  };

  const selectedShape = shapes.find(s => s.id === selectedId);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#0a0a0c] flex text-zinc-300 font-sans selection:bg-emerald-500/30 overflow-hidden">
      
      {/* LEFT PANEL: LIBRARY */}
      <aside className="w-72 bg-zinc-900/90 backdrop-blur-2xl border-r border-white/5 flex flex-col z-10 shadow-2xl">
        <div className="p-6 pb-2 border-b border-white/5">
          <h1 className="text-white font-black text-2xl tracking-tighter mb-1">GEOMETRY</h1>
          <p className="text-[9px] text-zinc-500 font-bold tracking-widest uppercase">Composite Modeler</p>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
          <div>
            <div className="flex justify-between items-center mb-4">
              <p className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em]">3D Solids</p>
              <span className="text-[8px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">8</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['CUBE', 'CUBOID', 'CONE', 'CYLINDER', 'SPHERE', 'HEMISPHERE', 'TORUS', 'CAPSULE'] as ShapeType[]).map(t => (
                <button 
                  key={t} onClick={() => addShape(t)}
                  className="bg-zinc-800/40 hover:bg-emerald-500 hover:text-white border border-white/5 py-3 rounded-xl text-[9px] font-black transition-all active:scale-95"
                >+ {t}</button>
              ))}
            </div>
          </div>

          <div>
             <div className="flex justify-between items-center mb-4">
              <p className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em]">2D Planes</p>
              <span className="text-[8px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">6</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['SQUARE', 'RECTANGLE', 'TRIANGLE', 'CIRCLE', 'PENTAGON', 'HEXAGON'] as ShapeType[]).map(t => (
                <button 
                  key={t} onClick={() => addShape(t)}
                  className="bg-zinc-800/40 hover:bg-blue-500 hover:text-white border border-white/5 py-3 rounded-xl text-[9px] font-black transition-all active:scale-95"
                >+ {t}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 bg-black/20 border-t border-white/5 space-y-3">
          <button 
            onClick={handleMerge}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black text-xs shadow-lg shadow-indigo-500/20 transition-all uppercase active:scale-95"
          >
            Merge
          </button>
          <div className="flex gap-2">
            <button 
              onClick={() => { setShapes([]); setSelectedId(null); setToast({msg: 'Scene cleared', type: 'success'}); }}
              className="flex-1 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl font-black text-[9px] uppercase transition-all"
            >Clear</button>
          </div>
        </div>
      </aside>

      {/* CENTER PANEL: VIEWPORT */}
      <main className="flex-1 relative cursor-crosshair bg-[#050505]">
        <Canvas shadows camera={{ position: [12, 12, 12], fov: 40 }}>
          <color attach="background" args={['#050505']} />
          <fog attach="fog" args={['#050505', 15, 50]} />
          <Suspense fallback={null}>
            <Environment preset="city" />
            <ambientLight intensity={0.5} />
            <spotLight position={[15, 20, 10]} angle={0.25} penumbra={1} intensity={2} castShadow />
            
            <group>
              {shapes.map(s => (
                <SceneObject key={s.id} item={s} isSelected={selectedId === s.id} onSelect={setSelectedId} />
              ))}
            </group>

            <Grid infiniteGrid fadeDistance={40} sectionColor="#222" cellColor="#111" sectionThickness={1.5} />
            <ContactShadows position={[0, -0.01, 0]} opacity={0.6} scale={40} blur={2.5} far={10} />
            <OrbitControls makeDefault dampingFactor={0.05} />
          </Suspense>
        </Canvas>

        {/* Global Analytics */}
        <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-xl border border-white/10 px-8 py-4 rounded-2xl flex items-center gap-10 z-20 pointer-events-none shadow-2xl">
            <div className="flex flex-col items-center gap-1">
              <span className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em]">Global Volume</span>
              <span className="text-xl font-mono font-bold text-emerald-400">{globalMetrics.totalVol.toFixed(2)}<span className="text-[10px] ml-1 text-emerald-400/50">u³</span></span>
            </div>
            <div className="w-px h-8 bg-white/10"></div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em]">Global Surface</span>
              <span className="text-xl font-mono font-bold text-blue-400">{globalMetrics.totalArea.toFixed(2)}<span className="text-[10px] ml-1 text-blue-400/50">u²</span></span>
            </div>
        </div>

        {/* Toast */}
        {toast && (
          <div className={`absolute bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full text-xs font-black uppercase tracking-widest shadow-2xl transition-all animate-bounce ${toast.type === 'success' ? 'bg-emerald-500 text-black' : 'bg-red-500 text-white'}`}>
            {toast.msg}
          </div>
        )}
      </main>

      {/* RIGHT PANEL: INSPECTOR */}
      <aside className="w-80 bg-zinc-900/90 backdrop-blur-2xl border-l border-white/5 flex flex-col z-10 shadow-2xl">
        {selectedShape ? (
          <div className="flex flex-col h-full overflow-y-auto custom-scrollbar p-6 space-y-8">
            <div className="flex justify-between items-start border-b border-white/10 pb-6">
              <div>
                <h2 className="text-white font-black text-3xl tracking-tighter">{selectedShape.type}</h2>
                <div className="flex items-center gap-2 mt-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedShape.color }} />
                  <p className="text-[10px] text-zinc-500 font-mono">ID: {selectedShape.id}</p>
                </div>
              </div>
              <button 
                onClick={() => { setShapes(shapes.filter(s => s.id !== selectedId)); setSelectedId(null); }}
                className="bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white p-2 rounded-lg transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em]">Boolean Logic</p>
              <div className="grid grid-cols-3 gap-1 bg-black/40 p-1.5 rounded-xl border border-white/5">
                {(['ADD', 'SUBTRACT', 'INTERSECT'] as OpMode[]).map(o => (
                  <button 
                    key={o} onClick={() => updateSelected({ op: o })}
                    className={`py-2.5 text-[8px] font-black rounded-lg transition-all ${selectedShape.op === o ? 'bg-white text-black shadow-lg' : 'hover:bg-white/10'}`}
                  >{o}</button>
                ))}
              </div>
            </div>

            {/* Transforms */}
            <div className="space-y-8 pt-2">
              <div className="space-y-4">
                <p className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] flex justify-between">
                  <span>Position</span> <span className="text-zinc-700">XYZ</span>
                </p>
                {['X', 'Y', 'Z'].map((axis, i) => (
                  <TransformSlider 
                    key={`pos-${axis}`} label={axis} value={selectedShape.pos[i]} min={-10} max={10} step={0.1} colorClass="accent-white"
                    onChange={(val: number) => {
                      const newPos = [...selectedShape.pos] as [number, number, number];
                      newPos[i] = val; updateSelected({ pos: newPos });
                    }}
                  />
                ))}
              </div>
              <div className="space-y-4">
                <p className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] flex justify-between">
                  <span>Rotation</span> <span className="text-zinc-700">DEG</span>
                </p>
                {['X', 'Y', 'Z'].map((axis, i) => (
                  <TransformSlider 
                    key={`rot-${axis}`} label={axis} value={selectedShape.rot[i] * (180/Math.PI)} min={-180} max={180} step={1} colorClass="accent-white"
                    onChange={(val: number) => {
                      const newRot = [...selectedShape.rot] as [number, number, number];
                      newRot[i] = val * (Math.PI/180); updateSelected({ rot: newRot });
                    }}
                  />
                ))}
              </div>
              <div className="space-y-4">
                <p className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em]">Scale Multiplier</p>
                <TransformSlider 
                  label="S" value={selectedShape.scale} min={0.1} max={5} step={0.1} colorClass="accent-white"
                  onChange={(val: number) => updateSelected({ scale: val })}
                />
              </div>
            </div>

            {/* Output */}
            <div className="mt-auto pt-6 border-t border-white/10">
              <p className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] mb-4">Calculations</p>
              <div className="bg-black/40 p-5 rounded-2xl border border-white/5 space-y-4">
                 <div className="flex justify-between items-center border-b border-white/5 pb-3">
                    <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Volume</span>
                    <span className="font-mono text-sm text-emerald-400 font-bold">{getShapeOutput(selectedShape).volume.toFixed(3)}</span>
                 </div>
                 <div className="flex justify-between items-center">
                    <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Area</span>
                    <span className="font-mono text-sm text-blue-400 font-bold">{getShapeOutput(selectedShape).surfaceArea.toFixed(3)}</span>
                 </div>
              </div>
            </div>

          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-40 px-8">
             <div className="w-16 h-16 border-2 border-dashed border-zinc-500 rounded-2xl rotate-12 mb-8 flex items-center justify-center">
                <div className="w-6 h-6 bg-zinc-500 rounded-full" />
             </div>
             <h3 className="text-sm font-black text-white mb-2 uppercase tracking-widest">Awaiting Selection</h3>
             <p className="text-[10px] text-zinc-400 leading-relaxed font-bold">Click any object to configure.</p>
          </div>
        )}
      </aside>
    </div>
  );
}