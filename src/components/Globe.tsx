'use client'
import { useEffect, useState, useMemo, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Sphere, Stars, useTexture, Html } from '@react-three/drei'
import * as THREE from 'three'
import { getAQIData } from '@/lib/fetchData'
import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'

function Scene({ data, onSelectCity }: { data: any[], onSelectCity: (city: any) => void }) {
  // Reliable high-vibrancy textures
  const earthTexture = useTexture('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg')
  
  const heatmapTexture = useMemo(() => {
    if (data.length === 0) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 2048; canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Smooth blur for "rolling hills" elevation
    ctx.filter = 'blur(45px)'; 

    data.forEach(p => {
      const x = (p.lon + 180) * (canvas.width / 360);
      const y = (90 - p.lat) * (canvas.height / 180);

      let color = "rgba(0,0,0,0)";
      if (p.aqi >= 500) color = "rgba(255, 30, 30, 1)";
      else if (p.aqi >= 200) color = "rgba(255, 120, 0, 0.8)";
      else if (p.aqi >= 100) color = "rgba(255, 255, 0, 0.6)";
      else if (p.aqi >= 50) color = "rgba(200, 255, 200, 0.4)";

      const grad = ctx.createRadialGradient(x, y, 0, x, y, 280);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    });

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }, [data]);

  return (
    <>
      {/* Lights optimized for texture vibrancy */}
      <ambientLight intensity={2.8} />
      <pointLight position={[10, 10, 10]} intensity={3} />
      <directionalLight position={[-5, 5, 5]} intensity={2} />
      
      {/* Base Earth: Clear and visible */}
      <Sphere args={[5,128, 128]}>
        <meshStandardMaterial 
          map={earthTexture} 
          roughness={1} 
          metalness={0} 
        />
      </Sphere>

      {/* Elevated Glowing Shell */}
      {heatmapTexture && (
        <Sphere args={[5.05, 128, 128]}>
          <meshStandardMaterial 
            map={heatmapTexture}
            displacementMap={heatmapTexture}
            displacementScale={1.3}
            transparent={true}
            opacity={0.7}
            blending={THREE.AdditiveBlending} // This makes it glow and stay transparent
            depthWrite={false}
          />
        </Sphere>
      )}

      {/* Interactive Hubs */}
      {data.map((p, i) => (
        <mesh 
          key={i} 
          position={get3DPos(p.lat, p.lon, 5.2)} 
          onClick={(e) => { e.stopPropagation(); onSelectCity(p); }}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = 'default')}
        >
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshBasicMaterial color="white" transparent opacity={0.4} />
        </mesh>
      ))}

      <OrbitControls autoRotate autoRotateSpeed={0.3} enablePan={false} minDistance={7} maxDistance={20} />
      <Stars count={4000} factor={4} fade speed={1} />
    </>
  )
}

function get3DPos(lat: number, lon: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return [
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  ] as [number, number, number];
}

export default function Globe() {
  const [data, setData] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);

  useEffect(() => {
    getAQIData().then(setData);
  }, []);

  const router = useRouter();

  const handleBack = () => {
    router.replace("/");
  };

  return (
    <div className="fixed inset-0 h-screen w-screen bg-black overflow-hidden">
        <button>
            <ArrowLeft className="absolute left-10 top-10 z-50 w-6 h-6 text-white opacity-50 hover:opacity-100" onClick={handleBack}/>
        </button>
      <Suspense fallback={<div className="flex h-full w-full items-center justify-center text-white">Loading Earth...</div>}>
        <Canvas camera={{ position: [0, 0, 15] }} dpr={[1, 2]}>
          <Scene data={data} onSelectCity={setSelected} />
        </Canvas>
      </Suspense>

      {/* UI PANEL */}
      {selected && (
        <div className="absolute bottom-10 right-10 z-50 w-80 rounded-4xl border border-white/20 bg-black/40 p-8 backdrop-blur-3xl text-white shadow-2xl transition-all duration-500">
          <button onClick={() => setSelected(null)} className="absolute right-6 top-6 opacity-50 hover:opacity-100">✕</button>
          <p className="text-xs uppercase tracking-[0.2em] opacity-50">Global Monitoring</p>
          <h2 className="text-3xl font-bold mt-2">{selected.name}</h2>
          
          <div className="mt-8 flex items-center gap-6">
            <div 
              className="flex h-20 w-20 items-center justify-center rounded-2xl text-3xl font-black text-black"
              style={{ backgroundColor: selected.aqi > 150 ? '#ff3e3e' : selected.aqi > 100 ? '#ffb800' : '#00ff85' }}
            >
              {selected.aqi}
            </div>
            <div>
              <p className="text-xl font-bold italic tracking-tight">
                {selected.aqi > 150 ? 'UNHEALTHY' : selected.aqi > 100 ? 'MODERATE' : 'GOOD'}
              </p>
              <p className="text-xs opacity-50 mt-1">Air Quality Index (AQI)</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}