"use client";
import StudyCanvas from "@/components/StudyCanvas";
import { AreaChart, Calculator, Circle, CircleDashed, Divide, Globe, ListOrdered, RotateCw, Shapes } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  const handleGlobeRoute = () => router.push("/AQI");
  const handleGCDRoute = () => router.push("/GCD");
  const handleShapeRoute = () => router.push("/Shapes");
  const handleQueueRoute = () => router.push("/Queue");
  const handleCalculusRoute = () => router.push("/Calculus");
  const handleGeometryRoute = () => router.push("/Geometry");

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full flex-col items-center justify-between bg-white dark:bg-black sm:items-start relative">
        
        {/* --- GRID NAVIGATION MENU --- */}
        <div className="fixed right-8 top-8 z-50 grid grid-cols-2 gap-3 bg-white/50 dark:bg-black/50 backdrop-blur-md p-3 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xl">
          
          <button 
            className="bg-green-200 rounded-2xl p-4 shadow-sm hover:scale-105 hover:bg-blue-300 transition-all flex items-center justify-center group"
            onClick={handleGlobeRoute}
            title="AQI Globe"
          >
            <Globe className="w-6 h-6 text-blue-500 group-hover:animate-pulse" />
          </button>
          
          <button 
            className="bg-green-200 rounded-2xl p-4 shadow-sm hover:scale-105 hover:bg-blue-300 transition-all flex items-center justify-center group"
            onClick={handleGCDRoute}
            title="Euclidean GCD"
          >
            <Divide className="w-6 h-6 text-blue-500 group-hover:animate-pulse" />
          </button>
          
          <button 
            className="bg-green-200 rounded-2xl p-4 shadow-sm hover:scale-105 hover:bg-blue-300 transition-all flex items-center justify-center group"
            onClick={handleShapeRoute}
            title="Vedic Geometry"
          >
            <AreaChart className="w-6 h-6 text-blue-500 group-hover:animate-pulse" />
          </button>
          
          <button 
            className="bg-green-200 rounded-2xl p-4 shadow-sm hover:scale-105 hover:bg-blue-300 transition-all flex items-center justify-center group"
            onClick={handleQueueRoute}
            title="Circular Queue"
          >
            <CircleDashed className="w-6 h-6 text-blue-500 group-hover:animate-pulse" />
          </button>

          <button 
            className="bg-green-200 rounded-2xl p-4 shadow-sm hover:scale-105 hover:bg-blue-300 transition-all flex items-center justify-center group"
            onClick={handleCalculusRoute}
            title="Calculus Visualizer"
          >
            <Calculator className="w-6 h-6 text-blue-500 group-hover:animate-pulse" />
          </button>

          <button 
            className="bg-green-200 rounded-2xl p-4 shadow-sm hover:scale-105 hover:bg-blue-300 transition-all flex items-center justify-center group"
            onClick={handleGeometryRoute}
            title="Geometry"
          >
            <Shapes className="w-6 h-6 text-blue-500 group-hover:animate-pulse" />
          </button>

        </div>

        <StudyCanvas />
      </main>
    </div>
  );
}