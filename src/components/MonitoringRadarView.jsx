import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    Navigation, Sprout, CloudRain, Thermometer, BarChart3,
    Camera, CheckCircle2, MapPin, PlusCircle, Search, X, Tag,
    Droplets, Upload, AlertTriangle, Shovel, Crosshair, Radio
} from 'lucide-react';
import MapView from './MapView';
import {
    CHECKUP_STATUSES,
    CHECKUP_STATUS_LIST,
    calculateDistanceMeters,
    formatDistanceMeters,
    calculateBearingCardinal,
    computeMonitoringStats,
    fetchPostSowingRainfall
} from '../utils/monitoringUtils';
import {
    SOIL_TEXTURES,
    SOIL_PROBE_SURFACE_STATES,
    computeHourlyHydricBalance,
    parseMeteoCsv,
    fetchHourlyHydricBalance
} from '../utils/hydricBalanceUtils';
import { MARKER_COLORS } from '../utils/sowingUtils';
import { formatGpsAccuracy } from '../utils/mapLayers';
import {
    classifyGnssQuality,
    computeRelativeOffsetMeters,
    MARKER_PLACEMENT_OPTIONS
} from '../utils/gnssRtkUtils';
import { findLogByNfcTag, scanNfcTagOnce } from '../utils/webNfcUtils';

const BreakdownBars = ({ title, items }) => {
    const withReviewed = items.filter((item) => item.reviewed > 0);
    const displayItems = (withReviewed.length > 0 ? withReviewed : items).slice(0, 6);

    return (
        <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-5 space-y-3">
            <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400">{title}</h5>
            {displayItems.length === 0 ? (
                <p className="text-xs text-slate-500">Sin datos registrados.</p>
            ) : (
                <div className="space-y-3">
                    {displayItems.map((item) => (
                        <div key={item.label} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="truncate font-bold text-slate-200">{item.label}</span>
                                <span className="shrink-0 font-mono text-[11px] font-bold text-slate-400">
                                    {item.survivalPct !== null
                                        ? `${item.survivalPct}% (${item.alive}/${item.reviewed})`
                                        : `0/${item.total} rev.`}
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                                <div
                                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                                    style={{ width: `${item.survivalPct ?? 0}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const MonitoringRadarView = ({
    campaign,
    logs = [],
    seeds = [],
    checkups = [],
    canManage = false,
    onAddSoilProbe = null,
    onSelectLog,
    onStartReview,
    isRealUser,
    onLoginClick
}) => {
    const [radarFilter, setRadarFilter] = useState('all'); // 'all' | 'unreviewed' | 'alive' | 'issues'
    const [codeQuery, setCodeQuery] = useState('');
    const [userGps, setUserGps] = useState(null);
    const [isRadarActive, setIsRadarActive] = useState(false);
    const [gpsError, setGpsError] = useState('');
    const [stakeoutLog, setStakeoutLog] = useState(null);
    const [isScanningNfc, setIsScanningNfc] = useState(false);
    const [nfcFeedback, setNfcFeedback] = useState(null);
    const [climateData, setClimateData] = useState(null);
    const [loadingClimate, setLoadingClimate] = useState(false);
    const [hourlyRawMeteo, setHourlyRawMeteo] = useState(null);
    const [csvMeteoLabel, setCsvMeteoLabel] = useState('');
    const [soilTextureOverride, setSoilTextureOverride] = useState(campaign?.soilTexture || 'arenoso');
    const [probeDate, setProbeDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [probeDepthCm, setProbeDepthCm] = useState('');
    const [probeSurfaceState, setProbeSurfaceState] = useState('humedo');
    const [probeNotes, setProbeNotes] = useState('');
    const [isSavingProbe, setIsSavingProbe] = useState(false);
    const [activeSubTab, setActiveSubTab] = useState('radar');
    const watchIdRef = useRef(null);
    const csvInputRef = useRef(null);

    useEffect(() => {
        if (campaign?.soilTexture) {
            setSoilTextureOverride(campaign.soilTexture);
        }
    }, [campaign?.soilTexture]);

    const stopRadar = () => {
        if (watchIdRef.current !== null && typeof navigator?.geolocation?.clearWatch === 'function') {
            navigator.geolocation.clearWatch(watchIdRef.current);
        }
        watchIdRef.current = null;
        setIsRadarActive(false);
    };

    useEffect(() => {
        return () => stopRadar();
    }, []);

    const toggleRadar = () => {
        if (isRadarActive) {
            stopRadar();
            return;
        }
        if (!('geolocation' in navigator)) {
            setGpsError('Tu navegador no soporta geolocalización.');
            return;
        }
        setGpsError('');
        setIsRadarActive(true);

        const onPos = (pos) => {
            setUserGps({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                acc: pos.coords.accuracy
            });
        };
        const onErr = (err) => {
            console.warn('Radar GPS error', err);
            setGpsError('No se pudo obtener tu ubicación GPS en tiempo real.');
            stopRadar();
        };

        if (typeof navigator.geolocation.watchPosition === 'function') {
            watchIdRef.current = navigator.geolocation.watchPosition(onPos, onErr, {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            });
        } else {
            navigator.geolocation.getCurrentPosition(onPos, onErr, {
                enableHighAccuracy: true,
                timeout: 8000,
                maximumAge: 0
            });
        }
    };

    const stats = useMemo(
        () => computeMonitoringStats(logs, seeds, checkups),
        [logs, seeds, checkups]
    );
    const { semillistas } = stats;

    // Compute climate summary (Open-Meteo Archive API) from campaign start/first log until yesterday
    const climateQuery = useMemo(() => {
        const validLogs = logs.filter((l) => typeof l.location?.lat === 'number' && typeof l.location?.lng === 'number');
        const centerLat = validLogs.length > 0
            ? validLogs.reduce((acc, l) => acc + l.location.lat, 0) / validLogs.length
            : campaign?.coordinates?.lat ?? null;
        const centerLng = validLogs.length > 0
            ? validLogs.reduce((acc, l) => acc + l.location.lng, 0) / validLogs.length
            : campaign?.coordinates?.lng ?? null;

        const timestampsSec = logs
            .map((l) => l.timestamp?.seconds)
            .filter((s) => typeof s === 'number' && s > 0);
        if (campaign?.createdAt?.seconds) {
            timestampsSec.push(campaign.createdAt.seconds);
        }

        const yesterdayMs = Date.now() - 86400000;
        const endDateIso = new Date(yesterdayMs).toISOString().slice(0, 10);
        const minSec = timestampsSec.length > 0 ? Math.min(...timestampsSec) : Math.floor(yesterdayMs / 1000) - 86400 * 30;
        let startDateIso = new Date(minSec * 1000).toISOString().slice(0, 10);
        if (startDateIso > endDateIso) {
            startDateIso = endDateIso;
        }

        return { lat: centerLat, lng: centerLng, startDateIso, endDateIso };
    }, [logs, campaign?.coordinates?.lat, campaign?.coordinates?.lng, campaign?.createdAt?.seconds]);

    const [fetchedHydricBalance, setFetchedHydricBalance] = useState(null);

    useEffect(() => {
        let isMounted = true;
        if (climateQuery.lat == null || climateQuery.lng == null) return;

        setLoadingClimate(true);
        fetchPostSowingRainfall(climateQuery).then((res) => {
            if (!isMounted) return;
            setClimateData(res);
            setLoadingClimate(false);
        });

        fetchHourlyHydricBalance({
            ...climateQuery,
            soilTexture: soilTextureOverride,
            altitudeMeters: campaign?.altitudeMeters ?? 150,
            soilProbes: campaign?.soilProbes || []
        }).then((res) => {
            if (!isMounted) return;
            setFetchedHydricBalance(res);
        });

        return () => {
            isMounted = false;
        };
    }, [climateQuery, soilTextureOverride, campaign?.altitudeMeters, campaign?.soilProbes]);

    const hydricBalance = useMemo(() => {
        if (hourlyRawMeteo) {
            return computeHourlyHydricBalance({
                ...hourlyRawMeteo,
                soilTexture: soilTextureOverride,
                altitudeMeters: campaign?.altitudeMeters ?? 150,
                soilProbes: campaign?.soilProbes || []
            });
        }
        return fetchedHydricBalance;
    }, [hourlyRawMeteo, fetchedHydricBalance, soilTextureOverride, campaign?.altitudeMeters, campaign?.soilProbes]);

    const handleMeteoCsvUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = parseMeteoCsv(text);
            if (parsed.hourlyTimes.length > 0) {
                setHourlyRawMeteo(parsed);
                setCsvMeteoLabel(file.name);
            }
        } catch (err) {
            console.error('Error parsing Meteo CSV', err);
        }
    };

    const handleSubmitSoilProbe = async (e) => {
        e.preventDefault();
        if (!onAddSoilProbe || probeDepthCm === '') return;
        setIsSavingProbe(true);
        try {
            await onAddSoilProbe({
                date: probeDate,
                wetDepthCm: Number(probeDepthCm),
                surfaceState: probeSurfaceState,
                notes: probeNotes
            });
            setProbeDepthCm('');
            setProbeNotes('');
        } finally {
            setIsSavingProbe(false);
        }
    };

    const sortedRadarLogs = useMemo(() => {
        const normalizedQuery = codeQuery.trim().toLowerCase();

        const filtered = logs.filter((log) => {
            if (radarFilter === 'unreviewed' && log.lastCheckupStatus) return false;
            if (radarFilter === 'alive' && log.lastCheckupStatus !== 'alive') return false;
            if (radarFilter === 'issues' && !['dead', 'predated', 'not_found'].includes(log.lastCheckupStatus)) return false;

            if (!normalizedQuery) return true;
            return [
                log.markerCode,
                log.nfcTagId,
                log.markerColor,
                log.seedName,
                log.microsite,
                log.notes
            ].some((value) => String(value || '').toLowerCase().includes(normalizedQuery));
        });

        const getCodeMatchRank = (log) => {
            if (!normalizedQuery) return 2;
            const code = String(log.markerCode || '').toLowerCase();
            if (!code) return 2;
            if (code === normalizedQuery || code.endsWith(`-${normalizedQuery}`) || code.endsWith(normalizedQuery)) return 0;
            if (code.includes(normalizedQuery)) return 1;
            return 2;
        };

        return filtered
            .map((log) => {
                const distanceMeters = userGps && typeof log.location?.lat === 'number' && typeof log.location?.lng === 'number'
                    ? calculateDistanceMeters(userGps.lat, userGps.lng, log.location.lat, log.location.lng)
                    : null;
                const bearing = userGps && distanceMeters !== null
                    ? calculateBearingCardinal(userGps.lat, userGps.lng, log.location.lat, log.location.lng)
                    : '';
                return { log, distanceMeters, bearing, codeRank: getCodeMatchRank(log) };
            })
            .sort((a, b) => {
                if (normalizedQuery && a.codeRank !== b.codeRank) {
                    return a.codeRank - b.codeRank;
                }
                if (userGps) {
                    if (a.distanceMeters !== null && b.distanceMeters !== null) {
                        return a.distanceMeters - b.distanceMeters;
                    }
                    if (a.distanceMeters !== null) return -1;
                    if (b.distanceMeters !== null) return 1;
                }
                const revA = a.log.lastCheckupStatus ? 1 : 0;
                const revB = b.log.lastCheckupStatus ? 1 : 0;
                return revA - revB;
            });
    }, [logs, radarFilter, codeQuery, userGps]);

    const singleCodeMatch = codeQuery.trim() && sortedRadarLogs.length === 1 ? sortedRadarLogs[0].log : null;
    const stakeoutOffset = stakeoutLog && userGps
        ? computeRelativeOffsetMeters(userGps, stakeoutLog.location)
        : null;
    const liveGnssQuality = classifyGnssQuality(userGps?.acc);

    const handleCodeInputKeyDown = (e) => {
        if (e.key === 'Enter' && singleCodeMatch) {
            e.preventDefault();
            if (isRealUser) onStartReview(singleCodeMatch);
            else onLoginClick?.();
        }
    };

    const handleScanNfcReview = async () => {
        setIsScanningNfc(true);
        setNfcFeedback({ type: 'info', message: 'Acerca el móvil a la etiqueta NFC del punto...' });
        try {
            const { serialNumber, textRecord } = await scanNfcTagOnce();
            const matched = findLogByNfcTag(logs, serialNumber) || findLogByNfcTag(logs, textRecord);
            if (!matched) {
                setNfcFeedback({
                    type: 'warn',
                    message: `Chip NFC leído (${serialNumber}), pero no coincide con ningún golpe registrado.`
                });
                return;
            }
            setCodeQuery(matched.markerCode || serialNumber);
            setNfcFeedback({
                type: 'success',
                message: `Punto localizado vía NFC: ${matched.markerCode || matched.seedName}`
            });
            if (isRealUser) onStartReview(matched);
            else onLoginClick?.();
        } catch (err) {
            setNfcFeedback({
                type: 'error',
                message: err?.message || 'Error leyendo etiqueta NFC.'
            });
        } finally {
            setIsScanningNfc(false);
        }
    };

    const handleStartStakeout = (log) => {
        setStakeoutLog(log);
        if (!isRadarActive) {
            toggleRadar();
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Scientific Evidence KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cobertura Revisión</p>
                    <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-3xl font-black text-white">{stats.reviewCoveragePct}%</span>
                        <span className="text-xs font-bold text-slate-400">
                            ({stats.reviewedLogs}/{stats.totalLogs} puntos)
                        </span>
                    </div>
                </div>

                <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-5">
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Tasa Supervivencia</p>
                    <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-3xl font-black text-emerald-300">
                            {stats.survivalRatePct !== null ? `${stats.survivalRatePct}%` : '--'}
                        </span>
                        <span className="text-xs font-bold text-emerald-400/80">
                            ({stats.aliveLogs} puntos vivos)
                        </span>
                    </div>
                </div>

                <div className="rounded-3xl border border-teal-500/20 bg-teal-500/10 p-5">
                    <p className="text-[10px] font-black uppercase tracking-widest text-teal-400">Plántulas Vivas</p>
                    <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-3xl font-black text-white">{stats.totalSurvivingSeedlings}</span>
                        <span className="text-xs font-bold text-teal-400/80">emergidas</span>
                    </div>
                </div>

                <div className="rounded-3xl border border-blue-500/20 bg-blue-500/10 p-5">
                    <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-blue-400">
                        <CloudRain size={12} /> Lluvia Post-Siembra
                    </p>
                    {loadingClimate ? (
                        <p className="mt-2 text-xs font-bold text-slate-400">Consultando Open-Meteo...</p>
                    ) : climateData ? (
                        <div className="mt-1 space-y-0.5">
                            <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-black text-white">{climateData.totalRainMm} mm</span>
                                <span className="text-xs font-bold text-blue-300">({climateData.rainyDays} d. lluvia)</span>
                            </div>
                            {climateData.maxTempC !== null && (
                                <p className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                                    <Thermometer size={11} /> Máx. periodo: {climateData.maxTempC} °C
                                </p>
                            )}
                        </div>
                    ) : (
                        <p className="mt-2 text-xs text-slate-400">Sin datos climáticos disponibles</p>
                    )}
                </div>
            </div>

            {/* Botón Rojo summary pill + Sub-tabs */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div role="tablist" aria-label="Vistas de seguimiento" className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-slate-950/70 p-1.5">
                    {[
                        { id: 'radar', label: 'Radar y Diana' },
                        { id: 'hydric', label: 'Botón Rojo y Catas' },
                        { id: 'analytics', label: 'Analítica Semillistas' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={activeSubTab === tab.id}
                            onClick={() => setActiveSubTab(tab.id)}
                            className={`rounded-xl px-3.5 py-2 text-xs font-black uppercase tracking-wider transition-all ${activeSubTab === tab.id
                                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                                : 'text-slate-300 hover:bg-white/5 hover:text-white'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {hydricBalance && (
                    <button
                        type="button"
                        onClick={() => setActiveSubTab('hydric')}
                        className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-black uppercase transition-all ${hydricBalance.redButton.status === 'green'
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                            : hydricBalance.redButton.status === 'red'
                                ? 'border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                                : 'border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                            }`}
                    >
                        <Droplets size={14} />
                        <span>Botón Rojo: {hydricBalance.redButton.label} · {hydricBalance.calibratedDepthCm} cm</span>
                    </button>
                )}
            </div>

            {/* Inteligencia Hídrica · Semáforo Botón Rojo y Catas de Suelo */}
            {activeSubTab === 'hydric' && (
            <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="rounded-xl bg-blue-500/15 p-2 text-blue-400">
                            <Droplets size={18} />
                        </div>
                        <div>
                            <h4 className="text-sm font-black uppercase text-white">
                                Inteligencia Hídrica · Semáforo Botón Rojo
                            </h4>
                            <p className="text-[11px] text-slate-400">
                                Balance horario con escorrentía y calibración por cata de azada
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            aria-label="Textura para balance hídrico"
                            value={soilTextureOverride}
                            onChange={(e) => setSoilTextureOverride(e.target.value)}
                            className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 outline-none focus:border-blue-400"
                        >
                            {SOIL_TEXTURES.map((tex) => (
                                <option key={tex.id} value={tex.id}>
                                    {tex.label}
                                </option>
                            ))}
                        </select>

                        <input
                            ref={csvInputRef}
                            type="file"
                            accept=".csv,.txt"
                            aria-label="Seleccionar archivo CSV de MeteoElx"
                            className="hidden"
                            onChange={handleMeteoCsvUpload}
                        />
                        <button
                            type="button"
                            onClick={() => csvInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-black uppercase text-blue-300 hover:bg-blue-500/20"
                        >
                            <Upload size={13} />
                            <span>{csvMeteoLabel ? `CSV: ${csvMeteoLabel}` : 'Importar CSV MeteoElx'}</span>
                        </button>
                    </div>
                </div>

                {hydricBalance ? (
                    <div className="space-y-3">
                        <div className={`rounded-2xl border p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${hydricBalance.redButton.status === 'green'
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                            : hydricBalance.redButton.status === 'red'
                                ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                                : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                            }`}
                        >
                            <div>
                                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${hydricBalance.redButton.status === 'green'
                                    ? 'bg-emerald-500 text-slate-950'
                                    : hydricBalance.redButton.status === 'red'
                                        ? 'bg-rose-500 text-white'
                                        : 'bg-amber-400 text-slate-950'
                                    }`}
                                >
                                    {hydricBalance.redButton.label}
                                </span>
                                <p className="mt-1.5 text-sm font-black text-white">{hydricBalance.redButton.headline}</p>
                                <p className="text-xs opacity-90">{hydricBalance.redButton.recommendation}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3">
                                <p className="text-[10px] font-black uppercase text-slate-400">Lluvia Efectiva</p>
                                <p className="mt-0.5 text-lg font-black text-white">{hydricBalance.effectiveRainMm} mm</p>
                                <p className="text-[10px] text-slate-400">Escorrentía: {hydricBalance.runoffLossMm} mm</p>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3">
                                <p className="text-[10px] font-black uppercase text-slate-400">Frente Húmedo</p>
                                <p className="mt-0.5 text-lg font-black text-emerald-300">{hydricBalance.calibratedDepthCm} cm</p>
                                <p className="text-[10px] text-slate-400">
                                    {hydricBalance.flags.calibratedByProbe
                                        ? 'Calibrado por cata real'
                                        : 'Obj. 40–50 cm · Quercus 80+'}
                                </p>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3">
                                <p className="text-[10px] font-black uppercase text-slate-400">Post-Lluvia Útil</p>
                                <p className="mt-0.5 text-lg font-black text-white">
                                    {hydricBalance.daysSinceLastEffectiveRain !== null
                                        ? `${hydricBalance.daysSinceLastEffectiveRain} d`
                                        : '--'}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                    {hydricBalance.flags.sandyDryingAlert
                                        ? 'Alerta desecación superficial'
                                        : `Umbral ${hydricBalance.soil.dryingDaysWarning} días`}
                                </p>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3">
                                <p className="text-[10px] font-black uppercase text-slate-400">Descartadas</p>
                                <p className="mt-0.5 text-lg font-black text-white">
                                    {Number((hydricBalance.lightRainIgnoredMm + hydricBalance.septemberIgnoredMm).toFixed(1))} mm
                                </p>
                                <p className="text-[10px] text-slate-400">
                                    {hydricBalance.flags.septemberWarning ? 'Incl. lluvias septiembre' : 'Lluvias < 5 mm/d'}
                                </p>
                            </div>
                        </div>

                        {hydricBalance.flags.sandyDryingAlert && (
                            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-200">
                                <AlertTriangle size={14} className="shrink-0 text-amber-400" />
                                <span>Ventana arenosa avanzando: valorar sustrato húmedo o semilla seca.</span>
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="text-xs text-slate-400">
                        Sin serie horaria disponible aún; importa un CSV de MeteoElx o espera la consulta horaria.
                    </p>
                )}

                {/* Catas de Suelo */}
                <div className="border-t border-white/10 pt-3 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            <Shovel size={12} className="text-emerald-400" />
                            Catas de Suelo ({Array.isArray(campaign?.soilProbes) ? campaign.soilProbes.length : 0})
                        </span>
                    </div>

                    {Array.isArray(campaign?.soilProbes) && campaign.soilProbes.length > 0 && (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {campaign.soilProbes.slice(0, 4).map((probe, idx) => (
                                <div key={probe.id || idx} className="rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-xs">
                                    <div className="flex items-center justify-between font-bold text-white">
                                        <span>{probe.date}</span>
                                        <span className="text-emerald-300">{probe.wetDepthCm} cm húmedos</span>
                                    </div>
                                    <p className="text-[11px] text-slate-400">
                                        {SOIL_PROBE_SURFACE_STATES.find((s) => s.id === probe.surfaceState)?.label || probe.surfaceState}
                                        {probe.notes ? ` · ${probe.notes}` : ''}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}

                    {canManage && onAddSoilProbe && (
                        <form onSubmit={handleSubmitSoilProbe} className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                            <input
                                type="date"
                                aria-label="Fecha cata de suelo"
                                value={probeDate}
                                onChange={(e) => setProbeDate(e.target.value)}
                                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs font-bold text-white outline-none focus:border-emerald-500"
                            />
                            <input
                                type="number"
                                min="0"
                                max="200"
                                aria-label="Profundidad frente húmedo (cm)"
                                placeholder="Prof. húmeda (cm)"
                                value={probeDepthCm}
                                onChange={(e) => setProbeDepthCm(e.target.value)}
                                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs font-bold text-white outline-none focus:border-emerald-500"
                            />
                            <select
                                aria-label="Estado 2 cm superficiales"
                                value={probeSurfaceState}
                                onChange={(e) => setProbeSurfaceState(e.target.value)}
                                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs font-bold text-white outline-none focus:border-emerald-500"
                            >
                                {SOIL_PROBE_SURFACE_STATES.map((st) => (
                                    <option key={st.id} value={st.id}>{st.label}</option>
                                ))}
                            </select>
                            <input
                                type="text"
                                aria-label="Notas de cata"
                                placeholder="Notas cata (ej. Barbasena)"
                                value={probeNotes}
                                onChange={(e) => setProbeNotes(e.target.value)}
                                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                            />
                            <button
                                type="submit"
                                disabled={isSavingProbe || probeDepthCm === ''}
                                className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-black uppercase text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
                            >
                                {isSavingProbe ? 'Guardando...' : 'Registrar Cata'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
            )}

            {/* Official Semillistas Survival Metrics (T1 Emergence, S1 Global, S2 Post-Summer) */}
            {activeSubTab === 'analytics' && (
            <div className="space-y-6">
            {stats.reviewedLogs > 0 && semillistas.t1EvaluatedLogs === 0 && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
                    Hay {stats.reviewedLogs} revisión(es) registradas sin fase Semillistas (T1/T2) heredadas de registros anteriores; los porcentajes de emergencia y supervivencia estival solo computan revisiones con fase asignada.
                </div>
            )}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-3xl border border-emerald-500/20 bg-slate-950/60 p-4 space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                        % Emergencia (T1)
                    </p>
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-white">
                            {semillistas.emergenceSeedPct !== null ? `${semillistas.emergenceSeedPct}%` : '--'}
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                            {semillistas.emergenceHolePct !== null
                                ? `${semillistas.emergenceHolePct}% golpes`
                                : 'Sin datos T1'}
                        </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-400">
                        {semillistas.t1EvaluatedLogs > 0
                            ? `${semillistas.totalT1Emerged}/${semillistas.totalT1SownSeeds} sem.${semillistas.quercusEstimatedLogs > 0 ? ` · incl. ${semillistas.quercusEstimatedLogs} Quercus sin T1` : ''}`
                            : 'Registra revisiones T1 (primavera) para calcular germinación.'}
                    </p>
                </div>

                <div className="rounded-3xl border border-teal-500/20 bg-slate-950/60 p-4 space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-teal-400">
                        Supervivencia 1 (Global)
                    </p>
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-white">
                            {semillistas.survival1Pct !== null ? `${semillistas.survival1Pct}%` : '--'}
                        </span>
                        <span className="text-xs font-bold text-slate-400">T2 / Sembradas T0</span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-400">
                        {semillistas.t2EvaluatedLogs > 0
                            ? `${semillistas.totalT2Alive}/${semillistas.totalT2SownSeeds} sem.${semillistas.totalT2HalfAlive > 0 ? ` · ${semillistas.totalT2HalfAlive} medio vivas` : ''}`
                            : 'Pendiente de revisión post-estival (T2+).'}
                    </p>
                </div>

                <div className="rounded-3xl border border-amber-500/20 bg-slate-950/60 p-4 space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                        Supervivencia 2 (Estival)
                    </p>
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-white">
                            {semillistas.survival2Pct !== null ? `${semillistas.survival2Pct}%` : '--'}
                        </span>
                        <span className="text-xs font-bold text-slate-400">T2 / Vivas T1</span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-400">
                        {semillistas.s2BaselineCount > 0
                            ? `${semillistas.s2AliveCount}/${semillistas.s2BaselineCount} emerg. superan el verano`
                            : 'Requiere golpes emergidos con revisión T1 y T2.'}
                    </p>
                </div>
            </div>

            {/* Scientific Comparison Breakdowns */}
            <div className="space-y-3">
                <h4 className="flex items-center gap-2 px-1 text-base font-black uppercase text-white">
                    <BarChart3 size={18} className="text-emerald-400" />
                    Evidencia Metodológica (Éxito por Variable)
                </h4>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <BreakdownBars title="Por Micrositio / Nodriza" items={stats.byMicrosite} />
                    <BreakdownBars title="Por Orientación" items={stats.byOrientation} />
                    <BreakdownBars title="Por Especie y Tratamiento" items={stats.byTreatment} />
                </div>
            </div>
            </div>
            )}

            {/* Map colored by survival status + Live GPS Radar button */}
            {activeSubTab === 'radar' && (
            <div className="space-y-6">
            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-slate-300">
                            <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Sin revisar
                        </span>
                        {CHECKUP_STATUS_LIST.map((s) => (
                            <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-slate-300">
                                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                                {s.shortLabel}
                            </span>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={toggleRadar}
                        className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-black uppercase tracking-wider transition-all ${isRadarActive
                            ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                            : 'border border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20'
                            }`}
                    >
                        <Navigation size={15} className={isRadarActive ? 'animate-pulse' : ''} />
                        <span>
                            {isRadarActive
                                ? `Radar GPS Activo (${userGps ? `±${formatGpsAccuracy(userGps.acc)}` : 'buscando'})`
                                : 'Activar Radar GPS en Campo'}
                        </span>
                    </button>
                </div>

                {gpsError && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-bold text-red-300">
                        {gpsError}
                    </div>
                )}

                <MapView
                    logs={sortedRadarLogs.map((entry) => entry.log)}
                    onSelect={onSelectLog}
                    colorByStatus={true}
                    userLocation={userGps}
                />
            </div>

            {/* Field Proximity Radar List */}
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h4 className="flex items-center gap-2 text-base font-black uppercase text-white">
                            <Sprout size={18} className="text-emerald-400" />
                            Puntos para Revisión {userGps ? '(Ordenados por cercanía)' : ''}
                        </h4>
                        <p className="text-xs text-slate-400">
                            Localiza el hoyo usando el satélite, la distancia en metros y la fotografía original T=0.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-950 p-1">
                        {[
                            { id: 'all', label: 'Todos' },
                            { id: 'unreviewed', label: 'Sin revisar' },
                            { id: 'alive', label: 'Vivos' },
                            { id: 'issues', label: 'Incidencias' }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setRadarFilter(tab.id)}
                                className={`rounded-lg px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition-all ${radarFilter === tab.id
                                    ? 'bg-emerald-500 text-slate-950'
                                    : 'text-slate-400 hover:text-white'
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Buscador instantáneo por código físico */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={codeQuery}
                            onChange={(e) => setCodeQuery(e.target.value)}
                            onKeyDown={handleCodeInputKeyDown}
                            placeholder="Código físico (ej. 014) o especie..."
                            aria-label="Buscar punto por código físico o especie"
                            className="w-full rounded-2xl border border-white/10 bg-slate-950 pl-10 pr-9 py-2.5 text-sm font-medium text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
                        />
                        {codeQuery && (
                            <button
                                type="button"
                                aria-label="Limpiar búsqueda de código físico"
                                onClick={() => setCodeQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                            >
                                <X size={15} />
                            </button>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={handleScanNfcReview}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-black uppercase transition-colors shrink-0 ${isScanningNfc ? 'bg-amber-400 text-slate-950' : 'border border-indigo-400/40 bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30'}`}
                    >
                        <Radio size={14} className={isScanningNfc ? 'animate-pulse' : ''} />
                        <span>{isScanningNfc ? 'Leyendo NFC...' : 'Escanear NFC'}</span>
                    </button>
                    {singleCodeMatch && (
                        <button
                            type="button"
                            onClick={() => (isRealUser ? onStartReview(singleCodeMatch) : onLoginClick?.())}
                            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-400 px-4 py-2.5 text-xs font-black uppercase text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-300 shrink-0"
                        >
                            <Tag size={13} />
                            <span>Revisar 1-toque {singleCodeMatch.markerCode || singleCodeMatch.seedName}</span>
                        </button>
                    )}
                </div>

                {nfcFeedback && (
                    <div
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                            nfcFeedback.type === 'error'
                                ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                                : nfcFeedback.type === 'warn'
                                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                                    : 'border-indigo-400/30 bg-indigo-500/10 text-indigo-200'
                        }`}
                    >
                        {nfcFeedback.message}
                    </div>
                )}

                {stakeoutLog && (
                    <div
                        aria-label="Diana centimétrica QField"
                        className="rounded-2xl border border-cyan-500/40 bg-slate-950/90 p-4 space-y-3"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-cyan-300">
                                        <Crosshair size={14} />
                                        Diana Centimétrica QField (&lt; 1 m)
                                    </span>
                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${liveGnssQuality.isRtkFix ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}>
                                        {liveGnssQuality.label}
                                    </span>
                                </div>
                                <p className="mt-1 text-sm font-black uppercase text-white">
                                    {stakeoutLog.seedName} {stakeoutLog.markerCode ? `· ${stakeoutLog.markerCode}` : ''}
                                </p>
                                {stakeoutLog.markerPlacement && (
                                    <p className="text-[11px] font-semibold text-amber-300">
                                        Baliza: {MARKER_PLACEMENT_OPTIONS.find((o) => o.id === stakeoutLog.markerPlacement)?.label || stakeoutLog.markerPlacement}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setStakeoutLog(null)}
                                className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase text-slate-300 hover:bg-white/10"
                            >
                                Cerrar Diana
                            </button>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-4">
                            <svg
                                viewBox="0 0 200 200"
                                className="h-36 w-36 shrink-0"
                                role="img"
                                aria-label="Visor de aproximación centimétrica"
                            >
                                <circle cx="100" cy="100" r="90" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
                                <circle
                                    cx="100"
                                    cy="100"
                                    r="45"
                                    fill={stakeoutOffset?.inBullseye ? 'rgba(16, 185, 129, 0.16)' : 'rgba(6, 182, 212, 0.08)'}
                                    stroke={stakeoutOffset?.inBullseye ? '#10b981' : '#06b6d4'}
                                    strokeWidth="2"
                                    strokeDasharray="4 3"
                                />
                                <circle cx="100" cy="100" r="11" fill="none" stroke="#10b981" strokeWidth="1.5" />
                                <line x1="100" y1="10" x2="100" y2="190" stroke="#1e293b" strokeWidth="1" />
                                <line x1="10" y1="100" x2="190" y2="100" stroke="#1e293b" strokeWidth="1" />
                                <circle cx="100" cy="100" r="3.5" fill="#10b981" />
                                {stakeoutOffset && (
                                    <circle
                                        cx={Math.max(14, Math.min(186, 100 - (stakeoutOffset.dxMeters / 2) * 90))}
                                        cy={Math.max(14, Math.min(186, 100 + (stakeoutOffset.dyMeters / 2) * 90))}
                                        r="6"
                                        fill={stakeoutOffset.onTargetCm ? '#10b981' : '#38bdf8'}
                                        stroke="#ffffff"
                                        strokeWidth="2"
                                    />
                                )}
                            </svg>

                            <div className="flex-1 space-y-2 text-center sm:text-left">
                                {stakeoutOffset ? (
                                    <>
                                        <p className={`text-2xl font-black ${stakeoutOffset.inBullseye ? 'text-emerald-400' : 'text-cyan-300'}`}>
                                            {stakeoutOffset.formattedDistance} {stakeoutOffset.bearingCardinal}
                                        </p>
                                        <p className="text-xs font-mono text-slate-300">
                                            ΔN/S: {Math.round(stakeoutOffset.dyMeters * 100)} cm · ΔE/O: {Math.round(stakeoutOffset.dxMeters * 100)} cm
                                        </p>
                                        <p className="text-[11px] font-bold text-slate-400">
                                            {stakeoutOffset.onTargetCm
                                                ? 'Sobre el objetivo (≤ 25 cm): revisa el hoyo exacto.'
                                                : stakeoutOffset.inBullseye
                                                    ? 'Dentro del anillo de 1 m: sigue la flecha hacia el centro.'
                                                    : 'Acércate al anillo de 1 m para centrar el hoyo.'}
                                        </p>
                                    </>
                                ) : (
                                    <p className="text-xs font-semibold text-slate-400">
                                        Esperando posición GPS en campo para calcular vector centimétrico...
                                    </p>
                                )}

                                <button
                                    type="button"
                                    onClick={() => (isRealUser ? onStartReview(stakeoutLog) : onLoginClick?.())}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-black uppercase text-slate-950 hover:bg-emerald-400"
                                >
                                    <PlusCircle size={14} />
                                    <span>Abrir revisión de este punto</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {sortedRadarLogs.map(({ log, distanceMeters, bearing }) => {
                        const statusCfg = log.lastCheckupStatus ? CHECKUP_STATUSES[log.lastCheckupStatus] : null;
                        const photoSrc = log.photoUrl && log.photoUrl !== 'PENDING' ? log.photoUrl : log.photo;
                        const colorDot = log.markerColor
                            ? (MARKER_COLORS.find((c) => c.id === log.markerColor)?.dotClass || 'bg-emerald-400')
                            : null;

                        return (
                            <div
                                key={log.id}
                                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/80 p-3.5 transition-colors hover:border-emerald-500/30"
                            >
                                <button
                                    type="button"
                                    onClick={() => onSelectLog(log)}
                                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                >
                                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-800 flex items-center justify-center text-slate-600">
                                        {photoSrc ? (
                                            <img src={photoSrc} alt="" className="h-full w-full object-cover" />
                                        ) : (
                                            <Camera size={20} />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="truncate text-sm font-black uppercase text-white">
                                                {log.seedName}
                                            </span>
                                            {log.markerCode && (
                                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-black text-emerald-300">
                                                    {colorDot && <span className={`h-2 w-2 rounded-full ${colorDot}`} />}
                                                    {log.markerCode}
                                                </span>
                                            )}
                                            {log.nfcTagId && (
                                                <span className="inline-flex items-center gap-1 rounded-md border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-black text-indigo-300">
                                                    <Radio size={10} />
                                                    NFC
                                                </span>
                                            )}
                                            {(log.location?.gnssSource === 'rtk_external' || (typeof log.location?.acc === 'number' && log.location.acc <= 0.05)) && (
                                                <span className="rounded-md border border-emerald-400/40 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-black text-emerald-300">
                                                    RTK
                                                </span>
                                            )}
                                            {distanceMeters !== null && (
                                                <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/20 px-2 py-0.5 font-mono text-[10px] font-black text-blue-300">
                                                    <MapPin size={10} />
                                                    {formatDistanceMeters(distanceMeters)} {bearing}
                                                </span>
                                            )}
                                        </div>
                                        <p className="truncate text-[11px] font-medium text-slate-400">
                                            {log.microsite || 'Sin micrositio'} • Orientación {log.orientation || '-'}
                                        </p>
                                        <div className="mt-1 flex items-center gap-2">
                                            {statusCfg ? (
                                                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-black uppercase ${statusCfg.badgeClass}`}>
                                                    <CheckCircle2 size={10} />
                                                    {statusCfg.shortLabel}
                                                    {log.lastCheckupStatus === 'alive' && log.lastSurvivingCount
                                                        ? ` (${log.lastSurvivingCount} pl.)`
                                                        : ''}
                                                </span>
                                            ) : (
                                                <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-400">
                                                    Pendiente de revisión
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </button>

                                <div className="flex shrink-0 flex-col gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => (isRealUser ? onStartReview(log) : onLoginClick?.())}
                                        className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-[11px] font-black uppercase text-slate-950 transition-all hover:bg-emerald-400 active:scale-95"
                                    >
                                        <PlusCircle size={14} />
                                        <span>Revisar</span>
                                    </button>
                                    {typeof log.location?.lat === 'number' && typeof log.location?.lng === 'number' && (
                                        <button
                                            type="button"
                                            onClick={() => handleStartStakeout(log)}
                                            className="flex items-center justify-center gap-1 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-[10px] font-black uppercase text-cyan-300 transition-colors hover:bg-cyan-500/20"
                                        >
                                            <Crosshair size={12} />
                                            <span>Diana</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
            </div>
            )}
        </div>
    );
};

export default MonitoringRadarView;

