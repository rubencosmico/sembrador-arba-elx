import React, { useState, useEffect } from 'react';
import {
    X, Camera, Save, Check, AlertTriangle, Sprout,
    Sun, BookOpen, ChevronDown, Scissors, Tag
} from 'lucide-react';
import { compressImage } from '../utils/imageUtils';
import {
    CHECKUP_STATUS_LIST,
    GROWTH_STAGES,
    CHECKUP_CAUSES,
    CHECKUP_PHASES,
    SUNLIGHT_PCT_OPTIONS,
    WEED_COMPETITION_LEVELS,
    VIGOR_OPTIONS,
    COTYLEDON_FIELD_GUIDE,
    isQuercusSpecies,
    getNextCheckupPhase,
    extractInheritedCheckupDefaults
} from '../utils/monitoringUtils';
import { resolveSeedProtocolGuidance } from '../utils/sowingUtils';
import { useToast } from './ui/ToastProvider';

const CheckupFormModal = ({ log, previousCheckups = [], onClose, onSave, isSaving = false }) => {
    const isQuercus = isQuercusSpecies(log?.seedName);
    const protocolGuidance = log
        ? resolveSeedProtocolGuidance({ protocolId: log.protocolId, species: log.seedName })
        : null;
    const inherited = extractInheritedCheckupDefaults(previousCheckups);

    const [phase, setPhase] = useState(() => getNextCheckupPhase(previousCheckups, log?.seedName));
    const { toast } = useToast();
    const [status, setStatus] = useState('alive');
    const [survivingCount, setSurvivingCount] = useState(1);
    const [deadCount, setDeadCount] = useState(0);
    const [halfAliveCount, setHalfAliveCount] = useState(0);
    const [growthStage, setGrowthStage] = useState('seedling');
    const [vigor, setVigor] = useState('normal');
    const [sunlightSpringPct, setSunlightSpringPct] = useState(inherited.sunlightSpringPct);
    const [sunlightSummerPct, setSunlightSummerPct] = useState(inherited.sunlightSummerPct);
    const [weedCompetition, setWeedCompetition] = useState(inherited.weedCompetition);
    const [weeded15cm, setWeeded15cm] = useState(false);
    const [showCotyledonGuide, setShowCotyledonGuide] = useState(false);
    const [showAdvancedS2S, setShowAdvancedS2S] = useState(Boolean(inherited.inheritedFromPhase));
    const [causes, setCauses] = useState([]);
    const [notes, setNotes] = useState('');
    const [photoDataUrl, setPhotoDataUrl] = useState(null);
    const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);

    useEffect(() => {
        if (!log) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [log, onClose]);

    if (!log) return null;

    const toggleCause = (causeId) => {
        setCauses((prev) =>
            prev.includes(causeId)
                ? prev.filter((id) => id !== causeId)
                : [...prev, causeId]
        );
    };

    const handlePhotoChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsProcessingPhoto(true);
        try {
            const compressed = await compressImage(file);
            setPhotoDataUrl(compressed);
        } catch (err) {
            console.error('Error compressing checkup photo', err);
            toast({ type: 'error', message: 'Error al procesar la imagen.' });
        } finally {
            setIsProcessingPhoto(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const normalizedDeadCount = deadCount > 0 ? deadCount : (status === 'dead' ? 1 : 0);
        await onSave({
            phase: phase || null,
            status,
            survivingCount: status === 'alive' ? survivingCount : 0,
            deadCount: normalizedDeadCount,
            halfAliveCount: halfAliveCount > 0 ? halfAliveCount : 0,
            growthStage: status === 'alive' ? growthStage : null,
            vigor: status === 'alive' ? vigor : null,
            sunlightSpringPct: typeof sunlightSpringPct === 'number' ? sunlightSpringPct : null,
            sunlightSummerPct: typeof sunlightSummerPct === 'number' ? sunlightSummerPct : null,
            weedCompetition: typeof weedCompetition === 'number' ? weedCompetition : null,
            weeded15cm: Boolean(weeded15cm),
            causes,
            notes: notes.trim(),
            photoDataUrl
        });
    };

    const originalPhoto = log.photoUrl && log.photoUrl !== 'PENDING' ? log.photoUrl : log.photo;
    const hasInheritedValues =
        inherited.sunlightSpringPct !== null ||
        inherited.sunlightSummerPct !== null ||
        inherited.weedCompetition !== null;
    const showMortalityCounts = phase !== 'T1' || status === 'dead' || isQuercus;

    return (
        <div
            className="fixed inset-0 z-[120] flex items-start sm:items-center justify-center bg-slate-950/90 p-3 sm:p-4 backdrop-blur-xl animate-fade-in"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="checkup-modal-title"
                className="relative flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900 text-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/10 bg-slate-900 px-6 py-5 md:px-8 text-left">
                    <div className="min-w-0">
                        <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-400">
                            <Sprout size={12} />
                            Revisión en Campo
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h3 id="checkup-modal-title" className="text-xl sm:text-2xl font-black uppercase leading-tight text-white">
                                {log.seedName || 'Punto de siembra'}
                            </h3>
                            {log.markerCode && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-black text-emerald-300">
                                    <Tag size={11} />
                                    {log.markerCode}
                                </span>
                            )}
                        </div>
                        <p className="mt-1 text-xs font-medium text-slate-400">
                            {log.microsite || 'Sin micrositio'} • Orientación {log.orientation || '-'} • {log.holeCount || 1} golpe(s)
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar revisión"
                        className="shrink-0 rounded-xl bg-white/5 p-2.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 text-left">

                    {previousCheckups.length > 0 && hasInheritedValues && (
                        <div className="rounded-2xl border border-teal-500/30 bg-teal-500/10 p-3 text-xs text-teal-200">
                            Pre-carga desde {inherited.inheritedFromPhase || 'revisión previa'}: insolación y herbáceas heredadas automáticamente. Ajusta solo si cambió en campo.
                        </div>
                    )}

                    {/* Phase T1..T6 selector */}
                    <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Campaña / Fase de Revisión
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                            {CHECKUP_PHASES.map((item) => {
                                const active = phase === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setPhase(item.id)}
                                        aria-pressed={active}
                                        className={`rounded-xl border px-2 py-2 text-[11px] font-black uppercase transition-all ${active
                                            ? 'border-emerald-400 bg-emerald-500 text-slate-950 shadow-md'
                                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                                            }`}
                                    >
                                        {item.id}
                                    </button>
                                );
                            })}
                        </div>
                        {isQuercus && phase === 'T2' && (
                            <p className="text-[11px] font-medium text-amber-300">
                                Flujo Quercus: en T2 puedes estimar germinación sin T1 anotando vivas + medio vivas + secas.
                            </p>
                        )}
                    </div>

                    {/* Offline Cotyledon Identification Guide */}
                    <div className="rounded-2xl border border-white/10 bg-slate-950/50">
                        <button
                            type="button"
                            onClick={() => setShowCotyledonGuide((prev) => !prev)}
                            aria-expanded={showCotyledonGuide}
                            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-black uppercase tracking-wide text-emerald-300"
                        >
                            <span className="flex items-center gap-2">
                                <BookOpen size={14} />
                                Guía offline de cotiledones
                            </span>
                            <ChevronDown
                                size={16}
                                className={`transition-transform ${showCotyledonGuide ? 'rotate-180' : ''}`}
                            />
                        </button>
                        {showCotyledonGuide && (
                            <div className="space-y-2.5 border-t border-white/10 px-4 py-3 text-xs">
                                {protocolGuidance?.cotyledonIdTip && (
                                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-200">
                                        <span className="block text-[10px] font-black uppercase tracking-widest text-emerald-400">
                                            Especie del golpe ({protocolGuidance.commonName})
                                        </span>
                                        <p className="mt-1 font-medium">{protocolGuidance.cotyledonIdTip}</p>
                                    </div>
                                )}
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {COTYLEDON_FIELD_GUIDE.map((card) => (
                                        <div key={card.id} className="rounded-xl border border-white/10 bg-slate-900 p-2.5">
                                            <p className="font-black text-white">{card.species}</p>
                                            <p className="mt-0.5 font-bold text-emerald-300">{card.keyTrait}</p>
                                            <p className="mt-0.5 text-[11px] text-slate-400">{card.lookAlikeWarning}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {originalPhoto && (
                        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/60 p-3">
                            <img
                                src={originalPhoto}
                                alt="Foto original de siembra"
                                className="h-16 w-16 shrink-0 rounded-xl object-cover"
                            />
                            <div className="min-w-0">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                    Referencia Original (T=0)
                                </p>
                                <p className="mt-0.5 line-clamp-2 text-xs text-slate-300">
                                    {log.notes || 'Usa esta foto para confirmar el hoyo exacto junto a la nodriza.'}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Status 1-tap selector */}
                    <div className="space-y-2.5">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                            1. Estado Observado
                        </label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {CHECKUP_STATUS_LIST.map((item) => {
                                const isSelected = status === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setStatus(item.id)}
                                        aria-pressed={isSelected}
                                        className={`flex items-center justify-between rounded-2xl border p-3.5 text-left text-xs font-black uppercase tracking-wide transition-all ${isSelected
                                            ? `${item.pillClass} border-transparent shadow-lg`
                                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                                            }`}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <span
                                                className="h-3 w-3 shrink-0 rounded-full border border-white/50"
                                                style={{ backgroundColor: item.color }}
                                            />
                                            {item.label}
                                        </span>
                                        {isSelected && <Check size={16} />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Details when alive */}
                    {status === 'alive' && (
                        <div className="space-y-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                            <div className="space-y-2">
                                <label className="block text-[10px] font-black uppercase tracking-widest text-emerald-400">
                                    Plántulas vivas observadas (de {log.quantity || '1'} sem./hoyo)
                                </label>
                                <div className="flex gap-2">
                                    {[1, 2, 3, 4, 5].map((count) => (
                                        <button
                                            key={count}
                                            type="button"
                                            onClick={() => setSurvivingCount(count)}
                                            className={`flex-1 rounded-xl py-2.5 text-xs font-black transition-all ${survivingCount === count
                                                ? 'bg-emerald-500 text-slate-950 shadow-md'
                                                : 'bg-slate-900 text-slate-400 hover:text-white'
                                                }`}
                                        >
                                            {count === 5 ? '5+' : count}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="block text-[10px] font-black uppercase tracking-widest text-emerald-400">
                                    Desarrollo / Altura
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {GROWTH_STAGES.map((stage) => (
                                        <button
                                            key={stage.id}
                                            type="button"
                                            onClick={() => setGrowthStage(stage.id)}
                                            className={`rounded-xl border px-3 py-2 text-left text-[11px] font-bold transition-all ${growthStage === stage.id
                                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                                                : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                                                }`}
                                        >
                                            {stage.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {showAdvancedS2S && (
                            <div className="space-y-2">
                                <label className="block text-[10px] font-black uppercase tracking-widest text-emerald-400">
                                    Vigor de Plántula
                                </label>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    {VIGOR_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setVigor(opt.id)}
                                            aria-pressed={vigor === opt.id}
                                            className={`rounded-xl border px-3 py-2 text-left text-[11px] font-bold transition-all ${vigor === opt.id
                                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                                                : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                                                }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            )}
                        </div>
                    )}

                    {/* Secas / Medio vivas count (T2+ or Quercus or dead) */}
                    {showMortalityCounts && (
                        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                            <div>
                                <label
                                    htmlFor="checkup-dead-count"
                                    className="block text-[10px] font-black uppercase tracking-widest text-slate-400"
                                >
                                    Secas (ud.)
                                </label>
                                <input
                                    id="checkup-dead-count"
                                    type="number"
                                    min={0}
                                    max={1000}
                                    value={deadCount}
                                    onChange={(e) => setDeadCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm font-black text-white outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div>
                                <label
                                    htmlFor="checkup-half-alive-count"
                                    className="block text-[10px] font-black uppercase tracking-widest text-slate-400"
                                >
                                    Medio vivas (Quercus)
                                </label>
                                <input
                                    id="checkup-half-alive-count"
                                    type="number"
                                    min={0}
                                    max={1000}
                                    value={halfAliveCount}
                                    onChange={(e) => setHalfAliveCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm font-black text-white outline-none focus:border-emerald-500"
                                />
                            </div>
                        </div>
                    )}

                    {/* Semillistas ecological microsite metrics + stressors (progressive disclosure) */}
                    <div className="rounded-2xl border border-white/10 bg-slate-950/50 overflow-hidden">
                        <button
                            type="button"
                            aria-expanded={showAdvancedS2S}
                            onClick={() => setShowAdvancedS2S((prev) => !prev)}
                            className="flex w-full items-center justify-between gap-2 p-4 text-left text-xs font-black uppercase tracking-wider text-slate-200 hover:bg-white/5 transition-colors"
                        >
                            <span className="flex items-center gap-2">
                                <Sun size={14} className="text-amber-400 shrink-0" />
                                <span>Variables ecológicas S2S y causas de estrés (Opcional)</span>
                            </span>
                            <ChevronDown size={16} className={`shrink-0 transition-transform ${showAdvancedS2S ? 'rotate-180' : ''}`} />
                        </button>

                        {showAdvancedS2S && (
                        <div className="space-y-4 border-t border-white/10 p-4">
                        <div className="space-y-2">
                            <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-300">
                                <Sun size={12} />
                                % Insolación Primavera
                            </label>
                            <div className="flex gap-1.5">
                                {SUNLIGHT_PCT_OPTIONS.map((pct) => {
                                    const active = sunlightSpringPct === pct;
                                    return (
                                        <button
                                            key={pct}
                                            type="button"
                                            aria-label={`Primavera ${pct}%`}
                                            aria-pressed={active}
                                            onClick={() => setSunlightSpringPct(active ? null : pct)}
                                            className={`flex-1 rounded-xl py-2 text-xs font-black transition-all ${active
                                                ? 'bg-amber-400 text-slate-950 shadow-sm'
                                                : 'bg-slate-900 text-slate-400 hover:text-white'
                                                }`}
                                        >
                                            {pct}%
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-orange-300">
                                <Sun size={12} />
                                % Insolación Verano
                            </label>
                            <div className="flex gap-1.5">
                                {SUNLIGHT_PCT_OPTIONS.map((pct) => {
                                    const active = sunlightSummerPct === pct;
                                    return (
                                        <button
                                            key={pct}
                                            type="button"
                                            aria-label={`Verano ${pct}%`}
                                            aria-pressed={active}
                                            onClick={() => setSunlightSummerPct(active ? null : pct)}
                                            className={`flex-1 rounded-xl py-2 text-xs font-black transition-all ${active
                                                ? 'bg-orange-400 text-slate-950 shadow-sm'
                                                : 'bg-slate-900 text-slate-400 hover:text-white'
                                                }`}
                                        >
                                            {pct}%
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                                Competencia Herbácea (Nivel 0–3)
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                {WEED_COMPETITION_LEVELS.map((lvl) => {
                                    const active = weedCompetition === lvl.value;
                                    return (
                                        <button
                                            key={lvl.value}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => setWeedCompetition(active ? null : lvl.value)}
                                            className={`rounded-xl border px-3 py-2 text-left transition-all ${active
                                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                                                : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                                                }`}
                                        >
                                            <span className="block text-[11px] font-black">{lvl.label}</span>
                                            <span className="block text-[10px] opacity-75">{lvl.description}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <button
                            type="button"
                            aria-pressed={weeded15cm}
                            onClick={() => setWeeded15cm((prev) => !prev)}
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition-all ${weeded15cm
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                                : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                                }`}
                        >
                            <span className="flex items-center gap-2">
                                <Scissors size={14} />
                                Escarda realizada (15–20 cm en abril)
                            </span>
                            {weeded15cm && <Check size={15} />}
                        </button>

                        {/* Causes / field stressors */}
                        <div className="space-y-2.5 pt-2 border-t border-white/10">
                            <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                                <AlertTriangle size={12} className="text-amber-400" />
                                Factores o Causas Observadas (Opcional)
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {CHECKUP_CAUSES.map((cause) => {
                                    const isSelected = causes.includes(cause.id);
                                    return (
                                        <button
                                            key={cause.id}
                                            type="button"
                                            onClick={() => toggleCause(cause.id)}
                                            className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-all ${isSelected
                                                ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                                                : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                                                }`}
                                        >
                                            {cause.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        </div>
                        )}
                    </div>

                    {/* Photo evidence */}
                    <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Foto de Evolución (Opcional)
                        </label>
                        {!photoDataUrl ? (
                            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/15 bg-slate-950/50 p-5 text-slate-400 transition-colors hover:border-emerald-500/40 hover:text-emerald-400">
                                <Camera size={20} />
                                <span className="text-xs font-bold uppercase tracking-wide">
                                    {isProcessingPhoto ? 'Comprimiendo foto...' : 'Tomar o subir foto actual'}
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    className="hidden"
                                    onChange={handlePhotoChange}
                                />
                            </label>
                        ) : (
                            <div className="relative h-44 overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
                                <img src={photoDataUrl} alt="Foto revisión" className="h-full w-full object-contain" />
                                <button
                                    type="button"
                                    onClick={() => setPhotoDataUrl(null)}
                                    className="absolute top-2 right-2 rounded-full bg-red-500 p-1.5 text-white shadow-lg"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Observaciones de Campo (Opcional)
                        </label>
                        <textarea
                            rows={2}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Ej: Brote vigoroso bajo el esparto, suelo aún húmedo..."
                            className="w-full resize-none rounded-2xl border border-white/10 bg-slate-950 p-3.5 text-sm text-white outline-none focus:border-emerald-500"
                        />
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 text-xs font-black uppercase tracking-widest text-slate-300 transition-colors hover:bg-white/10"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving || isProcessingPhoto}
                            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-xs font-black uppercase tracking-widest text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400 disabled:opacity-50"
                        >
                            <Save size={16} />
                            <span>{isSaving ? 'Guardando...' : 'Guardar Revisión'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CheckupFormModal;
