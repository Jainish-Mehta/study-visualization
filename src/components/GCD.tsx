'use client'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useState, useRef, useEffect, Suspense, useMemo } from 'react'

// --- 1. TYPES & ALGORITHM LOGIC ---
type AlgoMode = 'SUB' | 'MOD';

type FightStep = {
    attacker: 'A' | 'B';
    defender: 'A' | 'B';
    damage: number;
    newHpA: number;
    newHpB: number;
    prevHpA: number;
    prevHpB: number;
    multiplier: number; // Used for Modulo "Combo Hits"
};

function calculateFightSteps(a: number, b: number, mode: AlgoMode): FightStep[] {
    let hpA = a;
    let hpB = b;
    const steps: FightStep[] = [];

    while (hpA > 0 && hpB > 0 && hpA !== hpB) {
        if (hpA > hpB) {
            if (mode === 'SUB') {
                steps.push({ attacker: 'B', defender: 'A', damage: hpB, prevHpA: hpA, prevHpB: hpB, newHpA: hpA - hpB, newHpB: hpB, multiplier: 1 });
                hpA -= hpB;
            } else {
                // Modulo Mode: Find remainder and multiplier
                const rem = hpA % hpB;
                const mult = Math.floor(hpA / hpB);
                // If remainder is 0, they perfectly divide. The visualizer expects them to equal each other to finish.
                const newA = rem === 0 ? hpB : rem;
                steps.push({ attacker: 'B', defender: 'A', damage: hpA - newA, prevHpA: hpA, prevHpB: hpB, newHpA: newA, newHpB: hpB, multiplier: mult });
                hpA = newA;
            }
        } else {
            if (mode === 'SUB') {
                steps.push({ attacker: 'A', defender: 'B', damage: hpA, prevHpA: hpA, prevHpB: hpB, newHpA: hpA, newHpB: hpB - hpA, multiplier: 1 });
                hpB -= hpA;
            } else {
                const rem = hpB % hpA;
                const mult = Math.floor(hpB / hpA);
                const newB = rem === 0 ? hpA : rem;
                steps.push({ attacker: 'A', defender: 'B', damage: hpB - newB, prevHpA: hpA, prevHpB: hpB, newHpA: hpA, newHpB: newB, multiplier: mult });
                hpB = newB;
            }
        }
    }
    return steps;
}

// --- 2. THE PROCEDURAL BOXER ---
function BlockyFighter({
    id, color, globalMaxHp, currentHp, phase, activeStep, sceneState
}: {
    id: 'A' | 'B', color: string, globalMaxHp: number, currentHp: number, phase: string, activeStep: FightStep | null, sceneState: string
}) {
    const groupRef = useRef<THREE.Group>(null!);
    const bodyRef = useRef<THREE.Group>(null!);
    const rightArmPivot = useRef<THREE.Group>(null!);
    const leftArmPivot = useRef<THREE.Group>(null!);

    const material = useMemo(() => new THREE.MeshStandardMaterial({
        color: color, roughness: 0.3, metalness: 0.2, emissive: color, emissiveIntensity: 0.1
    }), [color]);

    const homeX = id === 'A' ? -3.5 : 3.5;
    const attackX = id === 'A' ? 2.0 : -2.0;
    const windupX = id === 'A' ? -4.5 : 4.5;
    const facingDir = id === 'A' ? Math.PI / 2 : -Math.PI / 2;
    const scale = Math.max(0.3, 2.0 * Math.pow(currentHp / globalMaxHp, 1 / 3));

    useFrame((state, delta) => {
        if (!groupRef.current || !bodyRef.current || !rightArmPivot.current || !leftArmPivot.current) return;

        const isAttacker = activeStep?.attacker === id;
        const isDefender = activeStep?.defender === id;

        let targetX = homeX;
        let targetBodyTilt = 0;
        let targetRightArmRot = 0;
        let targetLeftArmRot = 0;

        if (sceneState === 'RESULT') {
            targetX = id === 'A' ? -1 : 1;
        } else {
            if (isAttacker) {
                if (phase === 'WINDUP') {
                    targetX = windupX;
                    targetBodyTilt = -Math.PI / 8;
                    targetRightArmRot = -Math.PI / 4;
                } else if (phase === 'DASH' || phase === 'IMPACT') {
                    targetX = attackX;
                    targetBodyTilt = Math.PI / 8;
                    targetRightArmRot = Math.PI / 1.8;
                }
            } else if (isDefender && phase === 'IMPACT' && sceneState !== 'RESULT') {
                targetBodyTilt = -Math.PI / 5;
                targetRightArmRot = Math.PI / 4;
                targetLeftArmRot = Math.PI / 4;
            }
        }

        groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, delta * 12);
        groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, scale, delta * 8));
        bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, targetBodyTilt, delta * 15);
        rightArmPivot.current.rotation.x = THREE.MathUtils.lerp(rightArmPivot.current.rotation.x, targetRightArmRot, delta * 25);
        leftArmPivot.current.rotation.x = THREE.MathUtils.lerp(leftArmPivot.current.rotation.x, targetLeftArmRot, delta * 15);

        if (phase === 'IMPACT' && isDefender && sceneState !== 'RESULT') {
            material.emissiveIntensity = 1.5;
            material.color.set('#ffffff');
            groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, homeX + (id === 'A' ? -0.5 : 0.5), delta * 20);
        } else {
            material.emissiveIntensity = THREE.MathUtils.lerp(material.emissiveIntensity, 0.1, delta * 5);
            material.color.set(color);
        }
    });

    return (
        <group ref={groupRef} position={[homeX, 1.5, 0]} castShadow>
            <group ref={bodyRef} rotation={[0, facingDir, 0]}>
                <mesh position={[0, 1.2, 0]} material={material} castShadow><boxGeometry args={[0.6, 0.6, 0.6]} /></mesh>
                <mesh position={[0, 0.3, 0]} material={material} castShadow><boxGeometry args={[0.8, 1.0, 0.4]} /></mesh>
                <group ref={leftArmPivot} position={[-0.55, 0.7, 0]}>
                    <mesh position={[0, -0.4, 0]} material={material} castShadow><boxGeometry args={[0.25, 0.9, 0.25]} /></mesh>
                </group>
                <group ref={rightArmPivot} position={[0.55, 0.7, 0]}>
                    <mesh position={[0, -0.4, 0]} material={material} castShadow><boxGeometry args={[0.25, 0.9, 0.25]} /></mesh>
                    <mesh position={[0, -0.85, 0.1]} material={material} castShadow><boxGeometry args={[0.35, 0.35, 0.4]} /></mesh>
                </group>
                <mesh position={[-0.2, -0.6, 0]} material={material} castShadow><boxGeometry args={[0.3, 0.8, 0.3]} /></mesh>
                <mesh position={[0.2, -0.6, 0]} material={material} castShadow><boxGeometry args={[0.3, 0.8, 0.3]} /></mesh>
            </group>
        </group>
    );
}

// --- 3. MAIN UI WRAPPER ---
export default function GCDArena() {
    const [algoMode, setAlgoMode] = useState<AlgoMode>('SUB');
    const [inputA, setInputA] = useState(105);
    const [inputB, setInputB] = useState(45);

    const [sceneState, setSceneState] = useState<'MENU' | 'FIGHTING' | 'RESULT'>('MENU');

    const [steps, setSteps] = useState<FightStep[]>([]);
    const [stepIndex, setStepIndex] = useState(0);
    const [phase, setPhase] = useState<'REST' | 'WINDUP' | 'DASH' | 'IMPACT' | 'RETREAT'>('REST');

    const [displayHpA, setDisplayHpA] = useState(105);
    const [displayHpB, setDisplayHpB] = useState(45);
    const [finalGcd, setFinalGcd] = useState<number | null>(null);

    const [showLog, setShowLog] = useState(false);
    const logContainerRef = useRef<HTMLDivElement>(null);

    const globalMaxHp = Math.max(inputA, inputB);

    const handleInputChange = (setter: React.Dispatch<React.SetStateAction<number>>, value: string) => {
        let parsed = parseInt(value);
        if (isNaN(parsed) || parsed < 1) parsed = 1;
        setter(parsed);
    };

    const startFight = () => {
        const calculatedSteps = calculateFightSteps(inputA, inputB, algoMode);
        setSteps(calculatedSteps);

        setDisplayHpA(inputA);
        setDisplayHpB(inputB);
        setStepIndex(0);
        setPhase('REST');
        setShowLog(true);
        setSceneState('FIGHTING');

        if (calculatedSteps.length === 0) {
            setFinalGcd(inputA);
            setSceneState('RESULT');
        }
    };

    useEffect(() => {
        if (sceneState !== 'FIGHTING') return;

        const currentStep = steps[stepIndex];
        if (!currentStep) {
            setFinalGcd(displayHpA);
            setTimeout(() => setSceneState('RESULT'), 1000);
            return;
        }

        const t1 = setTimeout(() => setPhase('WINDUP'), 200);
        const t2 = setTimeout(() => setPhase('DASH'), 500);
        const t3 = setTimeout(() => {
            setPhase('IMPACT');
            setDisplayHpA(currentStep.newHpA);
            setDisplayHpB(currentStep.newHpB);
        }, 650);
        const t4 = setTimeout(() => setPhase('RETREAT'), 900);
        const t5 = setTimeout(() => setPhase('REST'), 1200);
        const t6 = setTimeout(() => { setStepIndex(prev => prev + 1); }, 1500);

        return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); clearTimeout(t5); clearTimeout(t6); };
    }, [sceneState, stepIndex, steps, displayHpA]);

    useEffect(() => {
        if (logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
    }, [stepIndex, sceneState, showLog]);

    const pctA = Math.max(0, (displayHpA / inputA) * 100);
    const pctB = Math.max(0, (displayHpB / inputB) * 100);

    return (
        <div className="fixed inset-0 w-screen h-screen bg-[#05050a] overflow-hidden font-sans select-none z-0">

            {/* --- UI: COMBAT LOG POPUP --- */}
            {sceneState !== 'MENU' && (
                <div className={`absolute top-32 bottom-8 right-0 w-80 bg-black/80 backdrop-blur-md border-l-2 border-white/10 z-60 flex flex-col transition-transform duration-500 ease-in-out ${showLog ? 'translate-x-0' : 'translate-x-full'}`}>
                    <button
                        onClick={() => setShowLog(!showLog)}
                        className="absolute -left-12 top-4 w-12 h-24 bg-black/80 backdrop-blur-md border-y-2 border-l-2 border-white/10 rounded-l-xl flex flex-col items-center justify-center text-white/50 hover:text-white transition-colors"
                    >
                        <span className="font-black text-xl mb-1">{showLog ? '▶' : '◀'}</span>
                        <span className="text-[10px] font-bold tracking-widest writing-vertical rotate-180" style={{ writingMode: 'vertical-rl' }}>LOG</span>
                    </button>

                    <div className="p-4 border-b-2 border-white/5">
                        <h3 className="text-emerald-400 font-black tracking-[0.2em] text-sm">COMBAT LOG</h3>
                        <p className="text-white/30 text-xs font-mono mt-1">Algorithm: {algoMode === 'SUB' ? 'Subtraction' : 'Modulo'}</p>
                    </div>

                    <div ref={logContainerRef} className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-xs">
                        {steps.map((s, i) => {
                            const isActive = i === stepIndex && sceneState === 'FIGHTING';
                            const isPast = i < stepIndex || sceneState === 'RESULT';
                            const isFuture = i > stepIndex && sceneState === 'FIGHTING';
                            if (isFuture) return null;

                            return (
                                <div key={i} className={`p-3 rounded-lg border-2 transition-all duration-300 ${isActive ? 'border-amber-500 bg-amber-500/10 text-white shadow-[0_0_15px_rgba(245,158,11,0.2)]' : isPast ? 'border-white/5 text-white/40 bg-white/5' : ''}`}>
                                    <div className="flex justify-between mb-1 opacity-50 text-[10px]">
                                        <span>ROUND {i + 1}</span>
                                        <span className={s.multiplier > 1 ? 'text-red-400 font-bold' : ''}>
                                            {s.multiplier > 1 ? `COMBO x${s.multiplier}!` : `${s.attacker} hits ${s.defender}`}
                                        </span>
                                    </div>

                                    {/* Show formula based on Mode */}
                                    <div className="font-bold text-sm tracking-widest">
                                        {algoMode === 'SUB'
                                            ? `${s.defender} = ${s.defender} - ${s.attacker}`
                                            : `${s.defender} = ${s.defender} % ${s.attacker}`
                                        }
                                    </div>
                                    <div className="mt-1">
                                        {algoMode === 'SUB'
                                            ? `${s.defender === 'A' ? s.prevHpA : s.prevHpB} - ${s.damage}`
                                            : `${s.defender === 'A' ? s.prevHpA : s.prevHpB} - (${s.attacker === 'A' ? s.prevHpA : s.prevHpB} × ${s.multiplier})`
                                        }
                                        {' '} = <span className={isActive ? 'text-amber-400 font-bold' : ''}>{s.defender === 'A' ? s.newHpA : s.newHpB}</span>
                                    </div>
                                </div>
                            );
                        })}

                        {sceneState === 'RESULT' && (
                            <div className="p-4 rounded-lg border-2 border-emerald-500 bg-emerald-500/20 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)] mt-4 animate-in fade-in slide-in-from-bottom-4">
                                <div className="text-[10px] opacity-70 mb-1 tracking-widest">MATCH FINISHED</div>
                                <div className="font-black text-lg">GCD = {finalGcd}</div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* --- UI: HP BARS --- */}
            {sceneState !== 'MENU' && (
                <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start z-50 pointer-events-none transition-opacity duration-1000">
                    <div className="w-[35%] flex flex-col gap-2">
                        <div className="flex justify-between items-baseline px-2">
                            <span className="text-emerald-400 font-black text-2xl italic tracking-wider drop-shadow-md">VALUE A</span>
                            <span className="text-white font-bold text-3xl drop-shadow-md">{displayHpA}</span>
                        </div>
                        <div className="h-6 w-full bg-black/60 border-2 border-emerald-900 rounded-r-lg overflow-hidden flex justify-end">
                            <div className="h-full bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.6)] transition-all duration-500 ease-out" style={{ width: `${pctA}%` }} />
                        </div>
                    </div>

                    <div className="text-white/30 font-black text-4xl italic mt-6 drop-shadow-md">VS</div>

                    <div className="w-[35%] flex flex-col gap-2">
                        <div className="flex justify-between items-baseline px-2 flex-row-reverse">
                            <span className="text-amber-400 font-black text-2xl italic tracking-wider drop-shadow-md">VALUE B</span>
                            <span className="text-white font-bold text-3xl drop-shadow-md">{displayHpB}</span>
                        </div>
                        <div className="h-6 w-full bg-black/60 border-2 border-amber-900 rounded-l-lg overflow-hidden">
                            <div className="h-full bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.6)] transition-all duration-500 ease-out" style={{ width: `${pctB}%` }} />
                        </div>
                    </div>
                </div>
            )}

            {/* --- UI: INPUT MENU --- */}
            {sceneState === 'MENU' && (
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
                    <h1 className="text-6xl font-black text-white italic tracking-tighter mb-2 drop-shadow-2xl">GCD ARENA</h1>

                    {/* THE NEW ALGORITHM TOGGLE SWITCH */}
                    <div className="flex items-center gap-4 mb-10">
                        <span className={`text-sm tracking-widest uppercase font-bold transition-colors ${algoMode === 'SUB' ? 'text-emerald-400' : 'text-white/30'}`}>Subtraction</span>
                        <button
                            onClick={() => setAlgoMode(m => m === 'SUB' ? 'MOD' : 'SUB')}
                            className="relative w-16 h-8 bg-white/10 rounded-full border border-white/20 transition-all flex items-center px-1 cursor-pointer hover:bg-white/20"
                        >
                            <div className={`w-6 h-6 bg-white rounded-full shadow-lg transition-transform duration-300 ${algoMode === 'MOD' ? 'translate-x-8' : 'translate-x-0'}`} />
                        </button>
                        <span className={`text-sm tracking-widest uppercase font-bold transition-colors ${algoMode === 'MOD' ? 'text-amber-400' : 'text-white/30'}`}>Modulo</span>
                    </div>

                    <div className="flex items-center gap-8 bg-black/60 p-8 rounded-3xl border border-white/10 shadow-2xl">
                        <div className="flex flex-col items-center">
                            <label className="text-emerald-400 font-bold mb-2 tracking-widest">FIGHTER A</label>
                            <input type="number" min="1" value={inputA} onChange={e => handleInputChange(setInputA, e.target.value)} className="w-32 bg-emerald-950/30 border-2 border-emerald-500/50 rounded-xl py-4 text-center text-white font-black text-4xl outline-none focus:border-emerald-400 transition-colors" />
                        </div>
                        <span className="text-white/20 text-5xl font-black italic">VS</span>
                        <div className="flex flex-col items-center">
                            <label className="text-amber-400 font-bold mb-2 tracking-widest">FIGHTER B</label>
                            <input type="number" min="1" value={inputB} onChange={e => handleInputChange(setInputB, e.target.value)} className="w-32 bg-amber-950/30 border-2 border-amber-500/50 rounded-xl py-4 text-center text-white font-black text-4xl outline-none focus:border-amber-400 transition-colors" />
                        </div>
                    </div>
                    <button onClick={startFight} className="mt-12 bg-white text-black px-12 py-4 rounded-full font-black text-2xl tracking-widest uppercase hover:scale-105 hover:bg-slate-200 transition-all active:scale-95 shadow-[0_0_40px_rgba(255,255,255,0.3)]">FIGHT!</button>
                </div>
            )}

            {/* --- UI: RESULT SCREEN --- */}
            {sceneState === 'RESULT' && (
                <div className="absolute top-24 left-0 right-0 z-40 flex flex-col items-center justify-start pointer-events-none animate-in fade-in duration-1000">
                    <p className="text-emerald-400 font-bold tracking-[0.5em] mb-4 drop-shadow-md">MATCH OVER</p>
                    <h2 className="text-white text-7xl font-black italic drop-shadow-[0_0_50px_rgba(255,255,255,0.5)] mb-8">
                        GCD IS {finalGcd}
                    </h2>
                    <button onClick={() => { setSceneState('MENU'); setShowLog(false); }} className="pointer-events-auto bg-black/40 backdrop-blur-md border-2 border-white/30 text-white px-8 py-3 rounded-full font-bold hover:bg-white hover:text-black transition-all">REMATCH</button>
                </div>
            )}

            {/* --- 3D CANVAS --- */}
            <Suspense fallback={null}>
                <Canvas camera={{ position: [0, 0, 14], fov: 40 }} dpr={[1, 2]}>
                    <ambientLight intensity={1} />
                    <directionalLight position={[5, 10, 5]} intensity={2} />

                    {/* We wrapped the fighters and the floor in a group and shifted Y down by -2 */}
                    <group position={[0, -2, 0]}>
                        <BlockyFighter id="A" color="#10b981" globalMaxHp={globalMaxHp} currentHp={displayHpA} phase={phase} activeStep={steps[stepIndex] || null} sceneState={sceneState} />
                        <BlockyFighter id="B" color="#f59e0b" globalMaxHp={globalMaxHp} currentHp={displayHpB} phase={phase} activeStep={steps[stepIndex] || null} sceneState={sceneState} />

                        <mesh position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                            <planeGeometry args={[50, 50]} />
                            <meshBasicMaterial color="#050508" />
                        </mesh>
                        <ContactShadows position={[0, -0.49, 0]} opacity={0.8} scale={20} blur={2} far={4} color="#000000" />
                    </group>

                    <OrbitControls makeDefault enableZoom={true} maxPolarAngle={Math.PI / 2 - 0.05} minDistance={5} maxDistance={25} />
                </Canvas>
            </Suspense>
        </div>
    );
}