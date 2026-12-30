import { SEED_PROTOCOLS_CATALOG } from './seedProtocolsCatalog';
import { calculateDistanceMeters } from './monitoringUtils';

export const CAMPAIGN_TYPES = [
    { id: 'sowing', label: 'Siembra Directa', shortLabel: 'Siembra' },
    { id: 'census', label: 'Censo / Mantenimiento de Zona', shortLabel: 'Censo Zona' },
    { id: 'planting', label: 'Plantación de Plantón', shortLabel: 'Plantación' },
    { id: 'hybrid', label: 'Mixta (Plantón + Siembra)', shortLabel: 'Mixta' }
];

export const getCampaignTypeInfo = (type) =>
    CAMPAIGN_TYPES.find((item) => item.id === type) || CAMPAIGN_TYPES[0];

export const SAPLING_SIZE_OPTIONS = [
    { id: 'small', label: 'Pequeño (< 25 cm)', sublabel: '~1–2 años', growthStage: 'seedling' },
    { id: 'medium', label: 'Joven (25–80 cm)', sublabel: '~2–4 años', growthStage: 'juvenile' },
    { id: 'large', label: 'Consolidado (> 80 cm)', sublabel: '+4 años', growthStage: 'established' }
];

export const ALCORQUE_STATUS_OPTIONS = [
    { id: 'reparado', label: 'Reparado hoy' },
    { id: 'bueno', label: 'Buen estado' },
    { id: 'necesita_reparacion', label: 'Necesita reparación' },
    { id: 'sin_alcorque', label: 'Sin alcorque' }
];

export const PROTECTOR_STATUS_OPTIONS = [
    { id: 'bueno', label: 'Buen estado' },
    { id: 'danado', label: 'Dañado / Reponer' },
    { id: 'retirado', label: 'Retirado hoy' },
    { id: 'sin_protector', label: 'Sin protector' }
];

export const PROTECTOR_TYPE_OPTIONS = [
    { id: 'plastico', label: 'Plástico' },
    { id: 'carton', label: 'Cartón' },
    { id: 'malla', label: 'Malla' },
    { id: 'otro', label: 'Otro' }
];

const normalizeKey = (value) =>
    String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

export const slugifyZoneId = (name) => {
    const cleaned = normalizeKey(name)
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 100)
        .replace(/-+$/g, '');
    return cleaned || null;
};

export const buildCensusSpeciesId = (speciesName) =>
    `census_${slugifyZoneId(speciesName) || 'otra'}`.slice(0, 120);

export const buildCensusSpeciesCatalog = (seeds = [], campaignLogs = []) => {
    const entries = new Map();

    const addEntry = ({ id, name, scientificName = '', keywords = [] }) => {
        const cleanName = String(name || '').trim();
        if (!cleanName) return;
        const key = normalizeKey(cleanName);
        if (!key) return;
        if (entries.has(key)) {
            const existing = entries.get(key);
            if (!existing.scientificName && scientificName) {
                existing.scientificName = scientificName;
            }
            if (keywords.length > 0) {
                existing.keywords = Array.from(new Set([...existing.keywords, ...keywords]));
            }
            return;
        }
        entries.set(key, {
            id: id || buildCensusSpeciesId(cleanName),
            name: cleanName,
            scientificName: String(scientificName || '').trim(),
            keywords: Array.isArray(keywords) ? keywords : []
        });
    };

    SEED_PROTOCOLS_CATALOG.forEach((proto) => {
        addEntry({
            id: buildCensusSpeciesId(proto.commonName),
            name: proto.commonName,
            scientificName: proto.scientificName,
            keywords: proto.keywords || []
        });
    });

    (seeds || [])
        .filter((s) => s && !s.deleted && s.species)
        .forEach((s) => {
            addEntry({
                id: s.id || buildCensusSpeciesId(s.species),
                name: s.species
            });
        });

    (campaignLogs || [])
        .filter((l) => l && (l.seedName || l.species))
        .forEach((l) => {
            const name = l.seedName || l.species;
            addEntry({
                id: l.seedId || buildCensusSpeciesId(name),
                name
            });
        });

    return Array.from(entries.values()).sort((a, b) =>
        a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })
    );
};

export const mapSaplingSizeToGrowthStage = (size) => {
    const found = SAPLING_SIZE_OPTIONS.find((opt) => opt.id === size);
    return found ? found.growthStage : 'established';
};

export const findNearbyLogs = (
    location,
    allLogs = [],
    { excludeLogId = null, thresholdMeters = 1.5 } = {}
) => {
    if (typeof location?.lat !== 'number' || typeof location?.lng !== 'number') {
        return [];
    }

    return (allLogs || [])
        .filter(
            (log) =>
                log &&
                log.id !== excludeLogId &&
                typeof log.location?.lat === 'number' &&
                typeof log.location?.lng === 'number'
        )
        .map((log) => ({
            log,
            distanceMeters: calculateDistanceMeters(
                location.lat,
                location.lng,
                log.location.lat,
                log.location.lng
            )
        }))
        .filter((entry) => entry.distanceMeters !== null && entry.distanceMeters <= thresholdMeters)
        .sort((a, b) => a.distanceMeters - b.distanceMeters);
};

export const getOptionLabel = (options, id) =>
    options.find((opt) => opt.id === id)?.label || '';
