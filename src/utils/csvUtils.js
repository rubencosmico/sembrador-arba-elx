import { CHECKUP_STATUSES, computeSemillistasMetrics } from './monitoringUtils';
import { computeFundingEvidenceMetrics } from './experimentAndFundingUtils';

export const generateLogCSV = (logs, seeds = [], campaignId = '') => {
    const headers = [
        "Fecha", "Hora", "Jornada", "Equipo", "Especie", "Proveedor",
        "Tratamiento", "Micrositio", "Orientación", "Semillas/Hoyo",
        "Protector", "Sustrato", "Lat", "Lng", "Golpes", "Notas",
        "Foto URL", "Estado Seguimiento", "Plántulas Vivas", "Revisiones",
        "Protocolo ID", "Procedencia Genética", "Año Cosecha",
        "Código Físico", "Color Marcador", "Perfil Sembrador",
        "Tipo Material", "Origen Registro", "Zona",
        "Porte", "Estado Alcorque", "Estado Protector", "Tipo Protector"
    ];
    const rows = logs.map(log => {
        const date = log.timestamp?.seconds ? new Date(log.timestamp.seconds * 1000) : null;
        const seed = seeds.find(s => s.id === log.seedId);
        const checkupLabel = log.lastCheckupStatus
            ? (CHECKUP_STATUSES[log.lastCheckupStatus]?.shortLabel || log.lastCheckupStatus)
            : 'Sin revisar';

        return [
            date ? date.toLocaleDateString() : '',
            date ? date.toLocaleTimeString() : '',
            campaignId,
            log.groupName,
            log.seedName,
            seed?.provider || '',
            seed?.treatment || '',
            log.microsite,
            log.orientation || '',
            log.quantity || '1',
            log.withProtector ? 'Sí' : 'No',
            log.withSubstrate ? 'Sí' : 'No',
            log.location?.lat || '',
            log.location?.lng || '',
            log.holeCount || 1,
            `"${(log.notes || '').replace(/"/g, '""')}"`,
            log.photo || log.photoUrl || '',
            checkupLabel,
            log.lastCheckupStatus === 'alive' ? (log.lastSurvivingCount ?? 1) : 0,
            log.checkupCount || 0,
            seed?.protocolId || '',
            `"${(seed?.originLocation || '').replace(/"/g, '""')}"`,
            seed?.harvestYear || '',
            `"${(log.markerCode || '').replace(/"/g, '""')}"`,
            `"${(log.markerColor || '').replace(/"/g, '""')}"`,
            log.sowerExperience || '',
            log.materialType || '',
            log.recordOrigin || '',
            `"${(log.zoneId || '').replace(/"/g, '""')}"`,
            log.saplingSize || '',
            log.alcorqueStatus || '',
            log.protectorStatus || '',
            log.protectorType || ''
        ];
    });

    return "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
};

export const generateLogGeoJSON = (logs = [], seeds = [], campaignName = '') => {
    const seedById = new Map(seeds.map(s => [s.id, s]));

    const features = logs
        .filter(log => typeof log.location?.lat === 'number' && typeof log.location?.lng === 'number')
        .map(log => {
            const seed = seedById.get(log.seedId);
            const timestampIso = log.timestamp?.seconds
                ? new Date(log.timestamp.seconds * 1000).toISOString()
                : null;
            const lastCheckupIso = log.lastCheckupAt?.seconds
                ? new Date(log.lastCheckupAt.seconds * 1000).toISOString()
                : null;

            return {
                type: 'Feature',
                geometry: {
                    type: 'Point',
                    coordinates: [log.location.lng, log.location.lat]
                },
                properties: {
                    id: log.id || null,
                    campaignName,
                    timestamp: timestampIso,
                    species: log.seedName || seed?.species || 'Desconocida',
                    provider: seed?.provider || null,
                    treatment: seed?.treatment || null,
                    seedProtocolId: seed?.protocolId || null,
                    seedOriginLocation: seed?.originLocation || null,
                    seedHarvestYear: seed?.harvestYear || null,
                    holeCount: parseInt(log.holeCount, 10) || 1,
                    seedsPerHole: log.quantity || '1',
                    microsite: log.microsite || null,
                    orientation: log.orientation || null,
                    withSubstrate: Boolean(log.withSubstrate),
                    withProtector: Boolean(log.withProtector),
                    accuracyMeters: log.location?.acc ?? null,
                    sower: log.userName || log.groupName || null,
                    sowerExperience: log.sowerExperience || null,
                    markerCode: log.markerCode || null,
                    markerColor: log.markerColor || null,
                    zoneId: log.zoneId || null,
                    materialType: log.materialType || null,
                    recordOrigin: log.recordOrigin || null,
                    saplingSize: log.saplingSize || null,
                    alcorqueStatus: log.alcorqueStatus || null,
                    protectorStatus: log.protectorStatus || null,
                    protectorType: log.protectorType || null,
                    checkupStatus: log.lastCheckupStatus || 'unreviewed',
                    checkupStatusLabel: log.lastCheckupStatus
                        ? (CHECKUP_STATUSES[log.lastCheckupStatus]?.label || log.lastCheckupStatus)
                        : 'Sin revisar',
                    survivingSeedlings: log.lastCheckupStatus === 'alive' ? (log.lastSurvivingCount ?? 1) : 0,
                    growthStage: log.lastGrowthStage || null,
                    checkupCount: log.checkupCount || 0,
                    lastCheckupAt: lastCheckupIso,
                    notes: log.notes || '',
                    photoUrl: log.photoUrl || log.photo || null
                }
            };
        });

    return JSON.stringify(
        {
            type: 'FeatureCollection',
            name: campaignName || 'sembrador-arba-elx',
            features
        },
        null,
        2
    );
};

const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

export const generateSemillistasTemplateCSV = (
    campaign = {},
    logs = [],
    seeds = [],
    checkups = []
) => {
    const seedById = new Map((seeds || []).map((s) => [s.id, s]));
    const latestCheckupByLog = new Map();

    (checkups || []).forEach((chk) => {
        if (!chk?.logId) return;
        const prev = latestCheckupByLog.get(chk.logId);
        if (!prev || (chk.timestamp?.seconds || 0) >= (prev.timestamp?.seconds || 0)) {
            latestCheckupByLog.set(chk.logId, chk);
        }
    });

    const metaLines = [
        `# Semillistas S2S Parcela,${escapeCsv(campaign.name || 'Jornada')}`,
        `# Organizacion,${escapeCsv(campaign.organizationName || 'ARBA Elx')}`,
        `# Municipio,${escapeCsv(campaign.locationName || '')}`,
        `# Bioma,${escapeCsv(campaign.biome || '')}`,
        `# Textura Suelo,${escapeCsv(campaign.soilTexture || 'arenoso')}`,
        `# Altitud (m),${campaign.altitudeMeters ?? ''}`,
        `# Experimento A/B,${escapeCsv(campaign.experimentType || 'none')}`
    ];

    const headers = [
        'Codigo_Fisico', 'Color_Marcador', 'Especie', 'Tipo_Lote',
        'Procedencia_Genetica', 'Semillas_Sembradas', 'Vivas', 'Secas',
        'Medio_Vivas', 'Fase_Revision', 'Estado', 'Insolacion_Primavera_%',
        'Insolacion_Verano_%', 'Posicion_Nodriza', 'Micrositio', 'Herbaceas_0_3',
        'Vigor', 'Escarda_Abril', 'Causas_Danos', 'Perfil_Sembrador',
        'Lat', 'Lng', 'Observaciones'
    ];

    const rows = (logs || []).map((log) => {
        const seed = seedById.get(log.seedId);
        const chk = latestCheckupByLog.get(log.id);
        const sownSeeds = (parseInt(log.holeCount, 10) || 1) * (parseInt(log.quantity, 10) || 1);
        const vivas = chk
            ? (chk.status === 'alive' ? (chk.survivingCount ?? 1) : 0)
            : (log.lastCheckupStatus === 'alive' ? (log.lastSurvivingCount ?? 1) : '');

        return [
            escapeCsv(log.markerCode || ''),
            escapeCsv(log.markerColor || ''),
            escapeCsv(log.seedName || seed?.species || ''),
            escapeCsv(seed?.lotType || ''),
            escapeCsv(seed?.originLocation || ''),
            sownSeeds,
            vivas,
            chk?.deadCount ?? '',
            chk?.halfAliveCount ?? '',
            escapeCsv(chk?.phase || ''),
            escapeCsv(chk?.status || log.lastCheckupStatus || ''),
            chk?.sunlightSpringPct ?? '',
            chk?.sunlightSummerPct ?? '',
            escapeCsv(log.orientation || ''),
            escapeCsv(log.microsite || ''),
            chk?.weedCompetition ?? '',
            escapeCsv(chk?.vigor || ''),
            chk?.weeded15cm ? 'Sí' : (chk ? 'No' : ''),
            escapeCsv((chk?.causes || []).join('|')),
            escapeCsv(log.sowerExperience || ''),
            log.location?.lat ?? '',
            log.location?.lng ?? '',
            escapeCsv(chk?.notes || log.notes || '')
        ].join(',');
    });

    return `${metaLines.join('\n')}\n${headers.join(',')}\n${rows.join('\n')}`;
};

export const generateFundingDossierMarkdown = (
    campaign = {},
    logs = [],
    seeds = [],
    checkups = []
) => {
    const semillistas = computeSemillistasMetrics(logs, checkups);
    const funding = computeFundingEvidenceMetrics(campaign, logs);
    const speciesSet = Array.from(new Set((logs || []).map((l) => l.seedName).filter(Boolean)));
    const evidenceLogs = (logs || [])
        .filter((l) => l.location?.lat != null && l.location?.lng != null && ((l.photoUrl && l.photoUrl !== 'PENDING') || l.photo))
        .slice(0, 25);

    const lines = [
        `# Dossier de Evidencias — ${campaign.name || 'Jornada de Restauración'}`,
        '',
        `- **Organización:** ${campaign.organizationName || 'ARBA Elx'}`,
        `- **Ubicación:** ${campaign.locationName || 'Elche, España'} (${campaign.altitudeMeters ?? 'N/D'} m · Suelo ${campaign.soilTexture || 'N/D'})`,
        `- **Tenencia del terreno:** ${campaign.landTenure || 'Sin especificar'}${campaign.agreementRef ? ` (Ref. convenio: ${campaign.agreementRef})` : ''}`,
        `- **Superficie:** ${campaign.areaHa ?? 'N/D'} ha · **Voluntarios:** ${campaign.volunteerCount ?? 'N/D'} (${campaign.volunteerHours ?? 'N/D'} h)`,
        '',
        '## Indicadores de Impacto y Coste',
        `- **Golpes registrados:** ${funding.totalHoles} (${funding.totalLogs} puntos)`,
        `- **Especies sembradas (${speciesSet.length}):** ${speciesSet.join(', ') || 'Sin registros'}`,
        `- **Plántulas establecidas/vivas:** ${funding.establishedSeedlings}`,
        `- **Coste por golpe:** ${funding.costPerHoleEur != null ? `${funding.costPerHoleEur} €` : 'N/D'}`,
        `- **Coste por plántula establecida:** ${funding.costPerEstablishedEur != null ? `${funding.costPerEstablishedEur} €` : 'N/D'}`,
        `- **Fotos georreferenciadas:** ${funding.geoTaggedPhotosCount}`,
        '',
        '## Métricas Científicas Semillistas',
        `- **% Emergencia (T1):** ${semillistas.emergenceSeedPct != null ? `${semillistas.emergenceSeedPct}%` : 'N/D'} (${semillistas.totalT1Emerged}/${semillistas.totalT1SownSeeds} sem.)`,
        `- **Supervivencia 1 (Global T2/T0):** ${semillistas.survival1Pct != null ? `${semillistas.survival1Pct}%` : 'N/D'}`,
        `- **Supervivencia 2 (Estival T2/T1):** ${semillistas.survival2Pct != null ? `${semillistas.survival2Pct}%` : 'N/D'}`,
        '',
        '## Muestra de Evidencias Georreferenciadas',
        '| Código | Especie | Lat, Lng | Golpes | Enlace Foto |',
        '| :--- | :--- | :--- | ---: | :--- |',
        ...evidenceLogs.map((l) =>
            `| ${l.markerCode || l.id || '-'} | ${l.seedName || '-'} | ${Number(l.location.lat).toFixed(5)}, ${Number(l.location.lng).toFixed(5)} | ${l.holeCount || 1} | ${l.photoUrl || 'Foto local'} |`
        )
    ];

    return lines.join('\n');
};
