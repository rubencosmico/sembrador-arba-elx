import { describe, it, expect } from 'vitest';
import {
    normalizeMarkerCode,
    inferMarkerTreatmentCode,
    generateNextMarkerCode,
    resolveSeedProtocolGuidance
} from './sowingUtils';

describe('sowingUtils', () => {
    it('normalizes marker codes by trimming and uppercasing', () => {
        expect(normalizeMarkerCode('  26-12-p-007 ')).toBe('26-12-P-007');
        expect(normalizeMarkerCode('   ')).toBeNull();
        expect(normalizeMarkerCode(null)).toBeNull();
    });

    it('infers C for control or untreated lots and P for primed/treated lots', () => {
        expect(inferMarkerTreatmentCode(null)).toBe('C');
        expect(inferMarkerTreatmentCode({ treatment: '' })).toBe('C');
        expect(inferMarkerTreatmentCode({ treatment: 'Sin tratamiento (Testigo)' })).toBe('C');
        expect(inferMarkerTreatmentCode({ treatment: 'No' })).toBe('C');
        expect(inferMarkerTreatmentCode({ treatment: 'Hidropriming 48h + Micorrizas' })).toBe('P');
        expect(inferMarkerTreatmentCode({ treatment: 'Escaldado 150 ml/30 sem.' })).toBe('P');
    });

    it('generates sequential AA-MM-T-NNN marker codes ignoring unrelated prefixes', () => {
        const fixedDate = new Date('2026-12-05T10:00:00Z');

        expect(generateNextMarkerCode([], { treatmentCode: 'P', date: fixedDate })).toBe('26-12-P-001');

        const existingLogs = [
            { markerCode: '26-12-P-002' },
            { markerCode: '26-12-p-014' },
            { markerCode: '26-12-C-099' },
            { markerCode: '26-11-P-200' },
            { markerCode: null }
        ];

        expect(generateNextMarkerCode(existingLogs, { treatmentCode: 'P', date: fixedDate })).toBe('26-12-P-015');
        expect(generateNextMarkerCode(existingLogs, { treatmentCode: 'C', date: fixedDate })).toBe('26-12-C-100');
    });

    it('resolves sowing depth and sunlight guidance by protocolId, scientificName or commonName', () => {
        const byProtocolId = resolveSeedProtocolGuidance({
            species: 'Lote personalizado',
            protocolId: 'proto-rhamnus-alaternus'
        });
        expect(byProtocolId?.scientificName).toBe('Rhamnus alaternus');
        expect(byProtocolId?.sowingDepthCm).toBe('Máx. 0,5–1 cm');
        expect(byProtocolId?.sunlightInfo?.shortLabel).toBeTruthy();

        const byScientific = resolveSeedProtocolGuidance({ species: 'Quercus ilex' });
        expect(byScientific?.protocolId).toBe('proto-quercus-ilex');
        expect(byScientific?.sowingDepthCm).toContain('3–4 cm');

        const byCommon = resolveSeedProtocolGuidance({ species: 'Algarrobo' });
        expect(byCommon?.protocolId).toBe('proto-ceratonia-siliqua');
        expect(byCommon?.sowingDepthCm).toBe('2–3 cm');

        expect(resolveSeedProtocolGuidance({ species: 'Especie Inventada' })).toBeNull();
    });
});
