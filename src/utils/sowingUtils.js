import { SEED_PROTOCOLS_CATALOG, getSunlightInfo } from './seedProtocolsCatalog';

export const MICROSITE_OPTIONS = [
    'Nodriza Viva',
    'Nodriza Muerta',
    'Alcorque',
    'Pino muerto / Rama caída',
    'Siembra rasa'
];

export const ORIENTATION_OPTIONS = ['Norte', 'Sur', 'Sur con techo', 'Este', 'Oeste'];

export const MARKER_COLORS = [
    { id: 'Naranja', label: 'Naranja', dotClass: 'bg-orange-500' },
    { id: 'Amarillo', label: 'Amarillo', dotClass: 'bg-amber-400' },
    { id: 'Azul', label: 'Azul', dotClass: 'bg-sky-500' },
    { id: 'Rosa', label: 'Rosa', dotClass: 'bg-pink-500' },
    { id: 'Blanco', label: 'Blanco', dotClass: 'bg-white border border-slate-300' },
    { id: 'Verde', label: 'Verde', dotClass: 'bg-emerald-500' }
];

export const SOWER_EXPERIENCE_OPTIONS = [
    {
        id: 'tecnico',
        label: 'Técnico / Formado',
        description: 'Control calibrado de profundidad y micrositio'
    },
    {
        id: 'voluntario',
        label: 'Voluntario',
        description: 'Jornada participativa / primera experiencia'
    }
];

export const HYDROGEL_WARNING =
    'No añadir hidrogel ni polímero hidratado al sustrato: al secarse forma una costra dura impenetrable que impide la emergencia.';

const normalizeText = (value) =>
    String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

export const normalizeMarkerCode = (raw) => {
    const cleaned = String(raw || '').trim().toUpperCase();
    return cleaned || null;
};

const CONTROL_KEYWORDS = ['control', 'testigo', 'sin tratamiento', 'ninguno', 'natural'];

export const inferMarkerTreatmentCode = (seed) => {
    const normalized = normalizeText(seed?.treatment);
    if (!normalized || normalized === 'no') return 'C';
    const isControl = CONTROL_KEYWORDS.some((keyword) => normalized.includes(keyword));
    return isControl ? 'C' : 'P';
};

export const generateNextMarkerCode = (
    existingLogs = [],
    { treatmentCode = 'P', date = new Date() } = {}
) => {
    const validDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
    const yy = String(validDate.getFullYear()).slice(-2);
    const mm = String(validDate.getMonth() + 1).padStart(2, '0');
    const cleanType = normalizeMarkerCode(treatmentCode);
    const t = cleanType ? cleanType.slice(0, 1) : 'P';
    const prefix = `${yy}-${mm}-${t}-`;
    const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`^${escapedPrefix}(\\d+)$`, 'i');

    const maxNumber = (existingLogs || []).reduce((max, log) => {
        const code = normalizeMarkerCode(log?.markerCode);
        if (!code) return max;
        const match = code.match(pattern);
        if (!match) return max;
        const parsed = parseInt(match[1], 10);
        return Number.isFinite(parsed) && parsed > max ? parsed : max;
    }, 0);

    return `${prefix}${String(maxNumber + 1).padStart(3, '0')}`;
};

export const resolveSeedProtocolGuidance = (seed) => {
    if (!seed) return null;

    let protocol = seed.protocolId
        ? SEED_PROTOCOLS_CATALOG.find((p) => p.id === seed.protocolId)
        : null;

    if (!protocol && seed.species) {
        const normalizedSpecies = normalizeText(seed.species);
        if (normalizedSpecies.length >= 3) {
            protocol = SEED_PROTOCOLS_CATALOG.find((p) => {
                const candidates = [p.scientificName, p.commonName, ...(p.keywords || [])]
                    .map(normalizeText)
                    .filter((term) => term.length >= 4);
                return candidates.some(
                    (term) =>
                        normalizedSpecies === term ||
                        normalizedSpecies.includes(term) ||
                        term.includes(normalizedSpecies)
                );
            }) || null;
        }
    }

    if (!protocol) return null;

    return {
        protocolId: protocol.id,
        commonName: protocol.commonName,
        scientificName: protocol.scientificName,
        sowingDepthCm: protocol.sowingDepthCm || null,
        sunlightPreference: protocol.sunlightPreference || null,
        sunlightInfo: protocol.sunlightPreference
            ? getSunlightInfo(protocol.sunlightPreference)
            : null,
        cotyledonIdTip: protocol.cotyledonIdTip || null
    };
};
