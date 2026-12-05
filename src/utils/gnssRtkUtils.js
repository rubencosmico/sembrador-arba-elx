import {
    calculateBearingCardinal,
    calculateDistanceMeters,
    formatDistanceMeters
} from './monitoringUtils';

export const RTK_FIX_THRESHOLD_M = 0.05;
export const DGPS_FLOAT_THRESHOLD_M = 1.0;
export const STAKEOUT_TARGET_RADIUS_M = 1.0;

export const GNSS_SOURCES = {
    SMARTPHONE: 'smartphone',
    RTK_EXTERNAL: 'rtk_external'
};

export const MARKER_TYPE_OPTIONS = [
    { id: 'estaca_madera_metal', label: 'Estaca madera/metal + QR (estándar)' },
    { id: 'cono_biodegradable', label: 'Cono biodegradable (Solanyl / bagazo)' },
    { id: 'biomarker_nfc', label: 'BioMarker biodegradable + chip NFC' },
    { id: 'piedra_baliza_natural', label: 'Baliza natural (piedra / tocón)' }
];

export const MARKER_PLACEMENT_OPTIONS = [
    { id: 'at_hole', label: 'Junto al hoyo (0 cm)' },
    { id: 'north_50cm', label: 'Desplazada +50 cm Norte (anti-escarda)' },
    { id: 'south_50cm', label: 'Desplazada +50 cm Sur' }
];

export const classifyGnssQuality = (accuracyMeters, gnssSourceHint = null) => {
    const acc = Number(accuracyMeters);
    if (!Number.isFinite(acc) || acc <= 0) {
        return {
            tier: 'unknown',
            label: 'Sin fijar',
            isRtkFix: false,
            isSubmeter: false,
            gnssSource: GNSS_SOURCES.SMARTPHONE,
            badgeTone: 'slate'
        };
    }

    if (acc <= RTK_FIX_THRESHOLD_M) {
        return {
            tier: 'rtk_fix',
            label: 'RTK FIX (< 5 cm)',
            isRtkFix: true,
            isSubmeter: true,
            gnssSource: GNSS_SOURCES.RTK_EXTERNAL,
            badgeTone: 'emerald'
        };
    }

    if (acc <= DGPS_FLOAT_THRESHOLD_M) {
        return {
            tier: 'submeter',
            label: 'Submétrico (< 1 m)',
            isRtkFix: false,
            isSubmeter: true,
            gnssSource: gnssSourceHint || GNSS_SOURCES.RTK_EXTERNAL,
            badgeTone: 'cyan'
        };
    }

    if (acc <= 5.0) {
        return {
            tier: 'standard_good',
            label: 'GPS Móvil Bueno',
            isRtkFix: false,
            isSubmeter: false,
            gnssSource: gnssSourceHint || GNSS_SOURCES.SMARTPHONE,
            badgeTone: 'blue'
        };
    }

    return {
        tier: 'coarse',
        label: 'GPS Móvil Impreciso',
        isRtkFix: false,
        isSubmeter: false,
        gnssSource: gnssSourceHint || GNSS_SOURCES.SMARTPHONE,
        badgeTone: 'amber'
    };
};

export const computeWeightedGnssAverage = (samples = []) => {
    const valid = (samples || []).filter((s) => (
        s
        && Number.isFinite(Number(s.lat))
        && Number.isFinite(Number(s.lng))
        && Number.isFinite(Number(s.acc))
        && Number(s.acc) > 0
    ));

    if (valid.length === 0) return null;

    let sumW = 0;
    let sumLat = 0;
    let sumLng = 0;
    let minAcc = Infinity;
    let maxAcc = 0;

    valid.forEach((sample) => {
        const lat = Number(sample.lat);
        const lng = Number(sample.lng);
        const acc = Number(sample.acc);
        const clampedAcc = Math.max(acc, 0.005);
        const weight = 1 / (clampedAcc * clampedAcc);
        sumW += weight;
        sumLat += lat * weight;
        sumLng += lng * weight;
        if (acc < minAcc) minAcc = acc;
        if (acc > maxAcc) maxAcc = acc;
    });

    const avgLat = sumLat / sumW;
    const avgLng = sumLng / sumW;
    const stdErrAcc = Math.max(0.005, Math.round((1 / Math.sqrt(sumW)) * 1000) / 1000);
    const quality = classifyGnssQuality(stdErrAcc);

    return {
        lat: avgLat,
        lng: avgLng,
        acc: stdErrAcc,
        sampleCount: valid.length,
        minAcc,
        maxAcc,
        gnssSource: quality.gnssSource
    };
};

export const computeRelativeOffsetMeters = (currentLocation, targetLocation) => {
    if (
        typeof currentLocation?.lat !== 'number' || typeof currentLocation?.lng !== 'number' ||
        typeof targetLocation?.lat !== 'number' || typeof targetLocation?.lng !== 'number'
    ) {
        return null;
    }

    const distanceMeters = calculateDistanceMeters(
        currentLocation.lat,
        currentLocation.lng,
        targetLocation.lat,
        targetLocation.lng
    );
    if (distanceMeters === null) return null;

    const midLatRad = (((currentLocation.lat + targetLocation.lat) / 2) * Math.PI) / 180;
    const dyMeters = (targetLocation.lat - currentLocation.lat) * 111320;
    const dxMeters = (targetLocation.lng - currentLocation.lng) * 111320 * Math.cos(midLatRad);

    return {
        distanceMeters,
        formattedDistance: formatDistanceMeters(distanceMeters),
        bearingCardinal: calculateBearingCardinal(
            currentLocation.lat,
            currentLocation.lng,
            targetLocation.lat,
            targetLocation.lng
        ),
        dxMeters,
        dyMeters,
        inBullseye: distanceMeters <= STAKEOUT_TARGET_RADIUS_M,
        onTargetCm: distanceMeters <= 0.25
    };
};
