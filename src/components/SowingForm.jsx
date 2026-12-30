import React, { useState, useEffect, useRef } from 'react';
import {
    Camera, MapPin, Check, Shield, X, Save, Pencil, Trash2, Crosshair,
    Tag, Zap, AlertTriangle, Compass, Layers, UserCheck, Sparkles, Lock, Radio, ChevronDown, ChevronUp
} from 'lucide-react';
import { compressImage } from '../utils/imageUtils';
import PrecisionMapPicker from './PrecisionMapPicker';
import { formatGpsAccuracy } from '../utils/mapLayers';
import {
    MICROSITE_OPTIONS,
    ORIENTATION_OPTIONS,
    MARKER_COLORS,
    SOWER_EXPERIENCE_OPTIONS,
    HYDROGEL_WARNING,
    normalizeMarkerCode,
    inferMarkerTreatmentCode,
    generateNextMarkerCode,
    resolveSeedProtocolGuidance
} from '../utils/sowingUtils';
import {
    classifyGnssQuality,
    computeWeightedGnssAverage,
    MARKER_PLACEMENT_OPTIONS,
    MARKER_TYPE_OPTIONS
} from '../utils/gnssRtkUtils';
import { normalizeNfcTagId, scanNfcTagOnce } from '../utils/webNfcUtils';
import {
    SAPLING_SIZE_OPTIONS,
    ALCORQUE_STATUS_OPTIONS,
    PROTECTOR_STATUS_OPTIONS,
    PROTECTOR_TYPE_OPTIONS,
    buildCensusSpeciesId,
    buildCensusSpeciesCatalog,
    findNearbyLogs,
    getOptionLabel
} from '../utils/censusUtils';
import { formatDistanceMeters } from '../utils/monitoringUtils';
import { useToast } from './ui/ToastProvider';

const SowingForm = ({
    initialData,
    seeds,
    existingLogs = [],
    campaignType = 'sowing',
    campaignLogs = [],
    recentSpecies = [],
    currentUserId = null,
    editingLogId = null,
    stickyEnabled = false,
    onToggleSticky = null,
    stickyDefaults = null,
    onSave,
    onCancel,
    onDelete,
    isSaving
}) => {
    const isCensusMode = campaignType === 'census';
    const initialSeedId = initialData?.seedId || stickyDefaults?.seedId || '';
    const initialSeed = seeds.find((s) => s.id === initialSeedId);

    const [speciesQuery, setSpeciesQuery] = useState('');
    const [formData, setFormData] = useState({
        seedId: initialSeedId,
        seedName: initialData?.seedName || initialSeed?.species || '',
        microsite: initialData?.microsite || stickyDefaults?.microsite || 'Nodriza Viva',
        orientation: initialData?.orientation || stickyDefaults?.orientation || 'Norte',
        withSubstrate: initialData?.withSubstrate ?? stickyDefaults?.withSubstrate ?? false,
        withProtector: initialData?.withProtector ?? stickyDefaults?.withProtector ?? false,
        quantity: String(initialData?.quantity || stickyDefaults?.quantity || '1'),
        holeCount: initialData?.holeCount || 1,
        saplingSize: initialData?.saplingSize || '',
        alcorqueStatus: initialData?.alcorqueStatus || '',
        protectorStatus: initialData?.protectorStatus || '',
        protectorType: initialData?.protectorType || '',
        markerCode: initialData?.markerCode || (
            stickyDefaults?.autoGenerateMarker
                ? generateNextMarkerCode(existingLogs, {
                    treatmentCode: stickyDefaults.treatmentCode || 'P'
                })
                : ''
        ),
        markerColor: initialData?.markerColor || stickyDefaults?.markerColor || '',
        markerType: initialData?.markerType || stickyDefaults?.markerType || '',
        markerPlacement: initialData?.markerPlacement || stickyDefaults?.markerPlacement || '',
        nfcTagId: initialData?.nfcTagId || '',
        sowerExperience: initialData?.sowerExperience || stickyDefaults?.sowerExperience || '',
        notes: initialData?.notes || '',
        photo: null,
        photoDeleted: false
    });

    const [markerTreatmentCode, setMarkerTreatmentCode] = useState(
        stickyDefaults?.treatmentCode || inferMarkerTreatmentCode(initialSeed)
    );

    const [currentLocation, setCurrentLocation] = useState(initialData?.location || { lat: null, lng: null, acc: null });
    const [rawGpsLocation, setRawGpsLocation] = useState(initialData?.location?.lat ? initialData.location : null);
    const [gpsStatus, setGpsStatus] = useState(initialData?.location?.lat ? 'success' : 'waiting');
    const [isWatchingGps, setIsWatchingGps] = useState(false);
    const [isAveragingGps, setIsAveragingGps] = useState(false);
    const [averagedSamplesCount, setAveragedSamplesCount] = useState(initialData?.location?.sampleCount || 0);
    const [requireRtkFix, setRequireRtkFix] = useState(false);
    const [nfcState, setNfcState] = useState({ scanning: false, message: '', error: '' });
    const [isManuallyPinned, setIsManuallyPinned] = useState(false);
    const [isMapOpen, setIsMapOpen] = useState(Boolean(initialData?.location?.lat));
    const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
    const [validationError, setValidationError] = useState('');
    const [showAdvancedFields, setShowAdvancedFields] = useState(
        Boolean(initialData?.markerCode || initialData?.nfcTagId || stickyDefaults?.autoGenerateMarker)
    );
    const { toast } = useToast();

    const watchIdRef = useRef(null);
    const averagingRef = useRef({ watchId: null, timerId: null, samples: [] });
    const isManuallyPinnedRef = useRef(false);
    const hasGpsFixRef = useRef(Boolean(initialData?.location?.lat));
    const hasVibratedRef = useRef(false);
    const gnssQuality = classifyGnssQuality(currentLocation?.acc, currentLocation?.gnssSource);

    const selectedSeed = seeds.find((s) => s.id === formData.seedId) || null;
    const protocolGuidance = resolveSeedProtocolGuidance(selectedSeed);
    const activeSpeciesLabel = isCensusMode
        ? (formData.seedName || selectedSeed?.species || '')
        : (selectedSeed?.species || '');
    const mapLogs = campaignLogs.length > 0 ? campaignLogs : existingLogs;
    const censusSpeciesCatalog = isCensusMode ? buildCensusSpeciesCatalog(seeds, mapLogs) : [];
    const normalizedSpeciesQuery = speciesQuery.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const filteredCensusSpecies = isCensusMode
        ? censusSpeciesCatalog.filter((entry) => {
            if (!normalizedSpeciesQuery) return true;
            const haystack = [entry.name, entry.scientificName, ...(entry.keywords || [])]
                .join(' ')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '');
            return haystack.includes(normalizedSpeciesQuery);
        })
        : [];
    const hasExactSpeciesMatch = Boolean(
        normalizedSpeciesQuery &&
        censusSpeciesCatalog.some(
            (entry) => entry.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === normalizedSpeciesQuery
        )
    );
    const nearbyDuplicates = isCensusMode
        ? findNearbyLogs(currentLocation, mapLogs, { excludeLogId: editingLogId, thresholdMeters: 1.5 })
        : [];
    const showSubzoneWarning =
        !isCensusMode &&
        (parseInt(formData.holeCount, 10) > 1 || formData.microsite === 'Pino muerto / Rama caída') &&
        Boolean(formData.markerCode.trim());

    const handlePhotoChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            setIsProcessingPhoto(true);
            try {
                const compressed = await compressImage(file);
                setFormData((prev) => ({ ...prev, photo: compressed, photoDeleted: false }));
            } catch (err) {
                console.error("Error compressing photo", err);
                toast({ type: 'error', message: 'Error al procesar la foto.' });
            } finally {
                setIsProcessingPhoto(false);
            }
        }
    };

    const stopGpsWatch = () => {
        if (watchIdRef.current !== null && 'geolocation' in navigator && typeof navigator.geolocation.clearWatch === 'function') {
            navigator.geolocation.clearWatch(watchIdRef.current);
        }
        watchIdRef.current = null;
        setIsWatchingGps(false);
    };

    const stopGpsAveraging = (applyCollected = false) => {
        const { watchId, timerId, samples } = averagingRef.current;
        if (timerId !== null) clearTimeout(timerId);
        if (watchId !== null && 'geolocation' in navigator && typeof navigator.geolocation.clearWatch === 'function') {
            navigator.geolocation.clearWatch(watchId);
        }
        averagingRef.current = { watchId: null, timerId: null, samples: [] };
        setIsAveragingGps(false);

        if (applyCollected && samples.length > 0) {
            const averaged = computeWeightedGnssAverage(samples);
            if (averaged) {
                const averagedLocation = {
                    lat: averaged.lat,
                    lng: averaged.lng,
                    acc: averaged.acc,
                    gnssSource: averaged.gnssSource,
                    sampleCount: averaged.sampleCount
                };
                hasGpsFixRef.current = true;
                isManuallyPinnedRef.current = false;
                setIsManuallyPinned(false);
                setRawGpsLocation(averagedLocation);
                setCurrentLocation(averagedLocation);
                setAveragedSamplesCount(averaged.sampleCount);
                setGpsStatus('success');
                setIsMapOpen(true);
            }
        }
    };

    const startGpsAveraging = async () => {
        if (!('geolocation' in navigator)) return;

        if (isAveragingGps) {
            stopGpsAveraging(true);
            return;
        }

        stopGpsWatch();
        averagingRef.current = { watchId: null, timerId: null, samples: [] };
        setIsAveragingGps(true);
        setGpsStatus('searching');

        const pushSample = (position) => {
            const sample = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
                acc: position.coords.accuracy
            };
            averagingRef.current.samples.push(sample);
            setAveragedSamplesCount(averagingRef.current.samples.length);
            if (averagingRef.current.samples.length >= 5) {
                stopGpsAveraging(true);
            }
        };

        if (typeof navigator.geolocation.watchPosition === 'function') {
            averagingRef.current.timerId = setTimeout(() => {
                stopGpsAveraging(true);
            }, 5000);
            averagingRef.current.watchId = navigator.geolocation.watchPosition(
                pushSample,
                () => stopGpsAveraging(averagingRef.current.samples.length > 0),
                { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
            );
            return;
        }

        try {
            const pos = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 5000,
                    maximumAge: 0
                });
            });
            pushSample(pos);
            stopGpsAveraging(true);
        } catch {
            stopGpsAveraging(false);
            setGpsStatus('error');
        }
    };

    const handleScanNfc = async () => {
        setNfcState({ scanning: true, message: 'Acerca el chip NFC al móvil...', error: '' });
        try {
            const { serialNumber, textRecord } = await scanNfcTagOnce();
            setFormData((prev) => ({
                ...prev,
                nfcTagId: serialNumber,
                markerCode: (!prev.markerCode.trim() && /^[A-Z0-9-]{4,30}$/i.test(textRecord))
                    ? normalizeMarkerCode(textRecord)
                    : prev.markerCode
            }));
            setNfcState({
                scanning: false,
                message: `Chip NFC vinculado (${serialNumber})`,
                error: ''
            });
        } catch (err) {
            setNfcState({
                scanning: false,
                message: '',
                error: err?.message || 'No se pudo leer la etiqueta NFC.'
            });
        }
    };

    useEffect(() => {
        return () => {
            stopGpsWatch();
            stopGpsAveraging(false);
        };
    }, []);

    const applyGpsPosition = (position) => {
        const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            acc: position.coords.accuracy
        };
        hasGpsFixRef.current = true;
        setRawGpsLocation(location);
        setGpsStatus('success');
        setIsMapOpen(true);

        if (!isManuallyPinnedRef.current) {
            setCurrentLocation(location);
        }

        if (!hasVibratedRef.current && window.navigator && window.navigator.vibrate) {
            window.navigator.vibrate(50);
            hasVibratedRef.current = true;
        }
    };

    const captureGPS = async () => {
        if (!('geolocation' in navigator)) return;

        if (isWatchingGps) {
            stopGpsWatch();
            return;
        }

        stopGpsWatch();
        hasVibratedRef.current = false;
        setGpsStatus('searching');

        const getPosition = (options) => {
            return new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, options);
            });
        };

        if (typeof navigator.geolocation.watchPosition === 'function') {
            setIsWatchingGps(true);
            watchIdRef.current = navigator.geolocation.watchPosition(
                applyGpsPosition,
                async (err) => {
                    console.log('High accuracy watch fallback', err);
                    if (hasGpsFixRef.current) return;
                    try {
                        const fallbackPos = await getPosition({ enableHighAccuracy: false, timeout: 5000, maximumAge: 0 });
                        applyGpsPosition(fallbackPos);
                    } catch (fallbackErr) {
                        console.warn('GPS falló', fallbackErr);
                        stopGpsWatch();
                        setGpsStatus('error');
                    }
                },
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
            );
            return;
        }

        try {
            let position;
            try {
                position = await getPosition({ enableHighAccuracy: true, timeout: 5000, maximumAge: 0 });
            } catch (e) {
                console.log("High accuracy failed, trying low accuracy");
                position = await getPosition({ enableHighAccuracy: false, timeout: 5000, maximumAge: 0 });
            }
            applyGpsPosition(position);
        } catch (err) {
            console.warn("GPS falló", err);
            setGpsStatus('error');
        }
    };

    const handleSelectCoordinates = ({ lat, lng, isManual }) => {
        const manualFlag = Boolean(isManual);
        isManuallyPinnedRef.current = manualFlag;
        setIsManuallyPinned(manualFlag);
        setCurrentLocation((prev) => ({
            lat,
            lng,
            acc: prev?.acc ?? rawGpsLocation?.acc ?? null
        }));
        setGpsStatus('success');
    };

    const handleRecenterGps = () => {
        if (!rawGpsLocation?.lat || !rawGpsLocation?.lng) return;
        isManuallyPinnedRef.current = false;
        setIsManuallyPinned(false);
        setCurrentLocation(rawGpsLocation);
        setGpsStatus('success');
    };

    const handleSelectSeed = (seed) => {
        setFormData((prev) => ({ ...prev, seedId: seed.id, seedName: seed.species }));
        setMarkerTreatmentCode(inferMarkerTreatmentCode(seed));
    };

    const handleSelectCensusSpecies = ({ id, name }) => {
        const cleanName = String(name || '').trim();
        if (!cleanName) return;
        setFormData((prev) => ({
            ...prev,
            seedId: id || buildCensusSpeciesId(cleanName),
            seedName: cleanName
        }));
    };

    const handleToggleProtectorStatus = (statusId) => {
        setFormData((prev) => {
            const nextStatus = prev.protectorStatus === statusId ? '' : statusId;
            const keepsType = ['bueno', 'danado', 'retirado'].includes(nextStatus);
            return {
                ...prev,
                protectorStatus: nextStatus,
                protectorType: keepsType ? prev.protectorType : ''
            };
        });
    };

    const handleAutoGenerateMarker = () => {
        const nextCode = generateNextMarkerCode(existingLogs, {
            treatmentCode: markerTreatmentCode
        });
        setFormData((prev) => ({ ...prev, markerCode: nextCode }));
    };

    const handleSubmit = async () => {
        if (isCensusMode) {
            const cleanName = String(formData.seedName || selectedSeed?.species || '').trim();
            if (!cleanName) {
                const msg = 'Falta indicar la especie del plantón vivo antes de guardar.';
                setValidationError(msg);
                toast({ type: 'warning', message: msg });
                return;
            }
        } else if (!formData.seedId) {
            const msg = 'Falta elegir la semilla antes de guardar el golpe.';
            setValidationError(msg);
            toast({ type: 'warning', message: msg });
            return;
        }

        if (requireRtkFix && !gnssQuality.isRtkFix) {
            const msg = 'Bloqueo RTK activo: espera señal RTK FIX (≤ 5 cm) o desactiva el bloqueo.';
            setValidationError(msg);
            toast({ type: 'warning', message: msg });
            return;
        }
        setValidationError('');

        stopGpsWatch();
        stopGpsAveraging(false);

        const finalLocation = {
            lat: currentLocation?.lat ?? null,
            lng: currentLocation?.lng ?? null,
            acc: currentLocation?.acc ?? null
        };
        if (gnssQuality.isRtkFix || averagedSamplesCount > 1 || currentLocation?.gnssSource) {
            finalLocation.gnssSource = gnssQuality.gnssSource;
        }
        if (averagedSamplesCount > 1) {
            finalLocation.sampleCount = averagedSamplesCount;
        } else if (typeof currentLocation?.sampleCount === 'number' && currentLocation.sampleCount > 1) {
            finalLocation.sampleCount = currentLocation.sampleCount;
        }

        const resolvedSeedName = isCensusMode
            ? String(formData.seedName || selectedSeed?.species || '').trim()
            : (seeds.find((s) => s.id === formData.seedId)?.species || 'Desconocida');
        const resolvedSeedId = isCensusMode
            ? (formData.seedId || buildCensusSpeciesId(resolvedSeedName))
            : formData.seedId;

        const dataToSave = {
            ...formData,
            seedId: resolvedSeedId,
            holeCount: isCensusMode ? 1 : (parseInt(formData.holeCount, 10) || 1),
            quantity: isCensusMode ? '1' : formData.quantity,
            saplingSize: isCensusMode ? (formData.saplingSize || null) : null,
            alcorqueStatus: isCensusMode ? (formData.alcorqueStatus || null) : null,
            protectorStatus: isCensusMode ? (formData.protectorStatus || null) : null,
            protectorType: isCensusMode && ['bueno', 'danado', 'retirado'].includes(formData.protectorStatus)
                ? (formData.protectorType || null)
                : null,
            markerCode: normalizeMarkerCode(formData.markerCode),
            markerColor: formData.markerColor || null,
            markerType: formData.markerType || null,
            markerPlacement: formData.markerPlacement || null,
            nfcTagId: normalizeNfcTagId(formData.nfcTagId) || null,
            sowerExperience: formData.sowerExperience || null,
            markerTreatmentCode,
            location: finalLocation,
            seedName: resolvedSeedName
        };

        await onSave(dataToSave);
    };

    return (
        <div className="space-y-6">
            {!isCensusMode && !initialData && typeof onToggleSticky === 'function' && (
                <button
                    type="button"
                    aria-pressed={stickyEnabled}
                    onClick={onToggleSticky}
                    className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 text-left transition-all ${stickyEnabled ? 'bg-amber-50 border-amber-400 text-amber-950 shadow-sm' : 'bg-white/80 border-emerald-100 text-emerald-900/70 hover:border-emerald-300'}`}
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${stickyEnabled ? 'bg-amber-500 text-white' : 'bg-emerald-50 text-emerald-600'}`}>
                            <Zap size={18} />
                        </div>
                        <div className="min-w-0">
                            <span className="block text-xs font-black uppercase tracking-wide">
                                Modo Siembra Ágil (Sticky)
                            </span>
                            <span className="block text-[11px] font-medium opacity-75 truncate">
                                Mantiene especie y estrategia y avanza el código físico (1–1,5 golpes/min)
                            </span>
                        </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase shrink-0 ${stickyEnabled ? 'bg-amber-500 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                        {stickyEnabled ? 'ON' : 'OFF'}
                    </span>
                </button>
            )}

            {isCensusMode ? (
                <section className="mt-4 space-y-4">
                    <div className="flex items-center justify-between px-1">
                        <label htmlFor="census-species-search" className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em]">
                            1. Especie del plantón vivo
                        </label>
                        {activeSpeciesLabel && (
                            <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black uppercase">
                                {activeSpeciesLabel}
                            </span>
                        )}
                    </div>

                    {recentSpecies.length > 0 && (
                        <div className="space-y-1.5">
                            <span className="text-[10px] font-black text-emerald-800/70 uppercase tracking-widest px-1">
                                Recientes
                            </span>
                            <div className="flex flex-wrap gap-2">
                                {recentSpecies.map((item) => {
                                    const active = activeSpeciesLabel.toLowerCase() === item.name.toLowerCase();
                                    return (
                                        <button
                                            key={`recent-${item.name}`}
                                            type="button"
                                            onClick={() => handleSelectCensusSpecies(item)}
                                            className={`px-3 py-2 rounded-xl text-xs font-black uppercase border-2 transition-all ${active ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm' : 'bg-white border-emerald-200 text-emerald-950 hover:border-emerald-400'}`}
                                        >
                                            {item.name}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <input
                        id="census-species-search"
                        type="text"
                        value={speciesQuery}
                        onChange={(e) => setSpeciesQuery(e.target.value)}
                        placeholder="Buscar especie (ej. Algarrobo, Tetraclinis, Pino)..."
                        className="w-full p-3.5 rounded-2xl border-2 border-emerald-200 bg-white text-sm font-bold text-emerald-950 outline-none focus:border-emerald-500"
                    />

                    {speciesQuery.trim() && !hasExactSpeciesMatch && (
                        <button
                            type="button"
                            onClick={() => handleSelectCensusSpecies({
                                id: buildCensusSpeciesId(speciesQuery.trim()),
                                name: speciesQuery.trim()
                            })}
                            className="w-full p-3.5 rounded-2xl border-2 border-dashed border-emerald-500 bg-emerald-50 text-emerald-900 text-xs font-black uppercase text-left hover:bg-emerald-100 transition-colors"
                        >
                            + Usar "{speciesQuery.trim()}" como otra especie
                        </button>
                    )}

                    <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                        {filteredCensusSpecies.map((entry) => {
                            const active = activeSpeciesLabel.toLowerCase() === entry.name.toLowerCase();
                            return (
                                <button
                                    key={entry.name}
                                    type="button"
                                    onClick={() => handleSelectCensusSpecies(entry)}
                                    className={`p-3 rounded-2xl border-2 text-left transition-all ${active ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm' : 'bg-white border-emerald-100 text-emerald-950 hover:border-emerald-300'}`}
                                >
                                    <span className="block text-xs font-black uppercase leading-tight">{entry.name}</span>
                                    {entry.scientificName && (
                                        <span className={`block text-[10px] italic truncate mt-0.5 ${active ? 'text-emerald-100' : 'text-emerald-800/70'}`}>
                                            {entry.scientificName}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </section>
            ) : (
            <section className="mt-4">
                <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] block mb-3 px-1">1. ¿Qué estás sembrando?</label>
                <div className="grid gap-3">
                    {seeds.map((seed) => (
                        <button
                            key={seed.id}
                            type="button"
                            onClick={() => handleSelectSeed(seed)}
                            className={`btn-premium group flex items-center p-4 rounded-3xl border-2 transition-all relative overflow-hidden ${formData.seedId === seed.id ? 'bg-emerald-600 border-emerald-600 text-white shadow-emerald-200' : 'bg-white border-emerald-200 text-emerald-950'}`}
                        >
                            <div className="flex-1 text-left pl-4 relative z-10">
                                <div className="font-extrabold text-lg leading-tight uppercase tracking-tight">{seed.species}</div>
                                <div className={`text-xs font-bold uppercase tracking-wider mt-0.5 ${formData.seedId === seed.id ? 'text-emerald-100' : 'text-emerald-800'}`}>{seed.provider}</div>
                            </div>
                            {formData.seedId === seed.id && <div className="bg-white/20 p-1 rounded-full"><Check size={16} /></div>}
                        </button>
                    ))}
                </div>

                {protocolGuidance && (protocolGuidance.sowingDepthCm || protocolGuidance.sunlightInfo) && (
                    <div className="mt-3 p-3.5 rounded-2xl bg-teal-50/90 border border-teal-200 text-teal-950 flex flex-wrap items-center gap-3 text-xs">
                        {protocolGuidance.sowingDepthCm && (
                            <div className="flex items-center gap-1.5">
                                <Layers size={14} className="text-teal-700 shrink-0" />
                                <span className="font-bold text-teal-800">Profundidad recomendada:</span>
                                <span className="font-black text-teal-950">{protocolGuidance.sowingDepthCm}</span>
                            </div>
                        )}
                        {protocolGuidance.sunlightInfo && (
                            <div className="flex items-center gap-1.5">
                                <Compass size={14} className="text-teal-700 shrink-0" />
                                <span className="font-bold text-teal-800">Luz / Micrositio:</span>
                                <span className="font-semibold text-teal-950">{protocolGuidance.sunlightInfo.shortLabel}</span>
                            </div>
                        )}
                    </div>
                )}
            </section>
            )}

            <section className="glass-card p-4 md:p-6 rounded-3xl shadow-sm border border-emerald-100/30 space-y-6">
                {!isCensusMode && (
                <>
                {/* Hole Count */}
                <div className="bg-amber-50 p-3 md:p-4 rounded-2xl border border-amber-200">
                    <label htmlFor="sowing-hole-count" className="text-xs font-bold text-amber-900 uppercase tracking-[0.14em] block mb-2">Cantidad de Golpes</label>
                    <div className="flex items-center gap-2 md:gap-4">
                        <button type="button" aria-label="Restar golpe" onClick={() => setFormData((p) => ({ ...p, holeCount: Math.max(1, p.holeCount - 1) }))} className="w-11 h-11 md:w-12 md:h-12 bg-white rounded-xl shadow text-amber-800 font-bold text-xl border border-amber-200">-</button>
                        <input
                            id="sowing-hole-count"
                            aria-label="Cantidad de golpes"
                            type="number"
                            className="flex-1 text-center text-3xl font-black bg-transparent outline-none text-emerald-950 min-w-0"
                            value={formData.holeCount}
                            onChange={(e) => setFormData((p) => ({ ...p, holeCount: parseInt(e.target.value, 10) || 1 }))}
                        />
                        <button type="button" aria-label="Sumar golpe" onClick={() => setFormData((p) => ({ ...p, holeCount: p.holeCount + 1 }))} className="w-11 h-11 md:w-12 md:h-12 bg-white rounded-xl shadow text-amber-800 font-bold text-xl border border-amber-200">+</button>
                    </div>
                </div>
                </>
                )}

                {isCensusMode && (
                    <div className="space-y-5">
                        <div>
                            <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] block mb-2.5">
                                Porte aproximado (Opcional)
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                {SAPLING_SIZE_OPTIONS.map((opt) => {
                                    const active = formData.saplingSize === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => setFormData((p) => ({ ...p, saplingSize: active ? '' : opt.id }))}
                                            className={`p-3 rounded-2xl border-2 text-left transition-all ${active ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm' : 'bg-white border-emerald-200 text-emerald-950 hover:border-emerald-400'}`}
                                        >
                                            <span className="block text-xs font-black uppercase leading-tight">{opt.label}</span>
                                            <span className={`block text-[10px] mt-0.5 ${active ? 'text-emerald-100' : 'text-emerald-800/70'}`}>{opt.sublabel}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] block mb-2.5">
                                Estado del alcorque (Opcional)
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                {ALCORQUE_STATUS_OPTIONS.map((opt) => {
                                    const active = formData.alcorqueStatus === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() => setFormData((p) => ({ ...p, alcorqueStatus: active ? '' : opt.id }))}
                                            className={`p-3 rounded-2xl border-2 text-xs font-black uppercase transition-all ${active ? 'bg-teal-600 border-teal-600 text-white shadow-sm' : 'bg-white border-emerald-200 text-emerald-950 hover:border-teal-400'}`}
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] block mb-2.5">
                                    Estado del protector (Opcional)
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {PROTECTOR_STATUS_OPTIONS.map((opt) => {
                                        const active = formData.protectorStatus === opt.id;
                                        return (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                aria-pressed={active}
                                                onClick={() => handleToggleProtectorStatus(opt.id)}
                                                className={`p-3 rounded-2xl border-2 text-xs font-black uppercase transition-all ${active ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-sm' : 'bg-white border-emerald-200 text-emerald-950 hover:border-amber-400'}`}
                                            >
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {['bueno', 'danado', 'retirado'].includes(formData.protectorStatus) && (
                                <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 space-y-2">
                                    <label className="text-[11px] font-black text-amber-900 uppercase tracking-wider block">
                                        Tipo de protector
                                    </label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        {PROTECTOR_TYPE_OPTIONS.map((opt) => {
                                            const active = formData.protectorType === opt.id;
                                            return (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    aria-pressed={active}
                                                    onClick={() => setFormData((p) => ({ ...p, protectorType: active ? '' : opt.id }))}
                                                    className={`py-2.5 px-2 rounded-xl border-2 text-xs font-black uppercase transition-all ${active ? 'bg-amber-600 border-amber-600 text-white shadow-sm' : 'bg-white border-amber-200 text-amber-950 hover:border-amber-400'}`}
                                                >
                                                    {opt.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Opciones avanzadas: Marcaje Físico, NFC y Perfil del Sembrador */}
                <div className="rounded-2xl bg-emerald-50/60 border border-emerald-100 overflow-hidden">
                    <button
                        type="button"
                        aria-expanded={showAdvancedFields}
                        onClick={() => setShowAdvancedFields((prev) => !prev)}
                        className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-emerald-50 transition-colors"
                    >
                        <div className="min-w-0">
                            <span className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] flex items-center gap-1.5">
                                <Tag size={14} className="text-emerald-700 shrink-0" />
                                <span>Opciones avanzadas (Marcaje físico, NFC y perfil)</span>
                            </span>
                            {!showAdvancedFields && (
                                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                    <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-[11px] font-bold text-emerald-900">
                                        {formData.markerCode ? `Código: ${formData.markerCode}` : 'Sin marcador'}
                                    </span>
                                    {formData.markerColor && (
                                        <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-[11px] font-bold text-emerald-900">
                                            Color: {formData.markerColor}
                                        </span>
                                    )}
                                    {formData.nfcTagId && (
                                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-[11px] font-mono font-bold text-indigo-800">
                                            NFC: {formData.nfcTagId}
                                        </span>
                                    )}
                                    {formData.sowerExperience && (
                                        <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-[11px] font-bold text-emerald-900">
                                            Perfil: {formData.sowerExperience}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                        {showAdvancedFields ? <ChevronUp size={18} className="text-emerald-800 shrink-0" /> : <ChevronDown size={18} className="text-emerald-800 shrink-0" />}
                    </button>

                    {showAdvancedFields && (
                        <div className="px-4 pb-4 pt-1 space-y-4 border-t border-emerald-100">
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                                <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] flex items-center gap-1.5">
                                    <Tag size={12} className="text-emerald-700" />
                                    <span>Marcaje Físico (Opcional · AA-MM-T-NNN)</span>
                                </label>
                                <div className="flex items-center gap-1">
                                    {[
                                        { id: 'P', label: 'P (Priming)' },
                                        { id: 'C', label: 'C (Control)' }
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setMarkerTreatmentCode(opt.id)}
                                            className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase transition-all ${markerTreatmentCode === opt.id ? 'bg-emerald-700 text-white shadow-sm' : 'bg-white text-emerald-900/60 border border-emerald-100'}`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <input
                                        type="text"
                                        maxLength={40}
                                        value={formData.markerCode}
                                        onChange={(e) => setFormData((p) => ({ ...p, markerCode: e.target.value.toUpperCase() }))}
                                        placeholder="Ej. 26-12-P-001"
                                        aria-label="Código físico de marcador"
                                        className="w-full pl-3.5 pr-8 py-2.5 rounded-xl border-2 border-emerald-200 bg-white font-mono text-sm font-bold uppercase text-emerald-950 focus:border-emerald-500 outline-none"
                                    />
                                    {formData.markerCode && (
                                        <button
                                            type="button"
                                            aria-label="Limpiar código físico"
                                            onClick={() => setFormData((p) => ({ ...p, markerCode: '' }))}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-400 hover:text-emerald-700"
                                        >
                                            <X size={15} />
                                        </button>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={handleAutoGenerateMarker}
                                    className="px-3.5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-black uppercase flex items-center gap-1.5 hover:bg-emerald-800 transition-colors shrink-0"
                                >
                                    <Sparkles size={14} />
                                    <span>Autogenerar</span>
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                                {MARKER_COLORS.map((color) => {
                                    const active = formData.markerColor === color.id;
                                    return (
                                        <button
                                            key={color.id}
                                            type="button"
                                            onClick={() => setFormData((p) => ({ ...p, markerColor: active ? '' : color.id }))}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${active ? 'bg-emerald-950 text-white border-emerald-950 shadow-sm' : 'bg-white text-emerald-900/70 border-emerald-100 hover:border-emerald-300'}`}
                                        >
                                            <span className={`w-2.5 h-2.5 rounded-full ${color.dotClass}`}></span>
                                            <span>{color.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <select
                                    aria-label="Tipo de marcador físico"
                                    value={formData.markerType}
                                    onChange={(e) => setFormData((p) => ({ ...p, markerType: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold text-emerald-950 outline-none focus:border-emerald-500"
                                >
                                    <option value="">Tipo de marcador (Opcional)</option>
                                    {MARKER_TYPE_OPTIONS.map((opt) => (
                                        <option key={opt.id} value={opt.id}>{opt.label}</option>
                                    ))}
                                </select>
                                <select
                                    aria-label="Posición del marcador físico"
                                    value={formData.markerPlacement}
                                    onChange={(e) => setFormData((p) => ({ ...p, markerPlacement: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold text-emerald-950 outline-none focus:border-emerald-500"
                                >
                                    <option value="">Posición respecto al hoyo (Opcional)</option>
                                    {MARKER_PLACEMENT_OPTIONS.map((opt) => (
                                        <option key={opt.id} value={opt.id}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    maxLength={80}
                                    aria-label="ID de etiqueta NFC"
                                    value={formData.nfcTagId}
                                    onChange={(e) => setFormData((p) => ({ ...p, nfcTagId: e.target.value.toUpperCase() }))}
                                    placeholder="UID NFC (NTAG213, ej. 04:A1:B2:C3)"
                                    className="flex-1 px-3 py-2 rounded-xl border border-emerald-200 bg-white font-mono text-xs font-bold uppercase text-emerald-950 outline-none focus:border-emerald-500"
                                />
                                <button
                                    type="button"
                                    onClick={handleScanNfc}
                                    className={`px-3 py-2 rounded-xl text-xs font-black uppercase flex items-center gap-1.5 transition-colors shrink-0 ${nfcState.scanning ? 'bg-amber-500 text-slate-950' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                                >
                                    <Radio size={14} className={nfcState.scanning ? 'animate-pulse' : ''} />
                                    <span>{nfcState.scanning ? 'Leyendo NFC...' : 'Escanear NFC'}</span>
                                </button>
                            </div>

                            {(nfcState.message || nfcState.error) && (
                                <p className={`text-[11px] font-bold ${nfcState.error ? 'text-rose-700' : 'text-indigo-700'}`}>
                                    {nfcState.error || nfcState.message}
                                </p>
                            )}

                            <p className="text-xs font-medium text-emerald-900">
                                Rotular en cara Norte del cono/etiqueta · mantener posición fija respecto al golpe.
                            </p>

                            <div>
                                <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] flex items-center gap-1.5 mb-2.5">
                                    <UserCheck size={12} className="text-emerald-700" />
                                    <span>Perfil del Sembrador (Opcional)</span>
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {SOWER_EXPERIENCE_OPTIONS.map((opt) => {
                                        const active = formData.sowerExperience === opt.id;
                                        return (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => setFormData((p) => ({ ...p, sowerExperience: active ? '' : opt.id }))}
                                                className={`p-3 rounded-2xl border-2 text-left transition-all ${active ? 'bg-emerald-50 border-emerald-500 text-emerald-950' : 'bg-white border-emerald-100 text-emerald-900/80 hover:border-emerald-200'}`}
                                            >
                                                <span className="block text-xs font-black uppercase">{opt.label}</span>
                                                <span className="block text-[11px] opacity-80 mt-0.5">{opt.description}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {showSubzoneWarning && (
                        <div className="mx-4 mb-4 p-2.5 rounded-xl bg-amber-100/90 border border-amber-300 text-amber-950 text-xs font-semibold flex items-start gap-2">
                            <AlertTriangle size={15} className="text-amber-700 shrink-0 mt-0.5" />
                            <span>
                                Modo Subzona compartido: mantén todos los golpes asociados a <strong>{normalizeMarkerCode(formData.markerCode)}</strong> dentro de un radio ≤ 1 m² del marcador físico.
                            </span>
                        </div>
                    )}
                </div>

                {!isCensusMode && (
                <>
                {/* Micrositio */}
                <div>
                    <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] block mb-3">Micrositio</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1.5 bg-emerald-900/5 rounded-2xl">
                        {MICROSITE_OPTIONS.map((m) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() => setFormData((p) => ({ ...p, microsite: m }))}
                                className={`py-3 px-2 text-xs font-black uppercase rounded-xl transition-all ${formData.microsite === m ? 'bg-white text-emerald-950 shadow-sm border border-emerald-200' : 'text-emerald-900 hover:bg-white/60'}`}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Orientación */}
                <div>
                    <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] block mb-3">Orientación</label>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 p-1.5 bg-emerald-900/5 rounded-2xl">
                        {ORIENTATION_OPTIONS.map((o) => (
                            <button
                                key={o}
                                type="button"
                                onClick={() => setFormData((p) => ({ ...p, orientation: o }))}
                                className={`py-3 px-2 text-xs font-black uppercase rounded-xl transition-all ${formData.orientation === o ? 'bg-white text-emerald-950 shadow-sm border border-emerald-200' : 'text-emerald-900 hover:bg-white/60'}`}
                            >
                                {o}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Cantidad Semillas */}
                <div>
                    <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] block mb-3">Semillas por Hoyo</label>
                    <div className="flex p-1.5 bg-emerald-900/5 rounded-2xl">
                        {['1', '2', '3', '4', '5'].map((q) => (
                            <button
                                key={q}
                                type="button"
                                onClick={() => setFormData((p) => ({ ...p, quantity: q }))}
                                className={`flex-1 py-3 text-xs font-black uppercase rounded-xl transition-all ${formData.quantity === q ? 'bg-white text-emerald-950 shadow-sm border border-emerald-200' : 'text-emerald-900 hover:bg-white/60'}`}
                            >
                                {q}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Toggles */}
                <div className="space-y-3">
                    <div className="flex gap-4">
                        <button
                            type="button"
                            onClick={() => setFormData((p) => ({ ...p, withSubstrate: !p.withSubstrate }))}
                            className={`flex-1 py-4 px-4 rounded-2xl border-2 transition-all flex items-center justify-between ${formData.withSubstrate ? 'bg-emerald-50 border-emerald-600 text-emerald-900' : 'bg-white border-emerald-200 text-emerald-900'}`}
                        >
                            <span className="text-xs font-black uppercase">Sustrato</span>
                            {formData.withSubstrate && <Check size={18} />}
                        </button>
                        <button
                            type="button"
                            onClick={() => setFormData((p) => ({ ...p, withProtector: !p.withProtector }))}
                            className={`flex-1 py-4 px-4 rounded-2xl border-2 transition-all flex items-center justify-between ${formData.withProtector ? 'bg-amber-50 border-amber-600 text-amber-900' : 'bg-white border-emerald-200 text-emerald-900'}`}
                        >
                            <span className="text-xs font-black uppercase">Protector</span>
                            <Shield size={18} className={formData.withProtector ? '' : 'opacity-60'} />
                        </button>
                    </div>

                    {formData.withSubstrate && (
                        <div role="alert" className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-start gap-2.5">
                            <AlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                            <span>{HYDROGEL_WARNING}</span>
                        </div>
                    )}
                </div>
                </>
                )}

                {/* Notas */}
                <div>
                    <label htmlFor="sowing-notes" className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] block mb-2">Notas (Opcional)</label>
                    <textarea
                        id="sowing-notes"
                        value={formData.notes}
                        onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                        placeholder="Observaciones, estado del terreno, etc."
                        className="w-full p-4 rounded-2xl border-2 border-emerald-200 focus:border-emerald-500 outline-none text-sm text-emerald-950 resize-none"
                        rows={2}
                    />
                </div>

                {/* GPS */}
                <div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <button
                            type="button"
                            onClick={captureGPS}
                            className={`flex-1 flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${gpsStatus === 'success' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : gpsStatus === 'error' ? 'bg-rose-50 border-rose-300 text-rose-700' : 'bg-white border-emerald-100 text-emerald-900/40'}`}
                        >
                            <div className="flex items-center gap-3">
                                <MapPin size={20} className={gpsStatus === 'searching' || isWatchingGps ? 'animate-pulse text-emerald-600' : ''} />
                                <div className="text-left">
                                    <span className="block text-xs font-black uppercase">
                                        {gpsStatus === 'success'
                                            ? `GPS OK (${formatGpsAccuracy(currentLocation.acc)})`
                                            : gpsStatus === 'searching'
                                                ? 'Estabilizando GPS...'
                                                : gpsStatus === 'error'
                                                    ? 'Error GPS · Reintentar'
                                                    : 'Activar GPS'}
                                    </span>
                                    {isWatchingGps && (
                                        <span className="block text-[10px] font-bold text-emerald-600/80">
                                            Lectura continua activa · Toca para fijar
                                        </span>
                                    )}
                                </div>
                            </div>
                            {gpsStatus === 'success' && <Check size={20} />}
                        </button>

                        <button
                            type="button"
                            onClick={startGpsAveraging}
                            className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-black uppercase transition-all sm:w-auto ${isAveragingGps ? 'border-amber-500 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'}`}
                        >
                            <Compass size={16} className={isAveragingGps ? 'animate-spin' : ''} />
                            <span>{isAveragingGps ? `Promediando (${averagedSamplesCount}) · Aplicar` : 'Promediar 5 s'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsMapOpen((prev) => !prev)}
                            className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-black uppercase transition-all sm:w-auto ${isMapOpen ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'}`}
                        >
                            <Crosshair size={16} />
                            <span>{isMapOpen ? 'Ocultar mapa' : 'Situar / Afinar en mapa'}</span>
                        </button>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        {gpsStatus === 'success' && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${
                                        gnssQuality.isRtkFix
                                            ? 'bg-emerald-600 text-white shadow-sm'
                                            : gnssQuality.isSubmeter
                                                ? 'bg-cyan-100 text-cyan-900 border border-cyan-300'
                                                : 'bg-slate-100 text-slate-700'
                                    }`}
                                >
                                    {gnssQuality.label}
                                </span>
                                {averagedSamplesCount > 1 && (
                                    <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-1 text-[10px] font-bold text-indigo-800">
                                        Promedio {averagedSamplesCount} muestras
                                    </span>
                                )}
                            </div>
                        )}
                        <button
                            type="button"
                            aria-pressed={requireRtkFix}
                            onClick={() => setRequireRtkFix((v) => !v)}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10px] font-black uppercase transition-colors ${
                                requireRtkFix
                                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                    : 'border-emerald-100 bg-white text-emerald-900/50 hover:border-emerald-300'
                            }`}
                        >
                            <Lock size={11} />
                            <span>Bloqueo RTK (≤ 5 cm)</span>
                        </button>
                    </div>

                    {nearbyDuplicates.length > 0 && (
                        <div role="alert" className="mt-2 p-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold flex items-start gap-2">
                            <AlertTriangle size={16} className="text-amber-700 shrink-0 mt-0.5" />
                            <span>
                                Posible duplicado a <strong>{formatDistanceMeters(nearbyDuplicates[0].distanceMeters)}</strong>:{' '}
                                {nearbyDuplicates[0].log.seedName || 'Plantón'}
                                {nearbyDuplicates[0].log.saplingSize ? ` (${getOptionLabel(SAPLING_SIZE_OPTIONS, nearbyDuplicates[0].log.saplingSize)})` : ''}
                                {nearbyDuplicates[0].log.userName ? ` · por ${nearbyDuplicates[0].log.userName}` : ''}.
                                Revisa el mapa antes de guardar si ya estaba censado.
                            </span>
                        </div>
                    )}

                    {isMapOpen && (
                        <PrecisionMapPicker
                            location={currentLocation}
                            rawGpsLocation={rawGpsLocation}
                            existingLogs={mapLogs}
                            editingLogId={editingLogId}
                            isManuallyPinned={isManuallyPinned}
                            currentUserId={currentUserId}
                            isCensusMode={isCensusMode}
                            onSelectCoordinates={handleSelectCoordinates}
                            onRecenterGps={handleRecenterGps}
                            onClose={() => setIsMapOpen(false)}
                        />
                    )}
                </div>

                {/* Photo */}
                <div className="pt-2">
                    <label className="text-xs font-bold text-emerald-900 uppercase tracking-[0.14em] block mb-3 px-1">Foto (Opcional)</label>
                    {!formData.photo && (!initialData?.photoUrl || formData.photoDeleted) ? (
                        <label className="w-full flex items-center justify-center p-6 border-2 border-dashed border-emerald-200 rounded-2xl cursor-pointer hover:bg-emerald-50 transition-colors">
                            <Camera size={24} className="text-emerald-700" />
                            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoChange} />
                        </label>
                    ) : (
                        <div className="relative h-40 rounded-xl overflow-hidden bg-black/5">
                            <img src={formData.photo || (formData.photoDeleted ? null : initialData?.photoUrl)} className="w-full h-full object-contain" alt="Evidencia" />
                            <div className="absolute top-2 right-2 flex gap-2">
                                <label aria-label="Cambiar foto" className="bg-black/60 text-white p-2 rounded-full backdrop-blur-md cursor-pointer">
                                    <Pencil size={14} />
                                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoChange} />
                                </label>
                                <button type="button" aria-label="Quitar foto" onClick={() => setFormData((p) => ({ ...p, photo: null, photoDeleted: true }))} className="bg-red-600 text-white p-2 rounded-full shadow-lg">
                                    <X size={14} />
                                </button>
                            </div>
                            {initialData?.photoUrl && !formData.photo && !formData.photoDeleted && (
                                <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded backdrop-blur-md">
                                    Foto actual
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {validationError && (
                    <div role="alert" className="p-3.5 rounded-2xl bg-amber-100 border border-amber-400 text-amber-950 text-xs font-bold flex items-center gap-2.5">
                        <AlertTriangle size={16} className="text-amber-800 shrink-0" />
                        <span>{validationError}</span>
                    </div>
                )}

                {/* Botones de Acción */}
                <div className="sticky bottom-24 z-30 bg-white/95 backdrop-blur-md p-3 rounded-3xl border border-emerald-200 shadow-lg space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-900 px-1">
                        <span className="truncate">{activeSpeciesLabel || 'Sin especie seleccionada'}</span>
                        <span className="font-mono text-[11px]">
                            {currentLocation?.lat ? `GPS ±${Math.round(currentLocation.acc || 0)} m` : 'Sin GPS'}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSaving || isProcessingPhoto}
                        className={`btn-premium w-full text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 ${isSaving || isProcessingPhoto ? 'bg-gray-400' : 'bg-emerald-700 hover:bg-emerald-800'}`}
                    >
                        <Save size={18} />
                        <span>
                            {isSaving ? 'Guardando...' :
                                isProcessingPhoto ? 'Procesando Foto...' :
                                    isCensusMode
                                        ? (initialData ? 'Actualizar Plantón' : 'Guardar Plantón Vivo')
                                        : (initialData ? 'Actualizar Registro' : 'Registrar Siembra')}
                        </span>
                    </button>
                </div>

                {initialData && onDelete && (
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={isSaving}
                        className="w-full bg-red-50 text-red-600 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 mt-2 border border-red-100 hover:bg-red-100 transition-colors"
                    >
                        <Trash2 size={18} />
                        <span>Eliminar Registro</span>
                    </button>
                )}

                <button
                    type="button"
                    onClick={onCancel}
                    disabled={isSaving}
                    className="w-full bg-transparent text-emerald-900 py-3 font-bold text-sm hover:text-emerald-950 underline"
                >
                    Cancelar
                </button>
            </section>
        </div>
    );
};

export default SowingForm;
