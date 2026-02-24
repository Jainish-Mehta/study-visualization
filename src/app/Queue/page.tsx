import Queue from "@/components/Queue";

export default function QueuePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
        <main className="flex min-h-screen w-full flex-col items-center justify-between bg-white dark:bg-black sm:items-start">
            <Queue/>
        </main>
    </div>
  );
}