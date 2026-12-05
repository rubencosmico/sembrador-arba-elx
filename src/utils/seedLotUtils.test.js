import { describe, it, expect } from 'vitest';
import { estimateSeedsFromWeights, evaluateSeedLotAlerts } from './seedLotUtils';

describe('seedLotUtils', () => {
    it('estimates total seed count from total weight and 50-seed sample weight', () => {
        expect(estimateSeedsFromWeights(250, 12.5)).toBe(1000);
        expect(estimateSeedsFromWeights(0, 12.5)).toBeNull();
        expect(estimateSeedsFromWeights(250, 0)).toBeNull();
        expect(estimateSeedsFromWeights(null, 5)).toBeNull();
    });

    it('detects priming expiration at 60–90 d and > 90 d', () => {
        const now = new Date('2026-12-05T12:00:00Z');

        const freshAlerts = evaluateSeedLotAlerts(
            { species: 'Retama sphaerocarpa', primingDate: '2026-11-20' },
            { now }
        );
        expect(freshAlerts).toEqual([]);

        const warnAlerts = evaluateSeedLotAlerts(
            { species: 'Retama sphaerocarpa', primingDate: '2026-10-01' },
            { now }
        );
        expect(warnAlerts.some((a) => a.id === 'priming-expiring' && a.severity === 'warning')).toBe(true);

        const dangerAlerts = evaluateSeedLotAlerts(
            { species: 'Retama sphaerocarpa', primingDate: '2026-08-15' },
            { now }
        );
        expect(dangerAlerts.some((a) => a.id === 'priming-expired' && a.severity === 'danger')).toBe(true);
    });

    it('detects Quercus moisture threshold, storage longevity and EURENI thermal shock alerts', () => {
        const now = new Date('2026-12-05T12:00:00Z');

        const quercusAlerts = evaluateSeedLotAlerts(
            {
                species: 'Quercus ilex',
                harvestDate: '2026-10-20',
                containerType: 'caja_hermetica',
                storageMoisturePctFW: 38.5,
                motherTreeCount: 15
            },
            { now }
        );
        expect(quercusAlerts.some((a) => a.id === 'quercus-lethal-moisture' && a.severity === 'danger')).toBe(true);
        expect(quercusAlerts.some((a) => a.id === 'recheck-quercus-moisture')).toBe(true);
        expect(quercusAlerts.some((a) => a.id === 'genetic-pool-low')).toBe(true);

        const lentiscusShock = evaluateSeedLotAlerts(
            {
                species: 'Pistacia lentiscus',
                lotType: 'pregerminated',
                pregerminationTempC: 20,
                harvestDate: '2025-10-01'
            },
            { now }
        );
        expect(lentiscusShock.some((a) => a.id === 'thermal-shock-eureni')).toBe(true);
        expect(lentiscusShock.some((a) => a.id === 'storage-lentiscus')).toBe(true);
    });
});
