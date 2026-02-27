import Geometry from "@/components/Geometry";

export default function GeometryPage() {
    return (
        <div className="flex flex-col items-center justify-center h-screen bg-linear-to-br from-gray-900 to-gray-800 text-white">
            <h1 className="text-5xl font-bold mb-4">Vedic Geometry Lab</h1>
            <p className="text-lg mb-8">Explore the beauty of ancient geometric patterns and their modern applications.</p>
            <Geometry />
        </div>
    )
}