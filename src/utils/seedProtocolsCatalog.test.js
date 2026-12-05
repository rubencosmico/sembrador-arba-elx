import { describe, it, expect } from 'vitest';
import {
    SEED_PROTOCOLS_CATALOG,
    SUNLIGHT_PREFERENCES,
    getSunlightInfo,
    mergeProtocolsWithCommunity,
    computeProtocolFieldStats
} from './seedProtocolsCatalog';

describe('seedProtocolsCatalog', () => {
    it('contains 19 complete built-in species protocols with unique IDs and common names', () => {
        expect(SEED_PROTOCOLS_CATALOG).toHaveLength(19);

        const ids = new Set(SEED_PROTOCOLS_CATALOG.map((p) => p.id));
        const commonNames = new Set(SEED_PROTOCOLS_CATALOG.map((p) => p.commonName));

        expect(ids.size).toBe(19);
        expect(commonNames.size).toBe(19);

        SEED_PROTOCOLS_CATALOG.forEach((proto) => {
            expect(proto.isBuiltIn).toBe(true);
            expect(proto.scientificName).toBeTruthy();
            expect(proto.sowingDepthCm).toBeTruthy();
            expect(proto.cotyledonIdTip).toBeTruthy();
            expect(['epigea', 'hipogea']).toContain(proto.germinationType);
            expect(getSunlightInfo(proto.sunlightPreference)).not.toBeNull();
        });

        expect(SUNLIGHT_PREFERENCES).toHaveLength(3);
    });

    it('includes corrected Semillistas laboratory and field parameters', () => {
        const byId = new Map(SEED_PROTOCOLS_CATALOG.map((p) => [p.id, p]));

        const rhamnusLycioides = byId.get('proto-rhamnus-lycioides');
        expect(rhamnusLycioides.hydrationHours).toBe(10);
        expect(rhamnusLycioides.stratification).toContain('NO requiere estratificación fría');

        const tetraclinis = byId.get('proto-tetraclinis-articulata');
        expect(tetraclinis.cotyledonIdTip).toContain('5 acículas');
        expect(tetraclinis.storageLongevityMonths).toBe(18);

        const quercusIlex = byId.get('proto-quercus-ilex');
        expect(quercusIlex.germinationType).toBe('hipogea');
        expect(quercusIlex.sowingDepthCm).toContain('horizontal');

        const retama = byId.get('proto-retama-sphaerocarpa');
        expect(retama.status).toBe('verified');
        expect(retama.referenceMaxSurvivalPct).toBe(80);

        const albaida = byId.get('proto-anthyllis-cytisoides');
        expect(albaida.status).toBe('community');
        expect(albaida.isBuiltIn).toBe(true);
    });

    it('merges community protocols ordering verified entries before community entries and computes field stats', () => {
        const merged = mergeProtocolsWithCommunity([
            {
                id: 'comm-custom-1',
                commonName: 'Aulaga',
                scientificName: 'Ulex parviflorus',
                dormancyType: 'physical',
                status: 'community'
            }
        ]);

        const firstCommunityIdx = merged.findIndex((p) => p.status !== 'verified');
        const lastVerifiedIdx = merged.map((p) => p.status === 'verified').lastIndexOf(true);
        expect(firstCommunityIdx).toBeGreaterThan(lastVerifiedIdx);

        const stats = computeProtocolFieldStats(
            merged,
            [{ id: 'seed-1', species: 'Retama', protocolId: 'proto-retama-sphaerocarpa' }],
            [
                { id: 'l1', seedId: 'seed-1', seedName: 'Retama', lastCheckupStatus: 'alive' },
                { id: 'l2', seedId: 'seed-1', seedName: 'Retama', lastCheckupStatus: 'dead' }
            ]
        );

        expect(stats['proto-retama-sphaerocarpa']).toEqual({
            lotCount: 1,
            totalSownLogs: 2,
            reviewedLogs: 2,
            aliveLogs: 1,
            empiricalSuccessRate: 50
        });
    });
});
