import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { addDoc, updateDoc, deleteDoc, doc, collection, serverTimestamp, query, orderBy, where, and, or, getDocs, limit, onSnapshot } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import {
    Users, LogOut, ArrowRight, AlertTriangle, History,
    Leaf, X, HelpCircle, PlusCircle, Camera, MapPin, Trash2,
    Search, ChevronDown, ChevronUp, Pencil, Wifi, WifiOff, UploadCloud,
    Check, Tag
} from 'lucide-react';
import ManualView from './ManualView';
import SowingForm from './SowingForm';
import { filterAndSortLogs } from '../utils/logUtils';
import { MARKER_COLORS, SOWER_EXPERIENCE_OPTIONS } from '../utils/sowingUtils';
import {
    SAPLING_SIZE_OPTIONS,
    ALCORQUE_STATUS_OPTIONS,
    PROTECTOR_STATUS_OPTIONS,
    PROTECTOR_TYPE_OPTIONS,
    mapSaplingSizeToGrowthStage,
    getOptionLabel
} from '../utils/censusUtils';
import { getOfflinePhoto } from '../utils/db'; // Import DB utility
import Breadcrumbs from './Breadcrumbs';
import { ThemeToggleButton } from '../context/ThemeContext';
import { useToast } from './ui/ToastProvider';

const SowerView = ({
    db, appId, campaignId, seeds, groups, campaignLogs = [],
    userId, userProfile, storage, onResetRole, isReadOnly,
    isOnline, pendingCount, saveToQueue, initialView = 'form',
    onNavigate, campaign, role, canManage = false, onManageLots = null
}) => {
    const isCensusMode = campaign?.campaignType === 'census';
    const { toast, confirmDialog } = useToast();
    const [selectedGroupId, setSelectedGroupId] = useState(null);
    const [isUserCentric, setIsUserCentric] = useState(false);
    const [groupStats, setGroupStats] = useState({});
    const [showManual, setShowManual] = useState(false);
    const [view, setView] = useState(initialView);
    const [editingLog, setEditingLog] = useState(null);
    // FormData, GPS, and Photo states moved to SowingForm
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [allTeamLogs, setAllTeamLogs] = useState([]);
    const [loadingLogs, setLoadingLogs] = useState(false);
    const [viewImage, setViewImage] = useState(null);
    const [expandedLogId, setExpandedLogId] = useState(null);
    const [stickyEnabled, setStickyEnabled] = useState(false);
    const [stickyDefaults, setStickyDefaults] = useState(null);
    const [formInstanceKey, setFormInstanceKey] = useState(0);
    const [stickySavedFeedback, setStickySavedFeedback] = useState(null);
    const [recentSpeciesState, setRecentSpeciesState] = useState([]);

    // Si la campaña es de solo lectura, forzamos la vista de historial al montar o cambiar el estado
    useEffect(() => {
        if (isReadOnly) {
            setView('history');
        }
    }, [isReadOnly]);

    // Estados para el cuaderno de campo con paginación
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState('seedName'); // 'seedName' o 'microsite'
    const [sortDirection, setSortDirection] = useState('asc'); // 'asc' o 'desc'

    // Estados para paginación
    const [currentPage, setCurrentPage] = useState(1);
    const [logsPerPage, setLogsPerPage] = useState(10);
    const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

    // Check for user-centricity and auto-select
    useEffect(() => {
        // A campaign is modern if it has participants and the user is one of them, 
        // OR if it has no groups.
        const isModern = isCensusMode || groups.length === 0 || (seeds.some(s => s.userAssignments?.length > 0));

        if (isModern && userId && !selectedGroupId) {
            setIsUserCentric(true);
            setSelectedGroupId(`user_${userId}`);
        }
    }, [isCensusMode, groups, seeds, userId, selectedGroupId]);

    // Efecto para cargar estadísticas de grupos (Only if not user-centric or if selecting)
    useEffect(() => {
        if (selectedGroupId || !campaignId || isUserCentric) return;

        const q = query(
            collection(db, 'artifacts', appId, 'public', 'data', 'logs'),
            where('campaignId', '==', campaignId)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const stats = {};
            snapshot.forEach(doc => {
                const data = doc.data();
                const gid = data.groupId;
                const count = parseInt(data.holeCount) || 1;

                if (gid) {
                    stats[gid] = (stats[gid] || 0) + count;
                }
            });
            setGroupStats(stats);
        });

        return () => unsubscribe();
    }, [campaignId, db, appId, selectedGroupId]);

    // Total de golpes del equipo
    const totalTeamHoles = useMemo(() => {
        return allTeamLogs.reduce((acc, log) => acc + (parseInt(log.holeCount) || 1), 0);
    }, [allTeamLogs]);

    // Cargar todos los logs de la campaña y filtrar por equipo/usuario
    useEffect(() => {
        let isMounted = true;
        if (!selectedGroupId || !campaignId) return;

        const fetchLogs = async () => {
            if (!isMounted) return;
            setLoadingLogs(true);
            setAllTeamLogs([]);
            setCurrentPage(1);

            try {
                const logsRef = collection(db, 'artifacts', appId, 'public', 'data', 'logs');
                let q;

                if (isUserCentric) {
                    q = query(
                        logsRef,
                        and(
                            where('campaignId', '==', campaignId),
                            or(
                                where('userId', '==', userId),
                                where('ownerId', '==', userId)
                            )
                        )
                    );
                } else {
                    q = query(
                        logsRef,
                        where('campaignId', '==', campaignId),
                        where('groupId', '==', selectedGroupId)
                    );
                }

                const snapshot = await getDocs(q);
                if (!isMounted) return;

                const teamLogs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                // Sort in-memory by timestamp desc
                const sortedLogs = teamLogs.sort((a, b) => {
                    const timeA = a.timestamp?.seconds || 0;
                    const timeB = b.timestamp?.seconds || 0;
                    return timeB - timeA;
                });

                // Apply limit in memory if needed (existing was 500)
                setAllTeamLogs(sortedLogs.slice(0, 500));
            } catch (error) {
                if (isMounted) console.error('Error cargando logs:', error);
            } finally {
                if (isMounted) setLoadingLogs(false);
            }
        };

        fetchLogs();

        return () => {
            isMounted = false;
        };
    }, [selectedGroupId, campaignId, db, appId, isUserCentric, userId]);

    // Resetear página cuando cambian filtros o resultados por página
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, sortField, sortDirection, logsPerPage]);

    // Cargar imágenes locales para logs pendientes
    const [localImages, setLocalImages] = useState({});

    useEffect(() => {
        const loadLocalImages = async () => {
            const pendingLogs = allTeamLogs.filter(l => l.photoUrl === 'PENDING');
            if (pendingLogs.length === 0) return;

            const newImages = {};
            let hasNew = false;
            for (const log of pendingLogs) {
                if (!localImages[log.id]) {
                    try {
                        const record = await getOfflinePhoto(log.id);
                        if (record && record.photoData) {
                            newImages[log.id] = record.photoData;
                            hasNew = true;
                        }
                    } catch (e) { console.error(e) }
                }
            }
            if (hasNew) {
                setLocalImages(prev => ({ ...prev, ...newImages }));
            }
        };
        loadLocalImages();
    }, [allTeamLogs]);


    // Logs filtrados y ordenados (sobre todos los logs del equipo)
    const filteredAndSortedLogs = useMemo(() => {
        return filterAndSortLogs(allTeamLogs, searchTerm, sortField, sortDirection);
    }, [allTeamLogs, searchTerm, sortField, sortDirection]);

    // Cálculos de paginación
    const totalPages = Math.ceil(filteredAndSortedLogs.length / logsPerPage);
    const startIndex = (currentPage - 1) * logsPerPage;
    const endIndex = startIndex + logsPerPage;
    const paginatedLogs = filteredAndSortedLogs.slice(startIndex, endIndex);

    // Función para cambiar ordenación
    const handleSort = (field) => {
        if (sortField === field) {
            setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    // Funciones de navegación de páginas
    const goToPage = (page) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);
        }
    };

    const startEditing = (log) => {
        if (isReadOnly) return;
        setEditingLog(log);
        setView('form');
    };

    const cancelEditing = () => {
        setEditingLog(null);
        setView('history');
    };


    const handleSow = async (data) => {
        if (isReadOnly) return;
        setIsSubmitting(true);
        try {
            const selectedGroup = groups.find(g => g.id === selectedGroupId);
            const seed = seeds.find(s => s.id === data.seedId);
            const seedName = isCensusMode
                ? (data.seedName || seed?.species || 'Desconocida')
                : (seed ? seed.species : (data.seedName || 'Desconocida'));

            const commonData = isCensusMode
                ? {
                    holeCount: 1,
                    quantity: '1',
                    microsite: data.alcorqueStatus === 'sin_alcorque' ? 'Sin alcorque' : 'Alcorque',
                    orientation: null,
                    withSubstrate: false,
                    withProtector: ['bueno', 'danado'].includes(data.protectorStatus),
                    zoneId: campaign?.zoneId || null,
                    materialType: 'sapling',
                    recordOrigin: editingLog?.recordOrigin || 'baseline_census',
                    saplingSize: data.saplingSize || null,
                    alcorqueStatus: data.alcorqueStatus || null,
                    protectorStatus: data.protectorStatus || null,
                    protectorType: ['bueno', 'danado', 'retirado'].includes(data.protectorStatus)
                        ? (data.protectorType || null)
                        : null,
                    markerCode: data.markerCode || null,
                    markerColor: data.markerColor || null,
                    markerType: data.markerType || null,
                    markerPlacement: data.markerPlacement || null,
                    nfcTagId: data.nfcTagId || null,
                    sowerExperience: data.sowerExperience || null,
                    notes: data.notes,
                    location: data.location,
                    seedId: data.seedId,
                    seedName
                }
                : {
                    holeCount: parseInt(data.holeCount) || 1,
                    microsite: data.microsite,
                    orientation: data.orientation,
                    withSubstrate: data.withSubstrate,
                    withProtector: data.withProtector,
                    quantity: String(data.quantity || '1'),
                    markerCode: data.markerCode || null,
                    markerColor: data.markerColor || null,
                    markerType: data.markerType || null,
                    markerPlacement: data.markerPlacement || null,
                    nfcTagId: data.nfcTagId || null,
                    sowerExperience: data.sowerExperience || null,
                    notes: data.notes,
                    location: data.location,
                    seedId: data.seedId,
                    seedName,
                    ...(campaign?.zoneId ? { zoneId: campaign.zoneId, materialType: 'seed' } : {})
                };

            let photoUrl = editingLog?.photoUrl || null;
            let syncStatus = editingLog?.syncStatus || 'synced';

            if (data.photoDeleted) {
                photoUrl = null;
                syncStatus = 'synced';
            }

            // Decide upload strategy
            const logId = editingLog ? editingLog.id : `${Date.now()}_${userId}_${Math.random().toString(36).substr(2, 9)}`;

            if (data.photo && storage && !data.photoDeleted) {
                // Check if it is a NEW photo (data URL) or existing URL
                if (data.photo.startsWith('data:')) {
                    if (isOnline) {
                        try {
                            const photoRef = ref(storage, `photos/logs/${logId}_${Date.now()}.jpg`);
                            await uploadString(photoRef, data.photo, 'data_url');
                            photoUrl = await getDownloadURL(photoRef);
                            syncStatus = 'synced';
                        } catch (e) {
                            console.warn("Upload failed, falling back to offline queue", e);
                            // Fallback to offline
                            await saveToQueue(logId, data.photo, `photos/logs/${logId}_${Date.now()}.jpg`, `artifacts/${appId}/public/data/logs/${logId}`);
                            photoUrl = 'PENDING';
                            syncStatus = 'pending_photo';
                        }
                    } else {
                        // Offline
                        await saveToQueue(logId, data.photo, `photos/logs/${logId}_${Date.now()}.jpg`, `artifacts/${appId}/public/data/logs/${logId}`);
                        photoUrl = 'PENDING';
                        syncStatus = 'pending_photo';
                    }
                }
            }

            const docData = {
                ...commonData,
                photoUrl,
                syncStatus,
                campaignId,
                groupId: selectedGroupId,
                groupName: isUserCentric ? (userProfile?.displayName || 'Sembrador') : (selectedGroup?.name || 'Desconocido'),
                userId,
                ownerId: userId,
                userName: userProfile?.displayName || 'Sembrador',
                timestamp: serverTimestamp(),
                ...(isCensusMode && !editingLog
                    ? {
                        lastCheckupStatus: 'alive',
                        lastSurvivingCount: 1,
                        lastGrowthStage: mapSaplingSizeToGrowthStage(data.saplingSize),
                        lastCheckupAt: serverTimestamp(),
                        lastCheckupBy: userProfile?.displayName || 'Sembrador',
                        checkupCount: 0
                    }
                    : {})
            };

            if (editingLog) {
                await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'logs', editingLog.id), {
                    ...commonData,
                    photoUrl,
                    syncStatus,
                    updatedAt: serverTimestamp()
                });
                // Optimistic update
                setAllTeamLogs(prev => prev.map(l => l.id === editingLog.id ? { ...l, ...commonData, photoUrl, syncStatus, updatedAt: { seconds: Date.now() / 1000 } } : l));
            } else {
                const docRef = await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'logs'), docData);
                // Warning: addDoc throws if offline? No, it works with persistence enabled.
                const newLog = { id: docRef.id, ...docData, timestamp: { seconds: Date.now() / 1000 } };
                setAllTeamLogs(prev => [newLog, ...prev]);
            }

            if (isCensusMode && !editingLog) {
                setRecentSpeciesState((prev) => [
                    { id: data.seedId, name: seedName },
                    ...prev.filter((item) => item.name.toLowerCase() !== seedName.toLowerCase())
                ].slice(0, 5));
                setFormInstanceKey((k) => k + 1);
                setStickySavedFeedback({
                    seedName,
                    holeCount: 1,
                    markerCode: commonData.markerCode
                });
            } else if (!editingLog && stickyEnabled) {
                setStickyDefaults({
                    seedId: data.seedId,
                    microsite: data.microsite,
                    orientation: data.orientation,
                    quantity: String(data.quantity || '1'),
                    withSubstrate: Boolean(data.withSubstrate),
                    withProtector: Boolean(data.withProtector),
                    markerColor: data.markerColor || '',
                    markerType: data.markerType || '',
                    markerPlacement: data.markerPlacement || '',
                    sowerExperience: data.sowerExperience || '',
                    autoGenerateMarker: Boolean(data.markerCode),
                    treatmentCode: data.markerTreatmentCode || 'P'
                });
                setFormInstanceKey((k) => k + 1);
                setStickySavedFeedback({
                    seedName,
                    holeCount: commonData.holeCount,
                    markerCode: commonData.markerCode
                });
            } else {
                setStickySavedFeedback(null);
                cancelEditing();
            }
            if (window.navigator && window.navigator.vibrate) window.navigator.vibrate(200);

        } catch (error) {
            console.error('Error guardando:', error);
            toast({ type: 'error', message: 'Error guardando: ' + error.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const selectedGroup = !isUserCentric ? groups.find(g => g.id === selectedGroupId) : null;

    // Filter seeds: 
    // 1. If userCentric, show seeds where userAssignments has current userId
    // 2. If groupCentric, show seeds where assignedSeeds has groupId
    const mySeeds = useMemo(() => {
        if (isUserCentric) {
            return seeds.filter(s => s.userAssignments?.some(a => a.userId === userId));
        }
        return selectedGroup ? seeds.filter(s => selectedGroup.assignedSeeds?.includes(s.id)) : [];
    }, [isUserCentric, seeds, userId, selectedGroup]);

    const totalHoles = totalTeamHoles; // Usar el cálculo desde allTeamLogs
    const hasSeeds = mySeeds.length > 0;
    const canUseForm = isCensusMode || hasSeeds;
    const hasLogs = allTeamLogs.length > 0;

    const mergedCampaignLogs = useMemo(() => {
        const byId = new Map();
        (campaignLogs || []).forEach((log) => {
            if (log?.id) byId.set(log.id, log);
        });
        (allTeamLogs || []).forEach((log) => {
            if (log?.id) byId.set(log.id, log);
        });
        return Array.from(byId.values());
    }, [campaignLogs, allTeamLogs]);

    const recentSpecies = useMemo(() => {
        const items = [...recentSpeciesState];
        const seen = new Set(items.map((item) => item.name.toLowerCase()));
        allTeamLogs.forEach((log) => {
            const name = String(log.seedName || '').trim();
            if (!name) return;
            const key = name.toLowerCase();
            if (seen.has(key)) return;
            seen.add(key);
            items.push({ id: log.seedId, name });
        });
        return items.slice(0, 5);
    }, [recentSpeciesState, allTeamLogs]);

    if (!selectedGroupId) {
        // Team Selection Screen (Simplified copy from original)
        return (
            <div className="min-h-screen bg-[#f1f5f0] p-6 flex flex-col justify-center overflow-hidden relative">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-400 via-emerald-500 to-emerald-700"></div>
                <div className="text-center mb-10 animate-slideUp">
                    <div className="inline-flex p-3 rounded-2xl bg-emerald-600 text-white shadow-xl mb-4 relative">
                        <Users size={32} />
                        <button onClick={onResetRole} className="absolute -top-2 -right-2 bg-white text-emerald-600 p-1.5 rounded-full shadow-lg border border-emerald-50 hover:bg-emerald-50 transition-colors">
                            <LogOut size={14} />
                        </button>
                    </div>
                    <h2 className="text-3xl font-extrabold text-emerald-950 mb-2">Identifícate</h2>
                    <p className="text-emerald-800/50 font-medium px-4">Selecciona tu equipo</p>
                </div>
                <div className="grid gap-4 max-w-md mx-auto w-full animate-slideUp [animation-delay:200ms]">
                    {groups.map((group) => (
                        <button
                            key={group.id}
                            onClick={() => setSelectedGroupId(group.id)}
                            className="btn-premium group relative bg-white border border-emerald-100 p-6 rounded-3xl flex items-center gap-4 hover:shadow-2xl hover:border-emerald-500 transition-all active:scale-[0.98]"
                        >
                            <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-inner relative">
                                <Users size={24} />
                                {(groupStats[group.id] || 0) > 0 && (
                                    <div className="absolute -top-2 -right-2 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md border-2 border-white">
                                        {groupStats[group.id]}
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 text-left">
                                <div className="text-xl font-extrabold text-emerald-950 group-hover:text-emerald-700 transition-colors">{group.name}</div>
                                <div className="flex items-center gap-3 mt-1">
                                    <div className="text-emerald-800/40 text-xs font-bold uppercase tracking-widest flex items-center gap-1.5">
                                        <Leaf size={12} className="text-emerald-400" />
                                        {group.assignedSeeds?.length || 0} Variedades
                                    </div>
                                    {(groupStats[group.id] || 0) > 0 && (
                                        <>
                                            <div className="w-1 h-1 bg-emerald-200 rounded-full"></div>
                                            <div className="text-emerald-600 text-xs font-bold uppercase tracking-widest">
                                                {groupStats[group.id] || 0} Golpes
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                            <ArrowRight className="text-emerald-100 group-hover:text-emerald-500 transition-colors" size={24} />
                        </button>
                    ))}
                    {groups.length === 0 && (
                        <div className="text-center glass-card p-10 rounded-3xl max-w-sm mx-auto animate-slideUp border-dashed border-2 border-emerald-100">
                            <AlertTriangle className="text-amber-500 mx-auto mb-4" size={32} />
                            <p className="text-emerald-950 font-bold mb-1">Sin equipos en esta jornada</p>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (showManual) {
        return <ManualView onBack={() => setShowManual(false)} />;
    }

    const exitGroup = () => {
        setSelectedGroupId(null);
        setIsUserCentric(false);
        setEditingLog(null);
        setStickySavedFeedback(null);
        setView('form');
    };

    const confirmAndDelete = async (logId) => {
        if (isReadOnly) return;
        const confirmed = await confirmDialog({
            title: 'Eliminar registro de siembra',
            message: '¿Estás seguro de que quieres eliminar este registro? Esta acción no se puede deshacer.',
            confirmLabel: 'Sí, eliminar',
            destructive: true
        });
        if (!confirmed) return;

        setIsSubmitting(true); // Reuse submitting state for loading indication
        try {
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'logs', logId));
            setAllTeamLogs(prev => prev.filter(l => l.id !== logId));
            if (editingLog && editingLog.id === logId) {
                cancelEditing();
            }
            toast({ type: 'success', message: 'Registro eliminado del cuaderno.' });
        } catch (error) {
            console.error("Error eliminando:", error);
            toast({ type: 'error', message: 'Error al eliminar el registro.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f1f5f0] pb-28 font-sans">
            <header className="glass-card sticky top-0 z-30 px-4 sm:px-6 py-3.5 flex justify-between items-center gap-3 border-b border-emerald-200/80">
                <div className="flex gap-2 sm:gap-3 items-center min-w-0">
                    <button
                        type="button"
                        onClick={exitGroup}
                        aria-label="Salir de la misión"
                        title="Salir de la misión"
                        className="w-10 h-10 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-900 hover:bg-emerald-50 transition-colors shrink-0"
                    >
                        <LogOut size={18} />
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowManual(true)}
                        aria-label="Abrir manual rápido de campo"
                        title="Manual rápido de campo"
                        className="w-10 h-10 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-900 hover:bg-emerald-50 transition-colors shrink-0"
                    >
                        <HelpCircle size={18} />
                    </button>
                    <div className="flex flex-col min-w-0">
                        <Breadcrumbs campaign={campaign} role={role} onNavigate={onNavigate} />
                        <div className="flex items-center gap-1.5 mb-0.5">
                            <span className={`w-2 h-2 rounded-full animate-pulse ${isReadOnly ? 'bg-red-600' : (!isOnline ? 'bg-slate-500' : 'bg-amber-600')}`}></span>
                            <span className={`text-xs font-bold uppercase tracking-wider ${isReadOnly ? 'text-red-800' : (!isOnline ? 'text-slate-700' : 'text-amber-900')}`}>
                                {isReadOnly ? 'Sólo lectura' : (!isOnline ? 'Sin Conexión' : 'Misión en curso')}
                            </span>
                            {!isReadOnly && (
                                !isOnline ? <WifiOff size={12} className="text-slate-600 ml-1" /> : <Wifi size={12} className="text-emerald-700 ml-1" />
                            )}
                        </div>
                        <h1 className="text-lg sm:text-xl font-extrabold text-emerald-950 leading-none truncate">
                            {isUserCentric ? 'Misión Personal' : (selectedGroup?.name || 'Cargando...')}
                        </h1>
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <ThemeToggleButton />
                    <div className="bg-emerald-950 text-white px-3.5 py-2 rounded-2xl shadow-lg border border-emerald-800 flex flex-col items-center min-w-[64px] relative">
                        {pendingCount > 0 && !isReadOnly && (
                            <div className="absolute -top-2 -left-2 bg-amber-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow-md border-2 border-white flex items-center gap-1">
                                <UploadCloud size={11} /> {pendingCount}
                            </div>
                        )}
                        <span className="text-[11px] font-bold uppercase tracking-tight text-emerald-300">
                            {isCensusMode ? 'Plantones' : 'Total'}
                        </span>
                        <span className="text-xl font-black leading-none">{isCensusMode ? allTeamLogs.length : totalHoles}</span>
                    </div>
                </div>
            </header>

            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-sm pb-safe">
                <div className="glass-card p-1.5 rounded-[2.5rem] flex items-center shadow-2xl border border-emerald-200">
                    {!isReadOnly && (
                        <button
                            type="button"
                            onClick={() => setView('form')}
                            className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-[2rem] transition-all duration-300 
                                ${view === 'form' ? 'bg-emerald-700 text-white shadow-lg' : 'text-emerald-900'}
                                ${!canUseForm ? 'opacity-60' : ''}`}
                        >
                            <PlusCircle size={20} /><span className="text-xs font-bold uppercase">{isCensusMode ? 'Censo' : 'Siembra'}</span>
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setView('history')}
                        className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-[2rem] transition-all duration-300 
                            ${view === 'history' ? 'bg-emerald-700 text-white shadow-lg' : 'text-emerald-900'}
                            ${!hasLogs ? 'opacity-60' : ''}`}
                    >
                        <History size={20} /><span className="text-xs font-bold uppercase">Cuaderno</span>
                    </button>
                </div>
            </div>

            <main>
            {view === 'form' && !isReadOnly && (
                <div className="px-3 md:px-5 pb-12 animate-slideUp max-w-lg mx-auto pt-4">
                    {!canUseForm ? (
                        <div className="glass-card p-8 rounded-3xl text-center flex flex-col items-center gap-4 border border-emerald-200 mt-10">
                            <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center text-amber-800 mb-1">
                                <AlertTriangle size={32} />
                            </div>
                            <h2 className="text-xl font-bold text-emerald-950">Aún no tienes semillas asignadas</h2>
                            <p className="text-emerald-900 leading-relaxed text-sm">
                                Antes de registrar hoyos necesitas tener semillas asignadas a tu usuario en algún lote de esta jornada.
                            </p>
                            {canManage && typeof onManageLots === 'function' && (
                                <button
                                    type="button"
                                    onClick={onManageLots}
                                    className="px-5 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black uppercase tracking-wider shadow-lg transition-colors"
                                >
                                    Ir a Lotes y asignarme semillas
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            {editingLog && (
                                <div className="bg-amber-100 p-4 rounded-2xl flex items-center justify-between border border-amber-200 mb-6 animate-pulse">
                                    <span className="text-amber-900 font-bold flex items-center gap-2 text-sm">
                                        <Pencil size={18} /> Editando registro
                                    </span>
                                    <button onClick={cancelEditing} className="bg-white px-3 py-1.5 rounded-lg text-xs font-bold text-amber-900 shadow-sm">
                                        Cancelar
                                    </button>
                                </div>
                            )}

                            {stickySavedFeedback && !editingLog && (
                                <div className="bg-emerald-100/90 border border-emerald-300 rounded-2xl p-3.5 mb-4 flex items-center justify-between gap-3 text-emerald-950">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                            <Check size={15} />
                                        </div>
                                        <div className="text-xs min-w-0">
                                            <span className="font-black block truncate">
                                                Guardado: {stickySavedFeedback.seedName} ({stickySavedFeedback.holeCount} golpe{stickySavedFeedback.holeCount > 1 ? 's' : ''})
                                            </span>
                                            {stickySavedFeedback.markerCode && (
                                                <span className="font-mono text-[11px] font-bold text-emerald-800">
                                                    Código {stickySavedFeedback.markerCode}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => setView('history')}
                                            className="px-2.5 py-1 rounded-lg bg-white text-emerald-800 text-[11px] font-black uppercase shadow-sm"
                                        >
                                            Ver cuaderno
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Cerrar aviso"
                                            onClick={() => setStickySavedFeedback(null)}
                                            className="text-emerald-700 hover:text-emerald-950 p-1"
                                        >
                                            <X size={15} />
                                        </button>
                                    </div>
                                </div>
                            )}

                            <SowingForm
                                key={editingLog ? `edit-${editingLog.id}` : `new-${formInstanceKey}`}
                                initialData={editingLog || undefined}
                                seeds={mySeeds}
                                existingLogs={allTeamLogs}
                                campaignType={campaign?.campaignType || 'sowing'}
                                campaignLogs={mergedCampaignLogs}
                                recentSpecies={recentSpecies}
                                currentUserId={userId}
                                editingLogId={editingLog?.id}
                                stickyEnabled={stickyEnabled}
                                onToggleSticky={() => setStickyEnabled((prev) => !prev)}
                                stickyDefaults={editingLog ? null : stickyDefaults}
                                onSave={handleSow}
                                onCancel={cancelEditing}
                                onDelete={editingLog ? () => confirmAndDelete(editingLog.id) : undefined}
                                isSaving={isSubmitting}
                            />
                        </>
                    )}
                </div>
            )}

            {view === 'history' && (
                <div className="px-5 space-y-4 animate-slideUp pb-12 pt-4 max-w-2xl mx-auto">
                    {!hasLogs ? (
                        <div className="glass-card p-8 rounded-3xl text-center flex flex-col items-center gap-4 border border-emerald-100/50 mt-10">
                            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-500 mb-2">
                                <History size={32} />
                            </div>
                            <h3 className="text-xl font-bold text-emerald-900">Cuaderno Vacío</h3>
                            <p className="text-emerald-600/80 leading-relaxed text-sm">
                                Primero se deben registrar siembras para poder acceder al cuaderno de esta campaña.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="flex justify-between items-center">
                                <h3 className="text-lg font-bold text-emerald-950">Cuaderno de Campo</h3>
                                <span className="text-xs font-bold text-white bg-emerald-600 px-3 py-1.5 rounded-full shadow-sm">
                                    {totalTeamHoles} golpes totales
                                </span>
                            </div>

                            <div className="flex gap-2 items-center">
                                <div className="relative flex-1">
                                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-400" />
                                    <input
                                        type="text"
                                        placeholder="Buscar especie, código físico, micrositio..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-emerald-100 rounded-xl text-sm outline-none focus:border-emerald-500 transition-colors shadow-sm"
                                    />
                                    {searchTerm && (
                                        <button type="button" aria-label="Limpiar búsqueda" onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-700 hover:text-emerald-950">
                                            <X size={16} />
                                        </button>
                                    )}
                                </div>
                                <select
                                    aria-label="Registros por página"
                                    value={logsPerPage}
                                    onChange={(e) => setLogsPerPage(parseInt(e.target.value))}
                                    className="px-3 py-2.5 bg-white border border-emerald-200 rounded-xl text-sm text-emerald-950 outline-none focus:border-emerald-500 shadow-sm"
                                >
                                    {PAGE_SIZE_OPTIONS.map(size => (
                                        <option key={size} value={size}>{size} / pág</option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleSort('seedName')}
                                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${sortField === 'seedName' ? 'bg-emerald-600 text-white shadow-md' : 'bg-emerald-100 text-emerald-700'}`}
                                >
                                    Semilla
                                    {sortField === 'seedName' && (sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                                </button>
                                <button
                                    onClick={() => handleSort('microsite')}
                                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${sortField === 'microsite' ? 'bg-emerald-600 text-white shadow-md' : 'bg-emerald-100 text-emerald-700'}`}
                                >
                                    Micrositio
                                    {sortField === 'microsite' && (sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                                </button>
                            </div>

                            {loadingLogs ? (
                                <div className="flex flex-col items-center justify-center py-12 gap-3">
                                    <div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
                                    <p className="text-sm text-emerald-800/60 font-medium">Cargando registros...</p>
                                </div>
                            ) : filteredAndSortedLogs.length === 0 ? (
                                <div className="text-center py-12 text-emerald-800/40">
                                    <Search size={32} className="mx-auto mb-2 opacity-50" />
                                    <p className="text-sm font-medium">No se encontraron resultados</p>
                                    <button onClick={() => setSearchTerm('')} className="mt-2 text-xs text-emerald-600 font-bold underline">
                                        Limpiar búsqueda
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="text-xs font-medium text-emerald-900 text-center">
                                        Mostrando {startIndex + 1}-{Math.min(endIndex, filteredAndSortedLogs.length)} de {filteredAndSortedLogs.length} registros
                                    </div>

                                    <div className="space-y-3 mt-4">
                                        {paginatedLogs.map(log => (
                                            <div
                                                key={log.id}
                                                className={`glass-card rounded-2xl border transition-all cursor-pointer overflow-hidden ${expandedLogId === log.id ? 'bg-emerald-50/80 border-emerald-300 shadow-md' : 'border-emerald-200 hover:bg-white/80'}`}
                                                onClick={() => setExpandedLogId(expandedLogId === log.id ? null : log.id)}
                                            >
                                                <div className="p-4 flex justify-between items-center gap-3">
                                                    <div className="flex-1 min-w-0">
                                                        <div className="font-bold text-emerald-950 text-sm flex items-center gap-2 flex-wrap">
                                                            <span>{log.seedName}</span>
                                                            {log.markerCode && (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-mono text-xs font-black">
                                                                    {log.markerColor && (
                                                                        <span className={`w-2 h-2 rounded-full ${MARKER_COLORS.find((c) => c.id === log.markerColor)?.dotClass || 'bg-emerald-500'}`}></span>
                                                                    )}
                                                                    {log.markerCode}
                                                                </span>
                                                            )}
                                                            {log.notes && <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>}
                                                        </div>
                                                        <div className="text-xs font-medium text-emerald-900 flex items-center gap-2 mt-0.5 flex-wrap">
                                                            <span>
                                                                {log.recordOrigin === 'baseline_census'
                                                                    ? (log.saplingSize ? getOptionLabel(SAPLING_SIZE_OPTIONS, log.saplingSize) : 'Plantón vivo')
                                                                    : log.microsite}
                                                            </span>
                                                            {log.alcorqueStatus && (
                                                                <>
                                                                    <span aria-hidden="true">•</span>
                                                                    <span>Alcorque: {getOptionLabel(ALCORQUE_STATUS_OPTIONS, log.alcorqueStatus)}</span>
                                                                </>
                                                            )}
                                                            {log.protectorStatus && (
                                                                <>
                                                                    <span aria-hidden="true">•</span>
                                                                    <span>
                                                                        {getOptionLabel(PROTECTOR_STATUS_OPTIONS, log.protectorStatus)}
                                                                        {log.protectorType ? ` (${getOptionLabel(PROTECTOR_TYPE_OPTIONS, log.protectorType)})` : ''}
                                                                    </span>
                                                                </>
                                                            )}
                                                            <span aria-hidden="true">•</span>
                                                            <span>{log.timestamp?.seconds ? new Date(log.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2.5 shrink-0">
                                                        <div className="text-right mr-0.5">
                                                            <div className="font-black text-emerald-800 text-lg leading-tight">{log.holeCount || 1}</div>
                                                            <div className="text-[11px] font-bold text-emerald-900 uppercase">{(log.holeCount || 1) === 1 ? 'Golpe' : 'Golpes'}</div>
                                                        </div>

                                                        {!isReadOnly && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    aria-label={`Editar registro ${log.seedName}`}
                                                                    onClick={(e) => {
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                        setEditingLog(log);
                                                                        setView('form');
                                                                    }}
                                                                    className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-800 hover:bg-emerald-100 active:scale-95 transition-all border border-emerald-200"
                                                                >
                                                                    <Pencil size={17} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    aria-label={`Eliminar registro ${log.seedName}`}
                                                                    onClick={(e) => {
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                        confirmAndDelete(log.id);
                                                                    }}
                                                                    className="w-11 h-11 bg-red-50 rounded-xl flex items-center justify-center text-red-700 hover:bg-red-100 active:scale-95 transition-all border border-red-200 shadow-sm"
                                                                >
                                                                    <Trash2 size={17} />
                                                                </button>
                                                            </>
                                                        )}
                                                        <div className="text-emerald-700 ml-0.5">
                                                            {expandedLogId === log.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                                        </div>
                                                    </div>
                                                </div>

                                                {expandedLogId === log.id && (
                                                    <div className="px-4 pb-4 pt-0 border-t border-emerald-100/20 bg-emerald-50/20 animate-fadeIn">
                                                        <div className="flex flex-col gap-4 mt-4">
                                                            {(() => {
                                                                const displayUrl = log.photoUrl || log.photo;
                                                                return displayUrl ? (
                                                                    <div className="w-full bg-black/5 rounded-xl overflow-hidden shadow-sm relative" onClick={(e) => { e.stopPropagation(); setViewImage(displayUrl); }}>
                                                                        <img src={displayUrl} alt="Evidencia" className="w-full h-auto max-h-[400px] object-contain mx-auto" />
                                                                    </div>
                                                                ) : (
                                                                    <div className="w-full h-24 rounded-xl bg-emerald-100/50 flex flex-col items-center justify-center text-emerald-800/30 border-2 border-dashed border-emerald-200">
                                                                        <Camera size={24} />
                                                                        <span className="text-[10px] font-bold uppercase mt-1">Sin foto</span>
                                                                    </div>
                                                                );
                                                            })()}

                                                            <div className="grid grid-cols-2 gap-3 text-xs text-emerald-900 border-t border-emerald-100/20 pt-4">
                                                                <div className="col-span-2">
                                                                    <span className="text-[9px] font-bold text-emerald-800/40 uppercase tracking-wider block mb-1">Nota</span>
                                                                    <div className="bg-white/60 p-2 rounded-lg italic border border-emerald-50 text-emerald-950">"{log.notes || 'Sin notas'}"</div>
                                                                </div>
                                                                <div>
                                                                    <span className="text-[9px] font-bold text-emerald-800/40 uppercase tracking-wider block">Orientación</span>
                                                                    <span className="font-bold">{log.orientation || '-'}</span>
                                                                </div>
                                                                <div>
                                                                    <span className="text-[9px] font-bold text-emerald-800/40 uppercase tracking-wider block">Semillas/Hoyo</span>
                                                                    <span className="font-bold">{log.quantity || '1'}</span>
                                                                </div>
                                                                <div>
                                                                    <span className="text-[9px] font-bold text-emerald-800/40 uppercase tracking-wider block">Sustrato</span>
                                                                    <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold text-[10px] uppercase ${log.withSubstrate ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-400'}`}>{log.withSubstrate ? "SÍ" : "NO"}</div>
                                                                </div>
                                                                <div>
                                                                    <span className="text-[9px] font-bold text-emerald-800/40 uppercase tracking-wider block">Protector</span>
                                                                    <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold text-[10px] uppercase ${log.withProtector ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-400'}`}>{log.withProtector ? "SÍ" : "NO"}</div>
                                                                </div>
                                                                {log.markerCode && (
                                                                    <div>
                                                                        <span className="text-[9px] font-bold text-emerald-800/40 uppercase tracking-wider block">Código Físico</span>
                                                                        <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-900">
                                                                            <Tag size={11} className="text-emerald-500" />
                                                                            {log.markerCode}
                                                                            {log.markerColor ? ` (${log.markerColor})` : ''}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                                {log.sowerExperience && (
                                                                    <div>
                                                                        <span className="text-[9px] font-bold text-emerald-800/40 uppercase tracking-wider block">Perfil</span>
                                                                        <span className="font-bold">
                                                                            {SOWER_EXPERIENCE_OPTIONS.find((o) => o.id === log.sowerExperience)?.label || log.sowerExperience}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                                <div className="col-span-2">
                                                                    <span className="text-[9px] font-bold text-emerald-800/40 uppercase tracking-wider block">GPS</span>
                                                                    {log.location?.lat ? (
                                                                        <div className="flex items-center gap-2">
                                                                            <MapPin size={14} className="text-emerald-400" />
                                                                            <span className="font-mono">{log.location.lat.toFixed(6)}, {log.location.lng.toFixed(6)}</span>
                                                                            <span className="text-[9px] bg-white px-1 rounded border border-emerald-100">±{log.location.acc?.toFixed(0)}m</span>
                                                                        </div>
                                                                    ) : <span className="text-gray-400 italic">Sin ubicación</span>}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    {/* Controles de paginación */}
                                    {totalPages > 1 && (
                                        <div className="flex items-center justify-center gap-2 pt-6">
                                            <button
                                                onClick={() => goToPage(currentPage - 1)}
                                                disabled={currentPage === 1}
                                                className="w-9 h-9 flex items-center justify-center bg-emerald-100 text-emerald-700 rounded-xl font-bold text-sm disabled:opacity-30 disabled:cursor-not-allowed hover:bg-emerald-200 transition-colors shadow-sm"
                                            >
                                                ←
                                            </button>

                                            <div className="flex gap-1">
                                                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                                                    let pageNum;
                                                    if (totalPages <= 5) pageNum = i + 1;
                                                    else if (currentPage <= 3) pageNum = i + 1;
                                                    else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                                    else pageNum = currentPage - 2 + i;

                                                    return (
                                                        <button
                                                            key={pageNum}
                                                            onClick={() => goToPage(pageNum)}
                                                            className={`w-9 h-9 flex items-center justify-center rounded-xl font-bold text-sm transition-colors ${currentPage === pageNum ? 'bg-emerald-600 text-white shadow-md' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'}`}
                                                        >
                                                            {pageNum}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <button
                                                onClick={() => goToPage(currentPage + 1)}
                                                disabled={currentPage === totalPages}
                                                className="w-9 h-9 flex items-center justify-center bg-emerald-100 text-emerald-700 rounded-xl font-bold text-sm disabled:opacity-30 disabled:cursor-not-allowed hover:bg-emerald-200 transition-colors shadow-sm"
                                            >
                                                →
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </>
                    )}
                </div>
            )}
            </main>

            {showManual && <ManualView onClose={() => setShowManual(false)} />}

            {viewImage && (
                <div className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4 animate-fadeIn" onClick={() => setViewImage(null)}>
                    <button onClick={() => setViewImage(null)} className="absolute top-6 right-6 text-white bg-white/10 p-2 rounded-full backdrop-blur-md hover:bg-white/20 transition-all">
                        <X size={24} />
                    </button>
                    <img src={viewImage} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl shadow-emerald-950/20" alt="Vista ampliada" />
                </div>
            )}
        </div>
    );
};

export default SowerView;
