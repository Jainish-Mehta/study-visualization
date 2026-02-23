"use client";
import StudyCanvas from "@/components/StudyCanvas";
import { Globe } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  const handleGlobeRoute = () => {
    router.push("/AQI");
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full flex-col items-center justify-between bg-white dark:bg-black sm:items-start">
        <button className="fixed right-10 top-10 z-50 bg-green-200 rounded-2xl p-3 shadow-lg hover:bg-blue-300 transition-colors"
        onClick={handleGlobeRoute}>
          <Globe className="w-6 h-6 text-blue-400 animate-pulse" />
        </button>
        <StudyCanvas />
      </main>
    </div>
  );
}
