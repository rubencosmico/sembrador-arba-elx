import React, { useState, useEffect } from 'react';
import {
    collection, query, orderBy, onSnapshot, addDoc,
    serverTimestamp, updateDoc, doc, where, getDocs,
    deleteDoc, writeBatch, or, arrayUnion, arrayRemove
} from 'firebase/firestore';
import {
    PlusCircle, Power, Edit2, Check, X, ArrowLeft,
    Calendar, Globe, Lock, Link as LinkIcon, Users,
    Package, ArrowRight, UserPlus, Camera, Trash2,
    Download, Search, Table as TableIcon, Map as MapIcon,
    ChevronLeft, ChevronRight, ChevronDown, ArrowUpDown, UploadCloud, Settings,
    Crown, ShieldCheck, MapPin, AlertTriangle, ThermometerSnowflake, Scale,
    FlaskConical, FileText
} from 'lucide-react';
import { compressImage } from '../utils/imageUtils';
import { filterAndSortLogs } from '../utils/logUtils';
import {
    generateLogCSV,
    generateLogGeoJSON,
    generateSemillistasTemplateCSV,
    generateFundingDossierMarkdown
} from '../utils/csvUtils';
import { BIOME_OPTIONS } from '../utils/monitoringUtils';
import { SOIL_TEXTURES } from '../utils/hydricBalanceUtils';
import {
    EXPERIMENT_TYPES,
    LAND_TENURE_OPTIONS,
    computeExperimentProgress,
    computeFundingEvidenceMetrics
} from '../utils/experimentAndFundingUtils';
import {
    LOT_TYPES,
    CONTAINER_TYPES,
    FRIDGE_TEMPERING_CHECKLIST,
    estimateSeedsFromWeights,
    evaluateSeedLotAlerts
} from '../utils/seedLotUtils';
import { mergeProtocolsWithCommunity } from '../utils/seedProtocolsCatalog';
import { CAMPAIGN_TYPES, getCampaignTypeInfo, slugifyZoneId } from '../utils/censusUtils';
import MapView from './MapView';
import Breadcrumbs from './Breadcrumbs';
import { ThemeToggleButton } from '../context/ThemeContext';
import { useToast } from './ui/ToastProvider';

const CampaignManager = ({
    db, appId, user, isSuperAdmin, onBack,
    initialCampaignId, onNavigate, campaign, role
}) => {
    const { toast, confirmDialog } = useToast();
    const [allCampaigns, setAllCampaigns] = useState([]);
    const [loadingCampaigns, setLoadingCampaigns] = useState(true);
    const [editingCampaign, setEditingCampaign] = useState(null); // Simple name edit
    const [selectedCampaignId, setSelectedCampaignId] = useState(initialCampaignId || null); // Deep management
    const [newCampaignName, setNewCampaignName] = useState('');
    const [newCampaignType, setNewCampaignType] = useState('sowing');
    const [newCampaignZoneName, setNewCampaignZoneName] = useState('');
    const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);

    useEffect(() => {
        if (initialCampaignId) {
            setSelectedCampaignId(initialCampaignId);
        }
    }, [initialCampaignId]);

    // Deep Management State
    const [campSeeds, setCampSeeds] = useState([]);
    const [campCheckups, setCampCheckups] = useState([]);
    const [participants, setParticipants] = useState([]);
    const [communityProtocols, setCommunityProtocols] = useState([]);
    const [newSeed, setNewSeed] = useState({
        species: '',
        provider: '',
        treatment: '',
        totalQuantity: '',
        protocolId: '',
        originLocation: '',
        harvestYear: '',
        lotType: '',
        harvestDate: '',
        motherTreeCount: '',
        weightTotalG: '',
        weight50SeedsG: '',
        storageMoisturePctFW: '',
        containerType: '',
        primingDate: '',
        pregerminationTempC: '',
        photo: null
    });
    const [activeTab, setActiveTab] = useState('config'); // 'config' | 'seeds' | 'data'

    // Results State (Internalized from CoordinatorView)
    const [logs, setLogs] = useState([]);
    const [loadingLogs, setLoadingLogs] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState('timestamp');
    const [sortDirection, setSortDirection] = useState('desc');
    const [currentPage, setCurrentPage] = useState(1);
    const [logsPerPage, setLogsPerPage] = useState(10);
    const [viewMode, setViewMode] = useState('table'); // 'table' or 'map'
    const [expandedLogId, setExpandedLogId] = useState(null);
    const [viewImage, setViewImage] = useState(null);
    const [verifyingDelete, setVerifyingDelete] = useState(false);
    const [verifyingCampaignDelete, setVerifyingCampaignDelete] = useState(false);
    const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);
    const [saveStatus, setSaveStatus] = useState('idle');
    const [assignError, setAssignError] = useState('');
    const [showNewLotForm, setShowNewLotForm] = useState(false);
    const [showAdvancedLotFields, setShowAdvancedLotFields] = useState(false);

    useEffect(() => {
        if (!viewImage && !verifyingCampaignDelete) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setViewImage(null);
                setVerifyingCampaignDelete(false);
                setDeleteConfirmationText('');
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [viewImage, verifyingCampaignDelete]);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        seedId: '',
        groupName: '',
        microsite: '',
        orientation: '',
        withSubstrate: null, // null | true | false
        withProtector: null
    });

    const toggleBooleanFilter = (key) => {
        setFilters(prev => ({
            ...prev,
            [key]: prev[key] === null ? true : prev[key] === true ? false : null
        }));
    };

    useEffect(() => {
        let isMounted = true;
        let q;
        const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'campaigns');

        if (isSuperAdmin) {
            // Remove orderBy to avoid composite index requirement
            q = query(colRef);
        } else if (user?.uid) {
            // Show owned campaigns AND campaigns where user is a coordinator
            q = query(colRef, or(
                where('ownerId', '==', user.uid),
                where('coordinators', 'array-contains', user.uid)
            ));
        } else {
            setAllCampaigns([]);
            setLoadingCampaigns(false);
            return;
        }

        const unsubscribe = onSnapshot(q, (snap) => {
            if (!isMounted) return;
            const campaigns = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            // Sort in-memory by createdAt desc
            const sorted = campaigns.sort((a, b) => {
                const dateA = a.createdAt?.seconds || 0;
                const dateB = b.createdAt?.seconds || 0;
                return dateB - dateA;
            });
            setAllCampaigns(sorted);
            setLoadingCampaigns(false);
        }, (err) => {
            if (!isMounted) return;
            console.error("Error fetching campaigns:", err);
            setLoadingCampaigns(false);
        });
        return () => {
            isMounted = false;
            unsubscribe();
        };
    }, [db, appId, user?.uid, isSuperAdmin]);

    // Load sub-data when a campaign is selected for deep management
    useEffect(() => {
        let isMounted = true;
        if (!selectedCampaignId) {
            setCampSeeds([]);
            setCampCheckups([]);
            setParticipants([]);
            return;
        }

        const dataPath = ['artifacts', appId, 'public', 'data'];

        // Seeds
        const qSeeds = query(collection(db, ...dataPath, 'seeds'), where('campaignId', '==', selectedCampaignId));
        const unsubSeeds = onSnapshot(qSeeds, (snap) => {
            if (!isMounted) return;
            setCampSeeds(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        // Logs
        const qLogs = query(collection(db, ...dataPath, 'logs'), where('campaignId', '==', selectedCampaignId));
        const unsubLogs = onSnapshot(qLogs, (snap) => {
            if (!isMounted) return;
            setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        // Checkups
        const qCheckups = query(collection(db, ...dataPath, 'checkups'), where('campaignId', '==', selectedCampaignId));
        const unsubCheckups = onSnapshot(qCheckups, (snap) => {
            if (!isMounted) return;
            setCampCheckups(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        // Seed Protocols (Open Seed Lab)
        const unsubProtocols = onSnapshot(
            collection(db, ...dataPath, 'seedProtocols'),
            (snap) => {
                if (!isMounted) return;
                setCommunityProtocols(snap.docs.map(d => ({ id: d.id, ...d.data() })));
            },
            (err) => console.error('Error fetching seedProtocols:', err)
        );

        // Participants (fetch user profiles)
        const camp = allCampaigns.find(c => c.id === selectedCampaignId);
        if (camp?.participants?.length > 0) {
            const fetchParticipants = async () => {
                const uPros = [];
                for (const uid of camp.participants) {
                    const uDoc = await getDocs(query(collection(db, 'users'), where('__name__', '==', uid)));
                    if (!uDoc.empty && isMounted) uPros.push({ uid, ...uDoc.docs[0].data() });
                }
                if (isMounted) setParticipants(uPros);
            };
            fetchParticipants();
        }

        return () => {
            isMounted = false;
            unsubSeeds();
            unsubLogs();
            unsubCheckups();
            unsubProtocols();
        };
    }, [selectedCampaignId, db, appId, allCampaigns]);

    const handlePhotoChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressed = await compressImage(file);
                setNewSeed({ ...newSeed, photo: compressed });
            } catch (err) {
                console.error("Error compressing image", err);
            }
        }
    };

    const handleCreateCampaign = async (e) => {
        e.preventDefault();
        if (!newCampaignName.trim()) return;
        const trimmedZone = newCampaignZoneName.trim();
        const payload = {
            name: newCampaignName.trim(),
            campaignType: newCampaignType,
            zoneName: trimmedZone || null,
            zoneId: slugifyZoneId(trimmedZone),
            organizationName: 'ARBA Elx',
            locationName: 'Elche, España',
            biome: 'Matorral semiárido mediterráneo',
            createdAt: serverTimestamp(),
            status: 'active',
            visibility: 'public',
            ownerId: user.uid,
            participants: [user.uid]
        };
        if (newCampaignType === 'census') {
            payload.collectedProtectorsCount = 0;
        }
        try {
            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'campaigns'), payload);
            setNewCampaignName('');
            setNewCampaignType('sowing');
            setNewCampaignZoneName('');
            setIsCreatingCampaign(false);
        } catch (e) {
            console.error(e);
            toast({ type: 'error', message: 'Error creando jornada' });
        }
    };

    const handleUpdateCampaign = async (id, data) => {
        setSaveStatus('saving');
        try {
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'campaigns', id), data);
            setEditingCampaign(null);
            setSaveStatus('saved');
        } catch (e) {
            console.error(e);
            setSaveStatus('error');
            toast({ type: 'error', message: 'Error actualizando jornada' });
        }
    };

    const estimatedSeedCount = estimateSeedsFromWeights(newSeed.weightTotalG, newSeed.weight50SeedsG);

    const handleAddSeed = async (e) => {
        e.preventDefault();
        if (!newSeed.species || !newSeed.totalQuantity) return;
        try {
            const parseOptInt = (v) => (v === '' || v == null ? null : parseInt(v, 10));
            const parseOptFloat = (v) => (v === '' || v == null ? null : Number(v));

            await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'seeds'), {
                species: newSeed.species,
                provider: newSeed.provider,
                treatment: newSeed.treatment,
                photo: newSeed.photo,
                protocolId: newSeed.protocolId || null,
                originLocation: newSeed.originLocation?.trim() || null,
                harvestYear: newSeed.harvestYear ? String(newSeed.harvestYear).trim() : null,
                lotType: newSeed.lotType || null,
                harvestDate: newSeed.harvestDate?.trim() || null,
                motherTreeCount: parseOptInt(newSeed.motherTreeCount),
                weightTotalG: parseOptFloat(newSeed.weightTotalG),
                weight50SeedsG: parseOptFloat(newSeed.weight50SeedsG),
                storageMoisturePctFW: parseOptFloat(newSeed.storageMoisturePctFW),
                containerType: newSeed.containerType || null,
                primingDate: newSeed.primingDate?.trim() || null,
                pregerminationTempC: parseOptFloat(newSeed.pregerminationTempC),
                campaignId: selectedCampaignId,
                totalQuantity: parseInt(newSeed.totalQuantity, 10),
                assignedSeeds: [], // Legacy compat
                userAssignments: [], // New user-centric assignments
                createdAt: serverTimestamp()
            });
            setNewSeed({
                species: '',
                provider: '',
                treatment: '',
                totalQuantity: '',
                protocolId: '',
                originLocation: '',
                harvestYear: '',
                lotType: '',
                harvestDate: '',
                motherTreeCount: '',
                weightTotalG: '',
                weight50SeedsG: '',
                storageMoisturePctFW: '',
                containerType: '',
                primingDate: '',
                pregerminationTempC: '',
                photo: null
            });
        } catch (e) {
            console.error(e);
            toast({ type: 'error', message: 'Error añadiendo lote' });
        }
    };

    const handleDeleteSeed = async (seedId) => {
        const confirmed = await confirmDialog({
            title: 'Eliminar lote de semillas',
            message: '¿Seguro que quieres borrar este lote de semillas?',
            confirmLabel: 'Sí, borrar lote',
            destructive: true
        });
        if (!confirmed) return;
        try {
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'seeds', seedId), {
                deleted: true
            });
            toast({ type: 'success', message: 'Lote eliminado.' });
            // Or actual delete if preferred, but soft delete is safer
        } catch (e) { console.error(e); }
    };

    const handleAssignSeed = async (seedId, userId, qty) => {
        const seed = campSeeds.find(s => s.id === seedId);
        const currentAssignments = seed.userAssignments || [];
        const newQty = parseInt(qty) || 0;

        // Calculate current total excluding this user
        const otherAssignmentsTotal = currentAssignments
            .filter(a => a.userId !== userId)
            .reduce((acc, a) => acc + (a.quantity || 0), 0);

        const seedTotalQuantity = seed.totalQuantity ?? seed.quantity ?? 0;
        const totalWithNewAssignment = otherAssignmentsTotal + newQty;

        if (totalWithNewAssignment > seedTotalQuantity) {
            const available = seedTotalQuantity - otherAssignmentsTotal;
            const message = `No puedes asignar ${newQty} semillas. Solo quedan ${available} disponibles en este lote.`;
            setAssignError(message);
            toast({ type: 'warning', message });
            return;
        }
        setAssignError('');

        // Update or add assignment
        const newAssignments = [...currentAssignments.filter(a => a.userId !== userId)];
        if (newQty > 0) {
            newAssignments.push({ userId, quantity: newQty });
        }

        try {
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'seeds', seedId), {
                userAssignments: newAssignments
            });
        } catch (e) {
            console.error(e);
        }
    };

    const toggleCoordinator = async (campId, userId) => {
        const camp = allCampaigns.find(c => c.id === campId);
        if (!camp || (user?.uid !== camp.ownerId && !isSuperAdmin)) return;

        const isCoord = camp.coordinators?.includes(userId);
        try {
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'campaigns', campId), {
                coordinators: isCoord ? arrayRemove(userId) : arrayUnion(userId)
            });
        } catch (e) {
            console.error("Error toggling coordinator:", e);
        }
    };

    const handleDeleteCampaign = async (campId) => {
        const camp = allCampaigns.find(c => c.id === campId);
        if (!camp || (user?.uid !== camp.ownerId && !isSuperAdmin)) {
            toast({ type: 'error', message: 'Solo el propietario o un administrador puede borrar la jornada.' });
            return;
        }

        if (deleteConfirmationText.trim().toLowerCase() !== 'borrar') {
            toast({ type: 'warning', message: "Para confirmar, debes escribir 'borrar'." });
            return;
        }

        setIsDeleting(true);
        try {
            const logsRef = collection(db, 'artifacts', appId, 'public', 'data', 'logs');
            const seedsRef = collection(db, 'artifacts', appId, 'public', 'data', 'seeds');

            // 1. Delete all logs
            const logsQuery = await getDocs(query(logsRef, where('campaignId', '==', campId)));
            if (!logsQuery.empty) {
                const logsBatch = writeBatch(db);
                logsQuery.docs.forEach(d => logsBatch.delete(d.ref));
                await logsBatch.commit();
            }

            // 2. Delete all seeds
            const seedsQuery = await getDocs(query(seedsRef, where('campaignId', '==', campId)));
            if (!seedsQuery.empty) {
                const seedsBatch = writeBatch(db);
                seedsQuery.docs.forEach(d => seedsBatch.delete(d.ref));
                await seedsBatch.commit();
            }

            // 3. Delete the campaign itself
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'campaigns', campId));

            setVerifyingCampaignDelete(false);
            setDeleteConfirmationText('');
            setSelectedCampaignId(null);
        } catch (e) {
            console.error(e);
            toast({ type: 'error', message: 'Error eliminando la jornada' });
        } finally {
            setIsDeleting(false);
        }
    };

    const filterOptions = React.useMemo(() => {
        const options = {
            seeds: [],
            users: new Set(),
            microsites: new Set(),
            orientations: new Set()
        };

        logs.forEach(log => {
            if (log.groupName) options.users.add(log.groupName);
            if (log.microsite) options.microsites.add(log.microsite);
            if (log.orientation) options.orientations.add(log.orientation);
        });

        const seedMap = campSeeds.reduce((acc, s) => {
            let label = s.species;
            if (s.provider) label += ` - ${s.provider}`;
            if (s.treatment) label += ` (${s.treatment})`;
            acc[s.id] = label;
            return acc;
        }, {});

        options.seeds = Array.from(new Set(logs.map(l => l.seedId)))
            .filter(Boolean)
            .map(id => ({ id, name: seedMap[id] || 'Especie desconocida' }));

        return {
            seeds: options.seeds,
            users: Array.from(options.users).sort(),
            microsites: Array.from(options.microsites).sort(),
            orientations: Array.from(options.orientations).sort()
        };
    }, [logs, campSeeds]);

    const handleSort = (field) => {
        if (sortField === field) {
            setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    const filteredAndSortedLogs = React.useMemo(() => {
        const cumulativeFiltered = logs.filter(log => {
            if (filters.seedId && log.seedId !== filters.seedId) return false;
            if (filters.groupName && log.groupName !== filters.groupName) return false;
            if (filters.microsite && log.microsite !== filters.microsite) return false;
            if (filters.orientation && log.orientation !== filters.orientation) return false;
            if (filters.withSubstrate !== null && !!log.withSubstrate !== filters.withSubstrate) return false;
            if (filters.withProtector !== null && !!log.withProtector !== filters.withProtector) return false;
            return true;
        });
        return filterAndSortLogs(cumulativeFiltered, searchTerm, sortField, sortDirection);
    }, [logs, searchTerm, sortField, sortDirection, filters]);

    const totalPages = Math.ceil(filteredAndSortedLogs.length / logsPerPage);
    const currentLogs = filteredAndSortedLogs.slice(
        (currentPage - 1) * logsPerPage,
        currentPage * logsPerPage
    );

    const exportCSV = () => {
        const csvContent = generateLogCSV(logs, campSeeds, selectedCampaignId);
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `datos_jornada_${selectedCampaignId}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const exportGeoJSON = () => {
        const currentCamp = allCampaigns.find(c => c.id === selectedCampaignId);
        const geoJsonStr = generateLogGeoJSON(logs, campSeeds, currentCamp?.name || selectedCampaignId);
        const blob = new Blob([geoJsonStr], { type: 'application/geo+json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `datos_jornada_${selectedCampaignId}.geojson`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const downloadTextBlob = (content, mimeType, fileName) => {
        const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const exportSemillistasCSV = () => {
        const currentCamp = allCampaigns.find(c => c.id === selectedCampaignId) || {};
        const csvStr = generateSemillistasTemplateCSV(currentCamp, logs, campSeeds, campCheckups);
        downloadTextBlob(csvStr, 'text/csv', `plantilla_semillistas_${selectedCampaignId}.csv`);
    };

    const exportFundingDossier = () => {
        const currentCamp = allCampaigns.find(c => c.id === selectedCampaignId) || {};
        const mdStr = generateFundingDossierMarkdown(currentCamp, logs, campSeeds, campCheckups);
        downloadTextBlob(mdStr, 'text/markdown', `dossier_evidencias_${selectedCampaignId}.md`);
    };

    const availableProtocols = React.useMemo(
        () => mergeProtocolsWithCommunity(communityProtocols),
        [communityProtocols]
    );

    const protocolById = React.useMemo(
        () => new Map(availableProtocols.map((p) => [p.id, p])),
        [availableProtocols]
    );

    const existingZones = React.useMemo(
        () => Array.from(new Set(allCampaigns.map((c) => c.zoneName).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es')),
        [allCampaigns]
    );

    const totalHoles = logs.reduce((acc, log) => acc + (parseInt(log.holeCount) || 1), 0);

    // Deep Management View
    if (selectedCampaignId) {
        const camp = allCampaigns.find(c => c.id === selectedCampaignId);

        // If not found in allCampaigns (could be loading or unauthorized)
        if (!camp) {
            return (
                <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
                    <div className="text-center space-y-4 p-8">
                        {loadingCampaigns ? (
                            <>
                                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                                <p className="text-slate-500 font-black uppercase tracking-widest text-[10px]">Cargando configuración...</p>
                            </>
                        ) : (
                            <>
                                <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-red-500/20">
                                    <Lock size={32} />
                                </div>
                                <h3 className="text-xl font-bold">Acceso Denegado</h3>
                                <p className="text-slate-500 text-xs max-w-xs mx-auto">No tienes permisos para gestionar esta jornada o la jornada no existe.</p>
                                <button
                                    onClick={() => { setSelectedCampaignId(null); onBack(); }}
                                    className="mt-6 px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-xs font-black uppercase transition-all hover:bg-white/10"
                                >
                                    Volver al Dashboard
                                </button>
                            </>
                        )}
                    </div>
                </div>
            );
        }

        return (
            <div className="min-h-screen bg-slate-900 text-white font-sans pb-24">
                <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-md px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5">
                    <div className="flex items-center gap-4">
                        <button type="button" onClick={() => setSelectedCampaignId(null)} aria-label="Volver a jornadas" className="p-2.5 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                            <ArrowLeft />
                        </button>
                        <div className="flex flex-col">
                            <Breadcrumbs
                                campaign={campaign || camp}
                                role={role || 'coordinator'}
                                onNavigate={onNavigate}
                            />
                            <h2 className="text-xl font-bold truncate max-w-[200px] md:max-w-md">{camp?.name}</h2>
                            <div className="flex items-center gap-2 mt-1">
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">Gestión Centralizada</p>
                                {activeTab === 'config' && (
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        saveStatus === 'saving'
                                            ? 'bg-amber-500/15 text-amber-300'
                                            : saveStatus === 'error'
                                                ? 'bg-rose-500/15 text-rose-300'
                                                : 'bg-emerald-500/15 text-emerald-300'
                                    }`}>
                                        {saveStatus === 'saving' ? 'Guardando...' : saveStatus === 'error' ? 'Error al guardar' : 'Guardado automático'}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <ThemeToggleButton />
                        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5 overflow-x-auto no-scrollbar">
                        {[
                            { id: 'config', label: 'Ajustes', icon: Edit2 },
                            { id: 'seeds', label: 'Lotes', icon: Package },
                            { id: 'data', label: 'Datos', icon: TableIcon }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all duration-300 shrink-0 ${activeTab === tab.id
                                    ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                    }`}
                            >
                                <tab.icon size={14} />
                                <span>{tab.label}</span>
                            </button>
                        ))}
                        </div>
                    </div>
                </header>

                <main className="p-6 max-w-6xl mx-auto space-y-8 animate-fade-in">

                    {activeTab === 'config' && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <section className="lg:col-span-2 space-y-6">
                                <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/10 space-y-8">
                                    <div className="space-y-6">
                                        <div className="space-y-2">
                                            <label htmlFor="camp-name" className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Nombre de la Jornada</label>
                                            <input
                                                id="camp-name"
                                                className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                                                value={camp?.name || ''}
                                                onChange={(e) => handleUpdateCampaign(camp.id, { name: e.target.value })}
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label htmlFor="camp-type" className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Tipo de Actuación</label>
                                                <select
                                                    id="camp-type"
                                                    aria-label="Tipo de Actuación"
                                                    className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                                                    value={camp?.campaignType || 'sowing'}
                                                    onChange={(e) => handleUpdateCampaign(camp.id, { campaignType: e.target.value })}
                                                >
                                                    {CAMPAIGN_TYPES.map((ct) => (
                                                        <option key={ct.id} value={ct.id}>{ct.label}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <label htmlFor="camp-zone-name" className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Zona / Parcela Habitual</label>
                                                <input
                                                    id="camp-zone-name"
                                                    aria-label="Zona / Parcela Habitual"
                                                    list="existing-zones-list"
                                                    className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                                                    placeholder="Ej: Barranco de Barbasena — Sector Este"
                                                    value={camp?.zoneName ?? ''}
                                                    onChange={(e) => {
                                                        const value = e.target.value;
                                                        handleUpdateCampaign(camp.id, {
                                                            zoneName: value.trim() || null,
                                                            zoneId: slugifyZoneId(value)
                                                        });
                                                    }}
                                                />
                                                <datalist id="existing-zones-list">
                                                    {existingZones.map((zone) => (
                                                        <option key={zone} value={zone} />
                                                    ))}
                                                </datalist>
                                            </div>
                                        </div>

                                        <div className="bg-slate-950/40 p-4 rounded-2xl border border-white/10 flex flex-wrap items-center justify-between gap-4">
                                            <div>
                                                <label htmlFor="camp-collected-protectors" className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">
                                                    Protectores de marras recogidos
                                                </label>
                                                <p className="text-xs text-slate-400">Contador global de la jornada</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    aria-label="Restar protector recogido"
                                                    onClick={() => handleUpdateCampaign(camp.id, {
                                                        collectedProtectorsCount: Math.max(0, (parseInt(camp?.collectedProtectorsCount, 10) || 0) - 1)
                                                    })}
                                                    className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-lg"
                                                >
                                                    -
                                                </button>
                                                <input
                                                    id="camp-collected-protectors"
                                                    aria-label="Protectores de marras recogidos"
                                                    type="number"
                                                    min="0"
                                                    max="100000"
                                                    className="w-24 text-center bg-slate-950 border border-white/10 rounded-xl p-2.5 text-sm font-black outline-none focus:ring-2 focus:ring-amber-500/50"
                                                    value={camp?.collectedProtectorsCount ?? 0}
                                                    onChange={(e) => {
                                                        const parsed = parseInt(e.target.value, 10);
                                                        handleUpdateCampaign(camp.id, {
                                                            collectedProtectorsCount: Number.isFinite(parsed) ? Math.max(0, Math.min(100000, parsed)) : 0
                                                        });
                                                    }}
                                                />
                                                <button
                                                    type="button"
                                                    aria-label="Sumar protector recogido"
                                                    onClick={() => handleUpdateCampaign(camp.id, {
                                                        collectedProtectorsCount: Math.min(100000, (parseInt(camp?.collectedProtectorsCount, 10) || 0) + 1)
                                                    })}
                                                    className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-lg"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label htmlFor="camp-description" className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Descripción de la Jornada</label>
                                            <textarea
                                                id="camp-description"
                                                className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-emerald-500/50 outline-none resize-none font-medium h-32"
                                                placeholder="Describe el objetivo o lugar de la reforestación..."
                                                value={camp?.description || ''}
                                                onChange={(e) => handleUpdateCampaign(camp.id, { description: e.target.value })}
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div className="space-y-2">
                                                <label htmlFor="camp-org" className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Colectivo / Organización</label>
                                                <input
                                                    id="camp-org"
                                                    className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                                                    placeholder="ARBA Elx"
                                                    value={camp?.organizationName ?? ''}
                                                    onChange={(e) => handleUpdateCampaign(camp.id, { organizationName: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label htmlFor="camp-location" className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Municipio / Región</label>
                                                <input
                                                    id="camp-location"
                                                    className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                                                    placeholder="Elche, España"
                                                    value={camp?.locationName ?? ''}
                                                    onChange={(e) => handleUpdateCampaign(camp.id, { locationName: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label htmlFor="camp-biome" className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Ecosistema / Bioma</label>
                                                <select
                                                    id="camp-biome"
                                                    className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                                                    value={camp?.biome || ''}
                                                    onChange={(e) => handleUpdateCampaign(camp.id, { biome: e.target.value })}
                                                >
                                                    <option value="">Sin especificar</option>
                                                    {BIOME_OPTIONS.map((b) => (
                                                        <option key={b} value={b}>{b}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <label htmlFor="camp-soil-texture" className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Textura de Suelo (Balance Hídrico)</label>
                                                    <select
                                                        id="camp-soil-texture"
                                                        aria-label="Textura de suelo"
                                                        className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                                                        value={camp?.soilTexture || ''}
                                                        onChange={(e) => handleUpdateCampaign(camp.id, { soilTexture: e.target.value || null })}
                                                    >
                                                        <option value="">Arenoso (por defecto)</option>
                                                        {SOIL_TEXTURES.map((tex) => (
                                                            <option key={tex.id} value={tex.id}>{tex.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="space-y-2">
                                                    <label htmlFor="camp-altitude" className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Altitud aproximada (m)</label>
                                                    <input
                                                        id="camp-altitude"
                                                        type="number"
                                                        min="0"
                                                        max="4000"
                                                        aria-label="Altitud aproximada (m)"
                                                        placeholder="150"
                                                        className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                                                        value={camp?.altitudeMeters ?? ''}
                                                        onChange={(e) => handleUpdateCampaign(camp.id, {
                                                            altitudeMeters: e.target.value === '' ? null : Number(e.target.value)
                                                        })}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Experimento A/B y Evidencias Financiación (P2.2 / P2.3) */}
                                        <div className="bg-slate-950/40 p-5 rounded-3xl border border-white/10 space-y-4">
                                            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                                                <FlaskConical size={13} /> Experimento A/B y Evidencias Financiación (Nv2 S6)
                                            </p>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-1.5">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Modalidad Experimental</label>
                                                    <select
                                                        aria-label="Modalidad Experimental"
                                                        className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-3.5 text-sm font-bold outline-none"
                                                        value={camp?.experimentType || 'none'}
                                                        onChange={(e) => handleUpdateCampaign(camp.id, { experimentType: e.target.value || null })}
                                                    >
                                                        {EXPERIMENT_TYPES.map((et) => (
                                                            <option key={et.id} value={et.id}>{et.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="space-y-1.5">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Tenencia del Terreno</label>
                                                    <select
                                                        aria-label="Tenencia del Terreno"
                                                        className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-3.5 text-sm font-bold outline-none"
                                                        value={camp?.landTenure || ''}
                                                        onChange={(e) => handleUpdateCampaign(camp.id, { landTenure: e.target.value || null })}
                                                    >
                                                        <option value="">Sin especificar</option>
                                                        {LAND_TENURE_OPTIONS.map((lt) => (
                                                            <option key={lt.id} value={lt.id}>{lt.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Ref. Convenio</label>
                                                    <input
                                                        type="text"
                                                        aria-label="Referencia convenio"
                                                        placeholder="Ej. CONV-ELX-26"
                                                        className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-2.5 text-xs font-bold outline-none"
                                                        value={camp?.agreementRef ?? ''}
                                                        onChange={(e) => handleUpdateCampaign(camp.id, { agreementRef: e.target.value || null })}
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Superficie (ha)</label>
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        min="0"
                                                        aria-label="Superficie (ha)"
                                                        placeholder="Ej. 2.5"
                                                        className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-2.5 text-xs font-bold outline-none"
                                                        value={camp?.areaHa ?? ''}
                                                        onChange={(e) => handleUpdateCampaign(camp.id, { areaHa: e.target.value === '' ? null : Number(e.target.value) })}
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Horas Volunt.</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        aria-label="Horas voluntariado"
                                                        placeholder="Ej. 60"
                                                        className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-2.5 text-xs font-bold outline-none"
                                                        value={camp?.volunteerHours ?? ''}
                                                        onChange={(e) => handleUpdateCampaign(camp.id, { volunteerHours: e.target.value === '' ? null : Number(e.target.value) })}
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Presupuesto (€)</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        aria-label="Presupuesto (€)"
                                                        placeholder="Ej. 1500"
                                                        className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-2.5 text-xs font-bold outline-none"
                                                        value={camp?.totalBudgetEur ?? ''}
                                                        onChange={(e) => handleUpdateCampaign(camp.id, { totalBudgetEur: e.target.value === '' ? null : Number(e.target.value) })}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Visibilidad</label>
                                                <button
                                                    onClick={() => handleUpdateCampaign(camp.id, { visibility: camp.visibility === 'public' ? 'private' : 'public' })}
                                                    className={`w-full border rounded-2xl p-4 text-xs font-black flex items-center justify-center gap-3 transition-all ${camp.visibility === 'public' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-orange-500/10 border-orange-500/30 text-orange-400'}`}
                                                >
                                                    {camp.visibility === 'public' ? <Globe size={18} /> : <Lock size={18} />}
                                                    {camp.visibility === 'public' ? 'MODO PÚBLICO' : 'MODO PRIVADO'}
                                                </button>
                                            </div>

                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Estado</label>
                                                <button
                                                    onClick={() => handleUpdateCampaign(camp.id, { status: camp.status === 'active' ? 'inactive' : 'active' })}
                                                    className={`w-full border rounded-2xl p-4 text-xs font-black flex items-center justify-center gap-3 transition-all ${camp.status === 'active' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-slate-800 border-white/10 text-slate-500'}`}
                                                >
                                                    <Power size={18} />
                                                    {camp.status === 'active' ? 'JORNADA ACTIVA' : 'FINALIZADA'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            </section>

                            <section className="space-y-6">
                                <div className="bg-emerald-500/5 p-8 rounded-[2.5rem] border border-emerald-500/10 space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-lg font-bold flex items-center gap-2">
                                            <UserPlus className="text-emerald-500" /> Participantes
                                        </h3>
                                        <button
                                            onClick={() => {
                                                const link = `${window.location.origin}?join=${camp.id}`;
                                                navigator.clipboard?.writeText(link);
                                                toast({ type: 'success', message: '¡Enlace copiado! Envíalo a tus sembradores.' });
                                            }}
                                            className="p-3 bg-emerald-500 text-slate-950 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg shadow-emerald-500/20"
                                            title="Copiar enlace de invitación"
                                        >
                                            <LinkIcon size={18} />
                                        </button>
                                    </div>

                                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 no-scrollbar">
                                        {participants.map(p => {
                                            const isOwner = p.uid === camp.ownerId;
                                            const isCoordinator = camp.coordinators?.includes(p.uid);

                                            return (
                                                <div key={p.uid} className="flex items-center gap-3 bg-slate-800/50 p-3 rounded-2xl border border-white/5">
                                                    <div className="shrink-0 relative">
                                                        {p.photoURL ? (
                                                            <img src={p.photoURL} className="w-10 h-10 rounded-xl" alt="" />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center text-xs font-black">
                                                                {p.displayName?.charAt(0)}
                                                            </div>
                                                        )}
                                                        {isOwner && (
                                                            <div className="absolute -top-1 -right-1 bg-amber-500 text-slate-950 p-1 rounded-full border border-slate-900 shadow-lg">
                                                                <ShieldCheck size={8} strokeWidth={3} />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <p className="text-sm font-bold truncate">{p.displayName}</p>
                                                            {isCoordinator && <Crown size={12} className="text-amber-400 fill-amber-400" />}
                                                        </div>
                                                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                                                            {isOwner ? 'Propietario' : isCoordinator ? 'Coordinador' : 'Sembrador Activo'}
                                                        </p>
                                                    </div>
                                                    {(user?.uid === camp.ownerId || isSuperAdmin) && !isOwner && (
                                                        <button
                                                            onClick={() => toggleCoordinator(camp.id, p.uid)}
                                                            className={`p-2 rounded-lg transition-all ${isCoordinator ? 'bg-amber-500/10 text-amber-500' : 'bg-white/5 text-slate-500 hover:text-white hover:bg-white/10'}`}
                                                            title={isCoordinator ? "Quitar como coordinador" : "Nombrar coordinador"}
                                                        >
                                                            <Crown size={16} fill={isCoordinator ? "currentColor" : "none"} />
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                        {participants.length === 0 && (
                                            <div className="text-center py-8">
                                                <Users size={32} className="mx-auto text-slate-700 mb-2" />
                                                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Sin participantes</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </section>

                            {(user?.uid === camp?.ownerId || isSuperAdmin) && (
                                <section className="lg:col-span-3 pt-4 border-t border-red-500/20">
                                    <div className="bg-red-500/5 p-6 md:p-8 rounded-[2rem] border border-red-500/20 space-y-4">
                                        <div className="flex items-center gap-3 text-red-500">
                                            <Trash2 size={24} />
                                            <h3 className="text-lg font-black uppercase tracking-tight">Zona de Peligro</h3>
                                        </div>
                                        <p className="text-red-400/80 text-xs font-medium leading-relaxed">
                                            Al eliminar esta jornada, se borrarán de forma permanente todos sus lotes de semillas y todos los registros (golpes) de los sembradores. Esta acción no se puede deshacer.
                                        </p>
                                        <button
                                            onClick={() => setVerifyingCampaignDelete(true)}
                                            className="w-full sm:w-auto px-8 py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-red-500/20 active:scale-95 flex items-center justify-center gap-3"
                                        >
                                            <Trash2 size={18} /> Borrar Jornada Permanentemente
                                        </button>
                                    </div>
                                </section>
                            )}
                        </div>
                    )}

                    {activeTab === 'seeds' && (() => {
                        const activeSeeds = campSeeds.filter(s => !s.deleted);
                        const isNewLotFormOpen = showNewLotForm || activeSeeds.length === 0;
                        return (
                        <div className="space-y-6">
                            {activeSeeds.length > 0 && (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                        {activeSeeds.length} {activeSeeds.length === 1 ? 'lote registrado' : 'lotes registrados'}
                                    </p>
                                    <button
                                        type="button"
                                        aria-expanded={isNewLotFormOpen}
                                        onClick={() => setShowNewLotForm(prev => !prev)}
                                        className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 text-slate-950 font-black text-xs uppercase tracking-widest shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition-colors"
                                    >
                                        <PlusCircle size={16} />
                                        <span>{isNewLotFormOpen ? 'Ocultar Nuevo Lote' : '+ Añadir Nuevo Lote'}</span>
                                    </button>
                                </div>
                            )}

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {isNewLotFormOpen && (
                            <section className="lg:col-span-1 space-y-6">
                                <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/10 sticky top-28">
                                    <h3 className="text-lg font-bold flex items-center gap-2 mb-6">
                                        <PlusCircle className="text-emerald-500" /> Nuevo Lote
                                    </h3>
                                    <form onSubmit={handleAddSeed} className="space-y-4">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                                Protocolo Open Seed Lab (Opcional)
                                            </label>
                                            <select
                                                aria-label="Protocolo Open Seed Lab"
                                                value={newSeed.protocolId}
                                                onChange={(e) => {
                                                    const selectedId = e.target.value;
                                                    const proto = protocolById.get(selectedId);
                                                    if (!proto) {
                                                        setNewSeed(prev => ({ ...prev, protocolId: '' }));
                                                        return;
                                                    }
                                                    setNewSeed(prev => ({
                                                        ...prev,
                                                        protocolId: proto.id,
                                                        treatment: proto.summaryRecipe,
                                                        species: prev.species.trim() ? prev.species : proto.commonName
                                                    }));
                                                }}
                                                className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                            >
                                                <option value="">Personalizado / Sin protocolo</option>
                                                {availableProtocols.map((p) => (
                                                    <option key={p.id} value={p.id}>
                                                        {p.commonName} ({p.scientificName}) {p.status === 'verified' ? '✓' : '· En ensayo'}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Especie</label>
                                            <input
                                                placeholder="Ej: Encina, Algarrobo..."
                                                className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                                value={newSeed.species}
                                                onChange={e => setNewSeed({ ...newSeed, species: e.target.value })}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Origen</label>
                                                <input
                                                    placeholder="Lugar/Vivero"
                                                    className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                                    value={newSeed.provider}
                                                    onChange={e => setNewSeed({ ...newSeed, provider: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Cant. Total</label>
                                                <input
                                                    type="number"
                                                    placeholder="0"
                                                    className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                                    value={newSeed.totalQuantity}
                                                    onChange={e => setNewSeed({ ...newSeed, totalQuantity: e.target.value })}
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Procedencia Genética</label>
                                                <input
                                                    placeholder="Procedencia genética (ej: Serra del Molar)"
                                                    className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                                    value={newSeed.originLocation}
                                                    onChange={e => setNewSeed({ ...newSeed, originLocation: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Año de Cosecha</label>
                                                <input
                                                    type="number"
                                                    min="1900"
                                                    max="2100"
                                                    placeholder="Año cosecha (ej: 2026)"
                                                    className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                                    value={newSeed.harvestYear}
                                                    onChange={e => setNewSeed({ ...newSeed, harvestYear: e.target.value })}
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Tratamiento (Opcional)</label>
                                            <input
                                                placeholder="Ej: Lijada, Hidropriming..."
                                                className="w-full bg-slate-950/50 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                                value={newSeed.treatment}
                                                onChange={e => setNewSeed({ ...newSeed, treatment: e.target.value })}
                                            />
                                        </div>

                                        {/* Trazabilidad, Priming y Nevera (P1.2 - Progressive Disclosure) */}
                                        <div className="bg-slate-950/50 rounded-2xl border border-white/10 overflow-hidden">
                                            <button
                                                type="button"
                                                aria-expanded={showAdvancedLotFields}
                                                onClick={() => setShowAdvancedLotFields(prev => !prev)}
                                                className="w-full p-4 flex items-center justify-between gap-2 text-left text-[10px] font-black text-emerald-400 uppercase tracking-widest hover:bg-white/5 transition-colors"
                                            >
                                                <span className="flex items-center gap-1.5">
                                                    <Scale size={12} /> Trazabilidad avanzada, peso y priming (Opcional)
                                                </span>
                                                <ChevronDown size={15} className={`transition-transform ${showAdvancedLotFields ? 'rotate-180' : ''}`} />
                                            </button>

                                            {showAdvancedLotFields && (
                                            <div className="px-4 pb-4 pt-2 space-y-3 border-t border-white/10">

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400">Tipo de Lote</label>
                                                    <select
                                                        aria-label="Tipo de Lote"
                                                        value={newSeed.lotType}
                                                        onChange={e => setNewSeed({ ...newSeed, lotType: e.target.value })}
                                                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-emerald-500"
                                                    >
                                                        <option value="">Sin especificar</option>
                                                        {LOT_TYPES.map((lt) => (
                                                            <option key={lt.id} value={lt.id}>{lt.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400">Envase Nevera</label>
                                                    <select
                                                        aria-label="Envase de Almacenamiento"
                                                        value={newSeed.containerType}
                                                        onChange={e => setNewSeed({ ...newSeed, containerType: e.target.value })}
                                                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-xs font-bold outline-none focus:border-emerald-500"
                                                    >
                                                        <option value="">Sin especificar</option>
                                                        {CONTAINER_TYPES.map((ct) => (
                                                            <option key={ct.id} value={ct.id}>{ct.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-3 gap-2">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400">Fecha Cosecha</label>
                                                    <input
                                                        type="date"
                                                        aria-label="Fecha Cosecha"
                                                        value={newSeed.harvestDate}
                                                        onChange={e => setNewSeed({ ...newSeed, harvestDate: e.target.value })}
                                                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-bold outline-none"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400">Árboles Madre</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max="10000"
                                                        aria-label="Árboles Madre"
                                                        placeholder="Ej. 45"
                                                        value={newSeed.motherTreeCount}
                                                        onChange={e => setNewSeed({ ...newSeed, motherTreeCount: e.target.value })}
                                                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-bold outline-none"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400">%mcfw Humedad</label>
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        min="0"
                                                        max="100"
                                                        aria-label="%mcfw Humedad"
                                                        placeholder="Ej. 41.0"
                                                        value={newSeed.storageMoisturePctFW}
                                                        onChange={e => setNewSeed({ ...newSeed, storageMoisturePctFW: e.target.value })}
                                                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-bold outline-none"
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400">Peso Total Lote (g)</label>
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        min="0"
                                                        aria-label="Peso Total (g)"
                                                        placeholder="Ej. 250"
                                                        value={newSeed.weightTotalG}
                                                        onChange={e => setNewSeed({ ...newSeed, weightTotalG: e.target.value })}
                                                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-bold outline-none"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400">Peso 50 Semillas (g)</label>
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        aria-label="Peso 50 sem. (g)"
                                                        placeholder="Ej. 12.5"
                                                        value={newSeed.weight50SeedsG}
                                                        onChange={e => setNewSeed({ ...newSeed, weight50SeedsG: e.target.value })}
                                                        className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-bold outline-none"
                                                    />
                                                </div>
                                            </div>

                                            {estimatedSeedCount !== null && (
                                                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                                                    <span className="font-bold text-emerald-300">
                                                        Estimación: {estimatedSeedCount} semillas
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setNewSeed(prev => ({ ...prev, totalQuantity: String(estimatedSeedCount) }))}
                                                        className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[10px] font-black uppercase text-slate-950 hover:bg-emerald-400"
                                                    >
                                                        Usar en Cant. Total
                                                    </button>
                                                </div>
                                            )}

                                            {['hydropriming', 'smp_cmc', 'pregerminated'].includes(newSeed.lotType) && (
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-bold text-slate-400">Fecha Priming</label>
                                                        <input
                                                            type="date"
                                                            aria-label="Fecha Priming"
                                                            value={newSeed.primingDate}
                                                            onChange={e => setNewSeed({ ...newSeed, primingDate: e.target.value })}
                                                            className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-bold outline-none"
                                                        />
                                                    </div>
                                                    {newSeed.lotType === 'pregerminated' && (
                                                        <div className="space-y-1">
                                                            <label className="text-[10px] font-bold text-slate-400">Tª Pregerminación (°C)</label>
                                                            <input
                                                                type="number"
                                                                min="-10"
                                                                max="50"
                                                                aria-label="Tª Pregerminación (°C)"
                                                                placeholder="Ej. 15"
                                                                value={newSeed.pregerminationTempC}
                                                                onChange={e => setNewSeed({ ...newSeed, pregerminationTempC: e.target.value })}
                                                                className="w-full bg-slate-900 border border-white/10 rounded-xl p-2 text-xs font-bold outline-none"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            <div className="flex items-start gap-2 rounded-xl border border-blue-500/20 bg-blue-500/10 p-2.5 text-[11px] text-blue-200">
                                                <ThermometerSnowflake size={14} className="shrink-0 text-blue-400 mt-0.5" />
                                                <span>{FRIDGE_TEMPERING_CHECKLIST}</span>
                                            </div>
                                            </div>
                                            )}
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Imagen del Lote</label>
                                            {!newSeed.photo ? (
                                                <label className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-white/10 rounded-[2rem] bg-slate-950/50 hover:bg-emerald-500/5 hover:border-emerald-500/50 cursor-pointer group transition-all">
                                                    <Camera className="text-slate-700 group-hover:text-emerald-500 mb-2 transition-colors" size={40} />
                                                    <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest group-hover:text-emerald-500/70">Subir Foto</span>
                                                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                                                </label>
                                            ) : (
                                                <div className="relative aspect-video rounded-3xl overflow-hidden border-2 border-emerald-500 shadow-xl shadow-emerald-500/20">
                                                    <img src={newSeed.photo} className="w-full h-full object-cover" alt="" />
                                                    <button type="button" onClick={() => setNewSeed({ ...newSeed, photo: null })} className="absolute top-2 right-2 p-2 bg-red-500/80 text-white rounded-full backdrop-blur-md">
                                                        <X size={16} />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                        <button type="submit" className="w-full bg-emerald-500 py-5 rounded-[2rem] text-slate-950 font-black text-sm uppercase tracking-widest shadow-xl shadow-emerald-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3">
                                            <Check strokeWidth={3} /> Guardar Semillas
                                        </button>
                                    </form>
                                </div>
                            </section>
                            )}

                            <section className={`${isNewLotFormOpen ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-6`}>
                                {assignError && (
                                    <div role="alert" className="p-3.5 rounded-2xl bg-amber-100 border border-amber-400 text-amber-950 text-xs font-bold flex items-center justify-between gap-3">
                                        <span>{assignError}</span>
                                        <button type="button" onClick={() => setAssignError('')} aria-label="Cerrar aviso" className="p-1 text-amber-900">
                                            <X size={16} />
                                        </button>
                                    </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {campSeeds.filter(s => !s.deleted).map(seed => {
                                        const seedTotalQuantity = seed.totalQuantity ?? seed.quantity ?? 0;
                                        const totalAssigned = seed.userAssignments?.reduce((acc, a) => acc + (a.quantity || 0), 0) || 0;
                                        const remaining = seedTotalQuantity - totalAssigned;

                                        return (
                                            <div key={seed.id} className="bg-white/5 p-6 rounded-[2.5rem] border border-white/10 flex flex-col h-full shadow-lg">
                                                <div className="flex gap-4 mb-6">
                                                    <div className="w-20 h-20 rounded-3xl overflow-hidden bg-slate-950 shrink-0 border border-white/10">
                                                        {seed.photo ? (
                                                            <img src={seed.photo} className="w-full h-full object-cover" alt="" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-slate-800">
                                                                <Package size={32} />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="flex justify-between items-start">
                                                            <h4 className="font-black text-xl text-emerald-400 leading-tight uppercase">{seed.species}</h4>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteSeed(seed.id)}
                                                                aria-label={`Eliminar lote ${seed.species}`}
                                                                className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                        <div className="flex flex-wrap gap-2 mt-2">
                                                            {seed.provider && <span className="text-[10px] font-black bg-white/5 text-slate-400 px-2 py-1 rounded-lg border border-white/10 uppercase tracking-widest">{seed.provider}</span>}
                                                            {seed.treatment && <span className="text-[10px] font-black bg-amber-500/10 text-amber-500 px-2 py-1 rounded-lg border border-amber-500/20 uppercase tracking-widest">{seed.treatment}</span>}
                                                            {seed.protocolId && (
                                                                <span className="text-[10px] font-black bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded-lg border border-emerald-500/20 uppercase tracking-widest">
                                                                    {protocolById.get(seed.protocolId)?.commonName ? `Open Seed Lab: ${protocolById.get(seed.protocolId).commonName}` : 'Open Seed Lab'}
                                                                </span>
                                                            )}
                                                            {seed.originLocation && (
                                                                <span className="text-[10px] font-black bg-teal-500/10 text-teal-300 px-2 py-1 rounded-lg border border-teal-500/20 uppercase tracking-widest">
                                                                    📍 {seed.originLocation}
                                                                </span>
                                                            )}
                                                            {seed.harvestYear && (
                                                                <span className="text-[10px] font-black bg-blue-500/10 text-blue-300 px-2 py-1 rounded-lg border border-blue-500/20 uppercase tracking-widest">
                                                                    Cosecha {seed.harvestYear}
                                                                </span>
                                                            )}
                                                            {seed.lotType && (
                                                                <span className="text-[10px] font-black bg-purple-500/10 text-purple-300 px-2 py-1 rounded-lg border border-purple-500/20 uppercase tracking-widest">
                                                                    {LOT_TYPES.find((lt) => lt.id === seed.lotType)?.shortLabel || seed.lotType}
                                                                </span>
                                                            )}
                                                            {seed.containerType && (
                                                                <span className="text-[10px] font-black bg-cyan-500/10 text-cyan-300 px-2 py-1 rounded-lg border border-cyan-500/20 uppercase tracking-widest">
                                                                    {CONTAINER_TYPES.find((ct) => ct.id === seed.containerType)?.label || seed.containerType}
                                                                </span>
                                                            )}
                                                            {seed.storageMoisturePctFW != null && (
                                                                <span className="text-[10px] font-black bg-sky-500/10 text-sky-300 px-2 py-1 rounded-lg border border-sky-500/20 uppercase tracking-widest">
                                                                    {seed.storageMoisturePctFW}% mcfw
                                                                </span>
                                                            )}
                                                            {seed.motherTreeCount != null && (
                                                                <span className="text-[10px] font-black bg-lime-500/10 text-lime-300 px-2 py-1 rounded-lg border border-lime-500/20 uppercase tracking-widest">
                                                                    {seed.motherTreeCount} pies madre
                                                                </span>
                                                            )}
                                                            {seed.primingDate && (
                                                                <span className="text-[10px] font-black bg-amber-500/10 text-amber-300 px-2 py-1 rounded-lg border border-amber-500/20 uppercase tracking-widest">
                                                                    Priming {seed.primingDate}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {(() => {
                                                            const lotAlerts = evaluateSeedLotAlerts(seed);
                                                            if (lotAlerts.length === 0) return null;
                                                            return (
                                                                <div className="mt-2.5 space-y-1.5">
                                                                    {lotAlerts.map((al) => (
                                                                        <div
                                                                            key={al.id}
                                                                            className={`flex items-start gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold ${al.severity === 'danger'
                                                                                ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                                                                                : al.severity === 'warning'
                                                                                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                                                                                    : 'border-blue-500/30 bg-blue-500/10 text-blue-200'
                                                                                }`}
                                                                        >
                                                                            <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                                                                            <span>
                                                                                <strong className="font-black">{al.title}:</strong> {al.message}
                                                                            </span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            );
                                                        })()}
                                                    </div>
                                                </div>

                                                <div className="bg-slate-950/50 p-6 rounded-3xl border border-white/5 space-y-4 flex-1 flex flex-col">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Distribución por Sembrador:</p>
                                                        <div className="flex gap-2">
                                                            <span className="text-[9px] font-black text-slate-500 bg-white/5 px-2 py-1 rounded-lg uppercase tracking-widest">{seedTotalQuantity} TOTAL</span>
                                                            <span className={`text-[9px] font-black px-2 py-1 rounded-lg uppercase tracking-widest ${remaining <= 0 ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                                                                {remaining} RESTANTES
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-2 flex-1 overflow-y-auto pr-1 no-scrollbar min-h-[150px]">
                                                        {participants.map(p => {
                                                            const assignment = seed.userAssignments?.find(a => a.userId === p.uid);
                                                            return (
                                                                <div key={p.uid} className="flex items-center justify-between gap-3 bg-white/5 p-3 rounded-2xl border border-white/5">
                                                                    <div className="flex items-center gap-2 min-w-0">
                                                                        <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[8px] font-black shrink-0">
                                                                            {p.displayName?.charAt(0)}
                                                                        </div>
                                                                        <span className="text-[11px] font-bold truncate text-slate-300">{p.displayName}</span>
                                                                    </div>
                                                                    <div className="flex items-center gap-2">
                                                                        <input
                                                                            type="number"
                                                                            value={assignment?.quantity || ''}
                                                                            placeholder="0"
                                                                            onChange={(e) => handleAssignSeed(seed.id, p.uid, e.target.value)}
                                                                            className="w-16 bg-slate-950 border border-white/10 rounded-xl p-2 text-center text-xs font-black text-emerald-400 outline-none focus:ring-2 focus:ring-emerald-500/50"
                                                                        />
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {campSeeds.length === 0 && (
                                        <div className="col-span-full py-20 bg-white/2 rounded-[2.5rem] border-2 border-dashed border-white/5 flex flex-col items-center justify-center">
                                            <Package size={48} className="text-white/5 mb-4" />
                                            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Crea el primer lote de semillas</p>
                                        </div>
                                    )}
                                </div>
                            </section>
                            </div>
                        </div>
                        );
                    })()}

                    {activeTab === 'data' && (
                        <div className="space-y-8">
                            <section className="bg-white/5 p-8 rounded-[3rem] border border-white/10 shadow-2xl">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                                    <div className="flex items-center gap-6">
                                        <div className="bg-emerald-500 p-4 rounded-[2rem] shadow-xl shadow-emerald-500/20">
                                            <TableIcon size={32} className="text-slate-950" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Impacto Total</p>
                                            <div className="text-5xl font-black text-white leading-tight">{totalHoles} <span className="text-lg font-bold text-emerald-500 ml-1">golpes</span></div>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2 w-full md:w-auto">
                                        <button onClick={exportCSV} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-4 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-[1.5rem] font-black text-xs uppercase tracking-widest transition-all">
                                            <Download size={18} /> Exportar CSV
                                        </button>
                                        <button onClick={exportGeoJSON} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-4 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 rounded-[1.5rem] font-black text-xs uppercase tracking-widest transition-all">
                                            <Download size={18} /> Exportar GeoJSON
                                        </button>
                                        <button onClick={exportSemillistasCSV} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-4 bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 rounded-[1.5rem] font-black text-xs uppercase tracking-widest transition-all">
                                            <FlaskConical size={18} /> Plantilla Semillistas
                                        </button>
                                        <button onClick={exportFundingDossier} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-4 bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/30 rounded-[1.5rem] font-black text-xs uppercase tracking-widest transition-all">
                                            <FileText size={18} /> Dossier Financiación
                                        </button>
                                    </div>
                                </div>

                                {(() => {
                                    const expProgress = computeExperimentProgress(logs, campSeeds, {
                                        targetN: camp?.experimentTargetN || 50
                                    });
                                    const funding = computeFundingEvidenceMetrics(camp, logs);
                                    const showExperiment =
                                        (camp?.experimentType && camp.experimentType !== 'none') ||
                                        expProgress.rows.some((r) => r.controlHoles > 0 && r.treatedHoles > 0);
                                    const showFunding = Boolean(
                                        camp?.totalBudgetEur || camp?.volunteerHours || camp?.areaHa || camp?.landTenure
                                    );
                                    if (!showExperiment && !showFunding) return null;

                                    return (
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                                            {showExperiment && (
                                                <div className="rounded-3xl border border-emerald-500/20 bg-slate-950/60 p-5 space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <h4 className="text-xs font-black uppercase tracking-widest text-emerald-400">
                                                            Progreso Experimento A/B (N ≥ {camp?.experimentTargetN || 50})
                                                        </h4>
                                                        <span className="text-[11px] font-bold text-slate-400">
                                                            {expProgress.readySpeciesCount}/{expProgress.totalSpeciesCount} especies listas
                                                        </span>
                                                    </div>
                                                    <div className="space-y-2">
                                                        {expProgress.rows.slice(0, 4).map((row) => (
                                                            <div key={row.species} className="rounded-xl bg-white/5 p-3 text-xs space-y-1.5">
                                                                <div className="flex items-center justify-between font-bold text-white">
                                                                    <span>{row.species}</span>
                                                                    <span className={row.pairReady ? 'text-emerald-400' : 'text-amber-300'}>
                                                                        Ctrl {row.controlHoles}/{row.targetN} · Trat {row.treatedHoles}/{row.targetN}
                                                                    </span>
                                                                </div>
                                                                <div className="grid grid-cols-2 gap-2">
                                                                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                                                        <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, Math.round((row.controlHoles / row.targetN) * 100))}%` }} />
                                                                    </div>
                                                                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                                                        <div className="h-full bg-emerald-400" style={{ width: `${Math.min(100, Math.round((row.treatedHoles / row.targetN) * 100))}%` }} />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {showFunding && (
                                                <div className="rounded-3xl border border-blue-500/20 bg-slate-950/60 p-5 space-y-3">
                                                    <h4 className="text-xs font-black uppercase tracking-widest text-blue-400">
                                                        Evidencias Financiación y Coste Real
                                                    </h4>
                                                    <div className="grid grid-cols-2 gap-3 text-xs">
                                                        <div className="rounded-xl bg-white/5 p-3">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Coste / Golpe</span>
                                                            <span className="text-lg font-black text-white">
                                                                {funding.costPerHoleEur != null ? `${funding.costPerHoleEur} €` : '--'}
                                                            </span>
                                                        </div>
                                                        <div className="rounded-xl bg-white/5 p-3">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Coste / Plántula</span>
                                                            <span className="text-lg font-black text-emerald-300">
                                                                {funding.costPerEstablishedEur != null ? `${funding.costPerEstablishedEur} €` : '--'}
                                                            </span>
                                                        </div>
                                                        <div className="rounded-xl bg-white/5 p-3">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Fotos Geotag</span>
                                                            <span className="text-sm font-black text-white">{funding.geoTaggedPhotosCount} / {funding.totalLogs}</span>
                                                        </div>
                                                        <div className="rounded-xl bg-white/5 p-3">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Productividad</span>
                                                            <span className="text-sm font-black text-white">
                                                                {funding.holesPerVolunteerHour != null ? `${funding.holesPerVolunteerHour} golpes/h` : '--'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}

                                <div className="flex flex-col md:flex-row gap-4 mb-4">
                                    <div className="flex bg-slate-950 p-1.5 rounded-2xl border border-white/5 shrink-0">
                                        <button onClick={() => setViewMode('table')} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'table' ? 'bg-white text-slate-950 shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>Tabla</button>
                                        <button onClick={() => setViewMode('map')} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'map' ? 'bg-white text-slate-950 shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>Mapa</button>
                                    </div>
                                    <div className="flex-1 relative">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                                        <input
                                            type="text"
                                            placeholder="Buscar en registros (sembrador, especie, notas)..."
                                            className="w-full pl-12 p-4 bg-slate-950 border border-white/10 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all placeholder:text-slate-700"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                    <button
                                        onClick={() => setShowFilters(!showFilters)}
                                        className={`flex items-center gap-2 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${showFilters || Object.values(filters).some(v => v !== '' && v !== null) ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' : 'bg-slate-950 border-white/10 text-slate-400 hover:bg-white/5'}`}
                                    >
                                        <Settings size={18} />
                                        <span>Filtros</span>
                                        {Object.values(filters).some(v => v !== '' && v !== null) && (
                                            <span className="flex w-2 h-2 rounded-full bg-emerald-500"></span>
                                        )}
                                    </button>
                                </div>

                                {/* Filter Panel */}
                                {showFilters && (
                                    <div className="bg-slate-950/50 border border-white/10 rounded-[2rem] p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 animate-fade-in">
                                        <div className="space-y-2">
                                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Variedad de Semilla</label>
                                            <select
                                                value={filters.seedId}
                                                onChange={e => setFilters(prev => ({ ...prev, seedId: e.target.value }))}
                                                className="w-full bg-slate-950 border border-white/10 rounded-xl p-3 text-xs font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                            >
                                                <option value="">Todas las especies</option>
                                                {filterOptions.seeds.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                            </select>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Sembrador</label>
                                            <select
                                                value={filters.groupName}
                                                onChange={e => setFilters(prev => ({ ...prev, groupName: e.target.value }))}
                                                className="w-full bg-slate-950 border border-white/10 rounded-xl p-3 text-xs font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                            >
                                                <option value="">Todos los usuarios</option>
                                                {filterOptions.users.map(u => <option key={u} value={u}>{u}</option>)}
                                            </select>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Tipo de Nodriza</label>
                                            <select
                                                value={filters.microsite}
                                                onChange={e => setFilters(prev => ({ ...prev, microsite: e.target.value }))}
                                                className="w-full bg-slate-950 border border-white/10 rounded-xl p-3 text-xs font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                            >
                                                <option value="">Cualquier micrositio</option>
                                                {filterOptions.microsites.map(m => <option key={m} value={m}>{m}</option>)}
                                            </select>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Orientación</label>
                                            <select
                                                value={filters.orientation}
                                                onChange={e => setFilters(prev => ({ ...prev, orientation: e.target.value }))}
                                                className="w-full bg-slate-950 border border-white/10 rounded-xl p-3 text-xs font-bold focus:ring-2 focus:ring-emerald-500/50 outline-none"
                                            >
                                                <option value="">Todas las orientaciones</option>
                                                {filterOptions.orientations.map(o => <option key={o} value={o}>{o}</option>)}
                                            </select>
                                        </div>

                                        <div className="flex gap-4 col-span-full pt-2 border-t border-white/5">
                                            <button
                                                onClick={() => toggleBooleanFilter('withSubstrate')}
                                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${filters.withSubstrate === null ? 'bg-white/5 border-white/10 text-slate-500' : filters.withSubstrate ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-500' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}
                                            >
                                                Sustrato: {filters.withSubstrate === null ? 'INDIFERENTE' : filters.withSubstrate ? 'SI' : 'NO'}
                                            </button>
                                            <button
                                                onClick={() => toggleBooleanFilter('withProtector')}
                                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${filters.withProtector === null ? 'bg-white/5 border-white/10 text-slate-500' : filters.withProtector ? 'bg-amber-500/20 border-amber-500/50 text-amber-500' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}
                                            >
                                                Protector: {filters.withProtector === null ? 'INDIFERENTE' : filters.withProtector ? 'SI' : 'NO'}
                                            </button>
                                            <button
                                                onClick={() => setFilters({ seedId: '', groupName: '', microsite: '', orientation: '', withSubstrate: null, withProtector: null })}
                                                className="ml-auto px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-red-500 hover:bg-red-500/10 transition-colors"
                                            >
                                                Limpiar Filtros
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {viewMode === 'map' ? (
                                    <MapView logs={filteredAndSortedLogs} />
                                ) : (
                                    <div className="overflow-x-auto no-scrollbar -mx-2">
                                        <table className="w-full text-left border-collapse min-w-[600px]">
                                            <thead>
                                                <tr className="border-b border-white/10 text-slate-500 text-[9px] font-black uppercase tracking-widest">
                                                    <th className="p-4 cursor-pointer hover:text-emerald-400 transition-colors" onClick={() => handleSort('timestamp')}>
                                                        <div className="flex items-center gap-1">Hora <ArrowUpDown size={10} /></div>
                                                    </th>
                                                    <th className="p-4 cursor-pointer hover:text-emerald-400 transition-colors" onClick={() => handleSort('groupName')}>
                                                        <div className="flex items-center gap-1">Sembrador <ArrowUpDown size={10} /></div>
                                                    </th>
                                                    <th className="p-4 cursor-pointer hover:text-emerald-400 transition-colors" onClick={() => handleSort('seedName')}>
                                                        <div className="flex items-center gap-1">Especie <ArrowUpDown size={10} /></div>
                                                    </th>
                                                    <th className="p-4 cursor-pointer hover:text-emerald-400 transition-colors" onClick={() => handleSort('holeCount')}>
                                                        <div className="flex items-center gap-1">Golpes <ArrowUpDown size={10} /></div>
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="text-sm font-bold">
                                                {currentLogs.map(log => (
                                                    <React.Fragment key={log.id}>
                                                        <tr
                                                            onClick={() => setExpandedLogId(expandedLogId === log.id ? null : log.id)}
                                                            className={`border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors ${expandedLogId === log.id ? 'bg-white/5' : ''}`}
                                                        >
                                                            <td className="p-4 text-slate-400 font-mono text-[11px]">
                                                                {log.timestamp?.seconds ? new Date(log.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                                                            </td>
                                                            <td className="p-4 text-emerald-100">{participants.find(p => p.uid === (log.ownerId || log.userId))?.displayName || log.userName || log.groupName || 'Anónimo'}</td>
                                                            <td className="p-4 text-slate-300 italic">{log.seedName}</td>
                                                            <td className="p-4 text-white">{log.holeCount || 1}</td>
                                                        </tr>
                                                        {expandedLogId === log.id && (
                                                            <tr className="bg-slate-950/50">
                                                                <td colSpan={4} className="p-8 animate-fadeIn">
                                                                    <div className="flex flex-col md:flex-row gap-8">
                                                                        <div className="shrink-0">
                                                                            {(log.photoUrl && log.photoUrl !== 'PENDING') || (log.photo && !log.photoUrl) ? (
                                                                                <div className="w-full md:w-48 h-48 rounded-[2rem] overflow-hidden border-4 border-white/10 shadow-2xl cursor-pointer hover:scale-105 transition-all" onClick={() => setViewImage(log.photoUrl || log.photo)}>
                                                                                    <img src={log.photoUrl || log.photo} alt="Evidencia" className="w-full h-full object-cover" />
                                                                                </div>
                                                                            ) : (
                                                                                <div className="w-full md:w-48 h-48 rounded-[2rem] bg-slate-900 flex flex-col items-center justify-center text-slate-700 border-2 border-dashed border-white/5 shadow-inner">
                                                                                    <Camera size={32} />
                                                                                    <span className="text-[10px] font-black uppercase mt-2">Sin evidencia</span>
                                                                                </div>
                                                                            )}
                                                                        </div>

                                                                        <div className="flex-1 grid grid-cols-2 lg:grid-cols-3 gap-6">
                                                                            <div className="col-span-full bg-white/5 p-4 rounded-2xl border border-white/5">
                                                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block mb-2">Nota del Sembrador</span>
                                                                                <p className="text-slate-300 italic font-medium leading-relaxed">"{log.notes || "Sin comentarios registrados"}"</p>
                                                                            </div>

                                                                            <div>
                                                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block mb-1">Micrositio</span>
                                                                                <span className="text-white font-bold">{log.microsite || '-'}</span>
                                                                            </div>
                                                                            <div>
                                                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block mb-1">Sustrato</span>
                                                                                <div className={`inline-flex px-2 py-0.5 rounded text-[9px] font-black uppercase ${log.withSubstrate ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>{log.withSubstrate ? 'SI' : 'NO'}</div>
                                                                            </div>
                                                                            <div>
                                                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block mb-1">Protector</span>
                                                                                <div className={`inline-flex px-2 py-0.5 rounded text-[9px] font-black uppercase ${log.withProtector ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-500'}`}>{log.withProtector ? 'SI' : 'NO'}</div>
                                                                            </div>
                                                                            <div>
                                                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block mb-1">Tratamiento</span>
                                                                                <span className="text-emerald-400 font-bold block truncate">{campSeeds.find(s => s.id === log.seedId)?.treatment || 'Ninguno'}</span>
                                                                            </div>
                                                                            <div>
                                                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block mb-1">Proveedor</span>
                                                                                <span className="text-blue-400 font-bold block truncate">{campSeeds.find(s => s.id === log.seedId)?.provider || 'N/A'}</span>
                                                                            </div>

                                                                            <div className="col-span-2">
                                                                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block mb-1">Localización GPS</span>
                                                                                {log.location?.lat ? (
                                                                                    <div className="flex items-center gap-3">
                                                                                        <MapPin size={16} className="text-emerald-500" />
                                                                                        <a
                                                                                            href={`https://www.google.com/maps/search/?api=1&query=${log.location.lat},${log.location.lng}`}
                                                                                            target="_blank" rel="noreferrer"
                                                                                            className="text-xs font-mono font-bold text-emerald-400 hover:underline transition-all"
                                                                                        >
                                                                                            {log.location.lat.toFixed(6)}, {log.location.lng.toFixed(6)}
                                                                                        </a>
                                                                                        <span className="text-[9px] font-black bg-white/5 px-1.5 py-0.5 rounded text-slate-500">±{log.location.acc?.toFixed(0)}m</span>
                                                                                    </div>
                                                                                ) : (
                                                                                    <span className="text-xs text-slate-600 italic">No disponible</span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </React.Fragment>
                                                ))}
                                            </tbody>
                                        </table>
                                        {currentLogs.length === 0 && (
                                            <div className="py-20 text-center opacity-30 font-black uppercase tracking-widest text-xs">Sin registros que mostrar</div>
                                        )}
                                    </div>
                                )}

                                {viewMode === 'table' && totalPages > 1 && (
                                    <div className="mt-8 flex flex-col items-center gap-4">
                                        <div className="flex items-center gap-2 bg-slate-950 p-2 rounded-2xl border border-white/5 shadow-2xl">
                                            <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/5 disabled:opacity-20 transition-all">«</button>
                                            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/5 disabled:opacity-20 transition-all"><ChevronLeft size={16} /></button>
                                            <span className="text-[10px] font-black text-white px-4 uppercase tracking-widest">Pág {currentPage} / {totalPages}</span>
                                            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/5 disabled:opacity-20 transition-all"><ChevronRight size={16} /></button>
                                            <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/5 disabled:opacity-20 transition-all">»</button>
                                        </div>
                                    </div>
                                )}
                            </section>
                        </div>
                    )}
                </main>

                {viewImage && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Vista previa de fotografía"
                        className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4 animate-fadeIn"
                        onClick={() => setViewImage(null)}
                    >
                        <button
                            type="button"
                            aria-label="Cerrar"
                            onClick={() => setViewImage(null)}
                            className="absolute top-6 right-6 text-white bg-white/10 p-4 rounded-full backdrop-blur-md hover:bg-white/20 transition-all"
                        >
                            <X size={32} />
                        </button>
                        <img src={viewImage} onClick={(e) => e.stopPropagation()} className="max-w-full max-h-full object-contain rounded-3xl shadow-2xl border-4 border-white/10" alt="Evidencia fotográfica" />
                    </div>
                )}

                {/* Campaign Deletion Confirmation Modal */}
                {verifyingCampaignDelete && (
                    <div
                        className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-4"
                        onClick={() => {
                            setVerifyingCampaignDelete(false);
                            setDeleteConfirmationText('');
                        }}
                    >
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="delete-campaign-modal-title"
                            onClick={(e) => e.stopPropagation()}
                            className="bg-slate-900 border border-white/10 rounded-[3rem] w-full max-w-lg p-10 space-y-8 animate-fadeIn text-center relative"
                        >
                            <button
                                type="button"
                                aria-label="Cerrar"
                                onClick={() => {
                                    setVerifyingCampaignDelete(false);
                                    setDeleteConfirmationText('');
                                }}
                                className="absolute top-6 right-6 p-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-white transition-colors"
                            >
                                <X size={20} />
                            </button>
                            <div className="w-20 h-20 bg-red-500/10 text-red-500 rounded-3xl flex items-center justify-center mx-auto border border-red-500/20">
                                <Trash2 size={40} />
                            </div>

                            <div className="space-y-2">
                                <h3 id="delete-campaign-modal-title" className="text-3xl font-black uppercase tracking-tight">¿Estás seguro?</h3>
                                <p className="text-slate-400 text-sm font-medium">
                                    Esta acción eliminará permanentemente la jornada <span className="text-white font-bold">"{camp?.name}"</span>, todos sus lotes de semillas y registros de siembra.
                                </p>
                            </div>

                            <div className="bg-red-500/5 p-6 rounded-2xl border border-red-500/10 space-y-4">
                                <p className="text-[10px] font-black text-red-500 uppercase tracking-widest text-center">
                                    Escribe la palabra <span className="underline select-none">borrar</span> para confirmar:
                                </p>
                                <input
                                    type="text"
                                    placeholder="Confirmar acción..."
                                    className="w-full bg-slate-950 border border-red-500/20 rounded-xl p-4 text-center text-sm font-bold uppercase tracking-widest focus:ring-2 focus:ring-red-500/50 outline-none transition-all placeholder:text-slate-800"
                                    value={deleteConfirmationText}
                                    onChange={(e) => setDeleteConfirmationText(e.target.value)}
                                    autoFocus
                                />
                            </div>

                            <div className="flex gap-4">
                                <button
                                    onClick={() => {
                                        setVerifyingCampaignDelete(false);
                                        setDeleteConfirmationText('');
                                    }}
                                    className="flex-1 px-8 py-5 bg-white/5 hover:bg-white/10 text-white rounded-3xl font-black text-xs uppercase tracking-widest transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={() => handleDeleteCampaign(camp.id)}
                                    disabled={deleteConfirmationText.toLowerCase() !== 'borrar' || isDeleting}
                                    className={`flex-1 px-8 py-5 rounded-3xl font-black text-xs uppercase tracking-widest transition-all inline-flex items-center justify-center gap-3
                                        ${deleteConfirmationText.toLowerCase() === 'borrar'
                                            ? 'bg-red-500 hover:bg-red-600 text-white shadow-xl shadow-red-500/20'
                                            : 'bg-slate-800 text-slate-600 cursor-not-allowed border border-white/5'}`}
                                >
                                    {isDeleting ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    ) : (
                                        <Trash2 size={16} />
                                    )}
                                    {isDeleting ? 'Borrando...' : 'Confirmar'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white p-6 font-sans pb-24">
            <header className="mb-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors">
                        <ArrowLeft />
                    </button>
                    <div className="flex flex-col text-left">
                        <Breadcrumbs currentView="manage" onNavigate={onNavigate} />
                        <h1 className="text-3xl font-bold tracking-tight">Mis Jornadas</h1>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto space-y-8">
                {/* Create New */}
                {!isCreatingCampaign ? (
                    <button
                        onClick={() => setIsCreatingCampaign(true)}
                        className="group w-full py-8 rounded-[2.5rem] border-2 border-dashed border-slate-800 text-slate-500 font-bold hover:border-emerald-500/50 hover:text-emerald-500 hover:bg-emerald-500/5 transition-all flex items-center justify-center gap-4 bg-slate-900/20"
                    >
                        <div className="p-2 bg-slate-800 rounded-full group-hover:bg-emerald-500/20 transition-colors">
                            <PlusCircle className="group-hover:scale-110 transition-transform" />
                        </div>
                        <span className="text-lg">Crear Nueva Jornada de Siembra</span>
                    </button>
                ) : (
                    <section className="bg-slate-900 p-8 rounded-[2.5rem] border border-emerald-500/30 shadow-2xl shadow-emerald-500/10 animate-fade-in">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-2 h-6 bg-emerald-500 rounded-full"></div>
                            <h3 className="font-bold text-xl uppercase tracking-tight">Nueva Jornada</h3>
                        </div>
                        <form onSubmit={handleCreateCampaign} className="space-y-4">
                            <input
                                autoFocus
                                placeholder="Nombre de la jornada (ej: Censo Barranco de Barbasena)..."
                                className="w-full p-5 bg-slate-800 border border-slate-700 rounded-3xl focus:ring-2 focus:ring-emerald-500/50 outline-none font-medium"
                                value={newCampaignName}
                                onChange={e => setNewCampaignName(e.target.value)}
                            />
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label htmlFor="new-camp-type" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tipo de Actuación</label>
                                    <select
                                        id="new-camp-type"
                                        aria-label="Tipo de nueva jornada"
                                        value={newCampaignType}
                                        onChange={e => setNewCampaignType(e.target.value)}
                                        className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-emerald-500/50 outline-none text-sm font-bold"
                                    >
                                        {CAMPAIGN_TYPES.map((ct) => (
                                            <option key={ct.id} value={ct.id}>{ct.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label htmlFor="new-camp-zone" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Zona / Parcela (Opcional)</label>
                                    <input
                                        id="new-camp-zone"
                                        aria-label="Zona de la nueva jornada"
                                        list="existing-zones-list"
                                        placeholder="Ej: Barranco de Barbasena"
                                        value={newCampaignZoneName}
                                        onChange={e => setNewCampaignZoneName(e.target.value)}
                                        className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-emerald-500/50 outline-none text-sm font-medium"
                                    />
                                    <datalist id="existing-zones-list">
                                        {existingZones.map((zone) => (
                                            <option key={zone} value={zone} />
                                        ))}
                                    </datalist>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setIsCreatingCampaign(false)} className="px-8 py-4 font-bold text-slate-400 hover:bg-slate-800 rounded-3xl transition-colors">Cancelar</button>
                                <button type="submit" className="px-10 py-4 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-3xl font-black shadow-xl shadow-emerald-500/20 transition-all active:scale-95">Crear</button>
                            </div>
                        </form>
                    </section>
                )}

                {/* List */}
                <div className="grid gap-6">
                    {allCampaigns.length === 0 && !isCreatingCampaign && (
                        <div className="text-center py-20 bg-slate-900/50 rounded-[2.5rem] border-2 border-slate-800 border-dashed">
                            <p className="text-slate-500 font-medium">Aún no has creado ninguna jornada. ¡Empieza hoy mismo!</p>
                        </div>
                    )}

                    {allCampaigns.map(camp => (
                        <div key={camp.id} className={`group bg-slate-900/80 backdrop-blur-sm p-6 rounded-[2.5rem] border transition-all ${camp.status === 'active' ? 'border-emerald-500/20 hover:border-emerald-500/40 shadow-lg' : 'border-slate-800 opacity-70 grayscale'}`}>
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                <div className="flex-1 flex items-center gap-6">
                                    <div className={`w-1 structure-pill h-16 rounded-full ${camp.status === 'active' ? 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'bg-slate-700'}`}></div>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2 mb-2">
                                            <h3 className="font-black text-2xl uppercase tracking-tight">{camp.name}</h3>
                                            <div className={`px-2 py-0.5 rounded-full text-[9px] font-black tracking-widest uppercase ${camp.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                                                {camp.status === 'active' ? '● ACTIVA' : 'FINALIZADA'}
                                            </div>
                                            {camp.campaignType && camp.campaignType !== 'sowing' && (
                                                <div className="px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-widest uppercase bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                                    {getCampaignTypeInfo(camp.campaignType).shortLabel}
                                                </div>
                                            )}
                                            {camp.zoneName && (
                                                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase bg-teal-500/10 text-teal-300 border border-teal-500/20">
                                                    <MapPin size={10} />
                                                    <span>{camp.zoneName}</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                            <div className="flex items-center gap-2">
                                                {camp.visibility === 'public' ? <Globe size={14} className="text-blue-400" /> : <Lock size={14} className="text-orange-400" />}
                                                <span className={camp.visibility === 'public' ? 'text-blue-400' : 'text-orange-400'}>{camp.visibility === 'public' ? 'Visibilidad Pública' : 'Jornada Privada'}</span>
                                            </div>
                                            <span className="text-slate-800">|</span>
                                            <div className="flex items-center gap-2">
                                                <Users size={14} className="text-emerald-500/50" />
                                                <span>{camp.participants?.length || 0} Participantes</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => setSelectedCampaignId(camp.id)}
                                        className="px-8 py-4 bg-slate-800 hover:bg-emerald-500 text-white rounded-3xl transition-all flex items-center gap-3 font-black text-xs uppercase tracking-widest shadow-xl shadow-black/20 hover:shadow-emerald-500/20 active:scale-95"
                                    >
                                        <Package size={18} className="text-emerald-400 group-hover:text-emerald-950 transition-colors" />
                                        <span>Gestionar</span>
                                        <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

            </main>
        </div>
    );
};

export default CampaignManager;
