import GCD from "@/components/GCD";

export default function GCDPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
        <main className="flex min-h-screen w-full flex-col items-center justify-between bg-white dark:bg-black sm:items-start">
            <GCD/>
        </main>
    </div>
  );
}