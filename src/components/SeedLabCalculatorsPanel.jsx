import React, { useState } from 'react';
import { Scale, Microwave, Droplets, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
    SCALE_PRECISION_RULES,
    MICROWAVE_2026_STEPS,
    calculateMoistureContent,
    evaluateMicrowaveCycles,
    estimateAcornRehydration
} from '../utils/seedLabCalculators';

const SeedLabCalculatorsPanel = () => {
    const [activeCalcTab, setActiveCalcTab] = useState('mc');

    const [basis, setBasis] = useState('fw');
    const [scalePrecisionG, setScalePrecisionG] = useState('0.01');
    const [wetWeightG, setWetWeightG] = useState('25');
    const [dryWeightG, setDryWeightG] = useState('15');

    const [mwInitialWetG, setMwInitialWetG] = useState('50');
    const [mwCyclesText, setMwCyclesText] = useState('32.5, 29.0, 28.02, 28.0');
    const [mwTargetMcFw, setMwTargetMcFw] = useState('40');

    const [acornCurrentMc, setAcornCurrentMc] = useState('40.5');
    const [acornTargetMc, setAcornTargetMc] = useState('44');
    const [acornTempC, setAcornTempC] = useState('4');

    const mcResult = calculateMoistureContent({
        wetWeightG,
        dryWeightG,
        basis,
        scalePrecisionG
    });

    const parsedCycles = mwCyclesText
        .split(/[\s,;]+/)
        .map((s) => Number(s.replace(',', '.')))
        .filter((n) => Number.isFinite(n) && n > 0);

    const mwResult = evaluateMicrowaveCycles({
        initialWetG: mwInitialWetG,
        cycleWeightsG: parsedCycles,
        targetMcFw: mwTargetMcFw
    });

    const acornResult = estimateAcornRehydration({
        currentMcFw: acornCurrentMc,
        targetMcFw: acornTargetMc,
        tempC: acornTempC
    });

    return (
        <section className="bg-slate-800/60 border border-emerald-500/30 rounded-3xl p-5 md:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-black uppercase text-white">
                        Calculadoras de Laboratorio SeedLab
                    </h2>
                    <p className="text-xs text-slate-400">
                        %MC (FW vs DW), método microondas 2026 y rehidratación controlada de bellotas
                    </p>
                </div>
                <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1 rounded-2xl border border-slate-700">
                    {[
                        { id: 'mc', label: '%MC FW / DW', icon: Scale },
                        { id: 'microwave', label: 'Microondas 2026', icon: Microwave },
                        { id: 'acorn', label: 'Rehidratación Bellotas', icon: Droplets }
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const active = activeCalcTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveCalcTab(tab.id)}
                                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black uppercase transition-all ${active
                                    ? 'bg-emerald-500 text-slate-950'
                                    : 'text-slate-400 hover:text-white'
                                    }`}
                            >
                                <Icon size={14} />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {activeCalcTab === 'mc' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                    <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400">Base de Cálculo</label>
                            <select
                                aria-label="Base de cálculo %MC"
                                value={basis}
                                onChange={(e) => setBasis(e.target.value)}
                                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-xs font-bold text-white outline-none focus:border-emerald-500"
                            >
                                <option value="fw">Base húmeda %mcfw (Semillas: (PH-PS)/PH)</option>
                                <option value="dw">Base seca %mcdw (Sustratos/Arena: (PH-PS)/PS)</option>
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400">Precisión de Báscula</label>
                            <select
                                aria-label="Precisión de báscula"
                                value={scalePrecisionG}
                                onChange={(e) => setScalePrecisionG(e.target.value)}
                                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-xs font-bold text-white outline-none focus:border-emerald-500"
                            >
                                {SCALE_PRECISION_RULES.map((rule) => (
                                    <option key={rule.precisionG} value={String(rule.precisionG)}>
                                        {rule.label} (mín. {rule.minSampleG} g)
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400">Peso Húmedo PH (g)</label>
                            <input
                                type="number"
                                step="0.001"
                                aria-label="Peso húmedo PH (g)"
                                value={wetWeightG}
                                onChange={(e) => setWetWeightG(e.target.value)}
                                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-black text-white outline-none focus:border-emerald-500"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400">Peso Seco PS (g)</label>
                            <input
                                type="number"
                                step="0.001"
                                aria-label="Peso seco PS (g)"
                                value={dryWeightG}
                                onChange={(e) => setDryWeightG(e.target.value)}
                                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-black text-white outline-none focus:border-emerald-500"
                            />
                        </div>
                    </div>

                    <div className="rounded-2xl bg-slate-950/70 border border-slate-700 p-4 space-y-2">
                        {mcResult ? (
                            <>
                                <p className="text-[10px] font-black uppercase text-emerald-400">
                                    Resultado ({mcResult.basis === 'dw' ? '%mcdw sustrato' : '%mcfw semilla'})
                                </p>
                                <p className="text-3xl font-black text-white">{mcResult.mcPct}%</p>
                                <p className="text-xs text-slate-400">Agua evaporada: {mcResult.waterWeightG} g</p>
                                {mcResult.sampleWeightValid ? (
                                    <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                                        <CheckCircle2 size={14} /> Muestra suficiente (≥ {mcResult.minSampleG} g)
                                    </p>
                                ) : (
                                    <p className="flex items-start gap-1.5 text-xs font-bold text-amber-300">
                                        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                                        <span>Muestra insuficiente: pesa ≥ {mcResult.minSampleG} g para esta báscula.</span>
                                    </p>
                                )}
                            </>
                        ) : (
                            <p className="text-xs text-rose-300">Introduce PH ≥ PS &gt; 0 para calcular.</p>
                        )}
                    </div>
                </div>
            )}

            {activeCalcTab === 'microwave' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                    <div className="lg:col-span-2 space-y-3">
                        <ul className="rounded-2xl bg-slate-950/60 border border-slate-700 p-3 space-y-1 text-[11px] text-slate-300">
                            {MICROWAVE_2026_STEPS.map((step, i) => (
                                <li key={i}>• {step}</li>
                            ))}
                        </ul>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase text-slate-400">PH Inicial (g)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    aria-label="PH inicial microondas (g)"
                                    value={mwInitialWetG}
                                    onChange={(e) => setMwInitialWetG(e.target.value)}
                                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-black text-white outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase text-slate-400">Pesadas 4/2/1 min (g)</label>
                                <input
                                    type="text"
                                    aria-label="Pesadas sucesivas por ciclo (g)"
                                    value={mwCyclesText}
                                    onChange={(e) => setMwCyclesText(e.target.value)}
                                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-mono font-bold text-white outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase text-slate-400">Objetivo secado %mcfw</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    aria-label="Objetivo secado %mcfw"
                                    value={mwTargetMcFw}
                                    onChange={(e) => setMwTargetMcFw(e.target.value)}
                                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-black text-white outline-none focus:border-emerald-500"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-2xl bg-slate-950/70 border border-slate-700 p-4 space-y-1.5">
                        {mwResult ? (
                            <>
                                <p className="text-[10px] font-black uppercase text-emerald-400">Control Microondas 2026</p>
                                <p className="text-2xl font-black text-white">{mwResult.currentMcFwPct}% mcfw</p>
                                <p className="text-xs text-slate-300">
                                    {mwResult.isConstantWeight
                                        ? `Peso constante alcanzado (Δ ${mwResult.lastDeltaG} g)`
                                        : mwResult.lastDeltaG !== null
                                            ? `Aún pierde agua (Δ ${mwResult.lastDeltaG} g): repetir 1 min`
                                            : 'Añade ≥ 2 ciclos para confirmar peso constante'}
                                </p>
                                <p className="text-xs font-bold text-teal-300">
                                    Secado testigo restante (0,06 %/h): {mwResult.estimatedDryingHours} h
                                </p>
                            </>
                        ) : (
                            <p className="text-xs text-rose-300">Introduce PH inicial y pesadas por ciclo válidas.</p>
                        )}
                    </div>
                </div>
            )}

            {activeCalcTab === 'acorn' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                    <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400">%mcfw Actual</label>
                            <input
                                type="number"
                                step="0.1"
                                aria-label="%mcfw actual bellota"
                                value={acornCurrentMc}
                                onChange={(e) => setAcornCurrentMc(e.target.value)}
                                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-black text-white outline-none focus:border-emerald-500"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400">%mcfw Objetivo</label>
                            <input
                                type="number"
                                step="0.5"
                                aria-label="%mcfw objetivo bellota"
                                value={acornTargetMc}
                                onChange={(e) => setAcornTargetMc(e.target.value)}
                                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-black text-white outline-none focus:border-emerald-500"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase text-slate-400">Temperatura (°C)</label>
                            <select
                                aria-label="Temperatura de rehidratación"
                                value={acornTempC}
                                onChange={(e) => setAcornTempC(e.target.value)}
                                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-black text-white outline-none focus:border-emerald-500"
                            >
                                <option value="4">4 °C nevera (0,15 %/día)</option>
                                <option value="20">20 °C ambiente/agua (0,30 %/día)</option>
                            </select>
                        </div>
                    </div>

                    <div className="rounded-2xl bg-slate-950/70 border border-slate-700 p-4 space-y-1.5">
                        {acornResult ? (
                            <>
                                <p className="text-[10px] font-black uppercase text-blue-400">Plan de Rehidratación</p>
                                <p className="text-2xl font-black text-white">{acornResult.daysNeeded} días</p>
                                <p className="text-xs text-slate-400">
                                    Déficit: {acornResult.deficitPct}% · Tasa: {acornResult.ratePctPerDay}%/día
                                </p>
                                <p className={`text-xs font-semibold ${acornResult.isLethalRisk ? 'text-rose-300' : 'text-emerald-300'}`}>
                                    {acornResult.recommendation}
                                </p>
                            </>
                        ) : (
                            <p className="text-xs text-rose-300">Introduce un %mcfw válido (0–100).</p>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
};

export default SeedLabCalculatorsPanel;
