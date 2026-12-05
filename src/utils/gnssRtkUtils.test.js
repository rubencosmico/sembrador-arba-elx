import { describe, expect, it } from 'vitest';
import {
    classifyGnssQuality,
    computeRelativeOffsetMeters,
    computeWeightedGnssAverage,
    GNSS_SOURCES
} from './gnssRtkUtils';

describe('gnssRtkUtils', () => {
    it('classifies RTK FIX (< 5 cm), submeter float, good smartphone GPS and coarse fixes', () => {
        expect(classifyGnssQuality(0.02)).toEqual({
            tier: 'rtk_fix',
            label: 'RTK FIX (< 5 cm)',
            isRtkFix: true,
            isSubmeter: true,
            gnssSource: GNSS_SOURCES.RTK_EXTERNAL,
            badgeTone: 'emerald'
        });

        expect(classifyGnssQuality(0.45).tier).toBe('submeter');
        expect(classifyGnssQuality(0.45).isRtkFix).toBe(false);
        expect(classifyGnssQuality(3.5)).toMatchObject({
            tier: 'standard_good',
            gnssSource: GNSS_SOURCES.SMARTPHONE
        });
        expect(classifyGnssQuality(12)).toMatchObject({
            tier: 'coarse',
            isSubmeter: false
        });
        expect(classifyGnssQuality(null).tier).toBe('unknown');
    });

    it('computes inverse-variance weighted average over multiple GNSS samples', () => {
        const avg = computeWeightedGnssAverage([
            { lat: 38.260000, lng: -0.700000, acc: 0.02 },
            { lat: 38.260000, lng: -0.700000, acc: 0.02 },
            { lat: 38.260000, lng: -0.700000, acc: 0.02 },
            { lat: 38.260000, lng: -0.700000, acc: 0.02 },
            { lat: 38.260100, lng: -0.700100, acc: 2.0 }
        ]);

        expect(avg).not.toBeNull();
        expect(avg.sampleCount).toBe(5);
        expect(avg.lat).toBeCloseTo(38.26, 6);
        expect(avg.lng).toBeCloseTo(-0.7, 6);
        expect(avg.acc).toBeLessThan(0.02);
        expect(avg.gnssSource).toBe(GNSS_SOURCES.RTK_EXTERNAL);
        expect(computeWeightedGnssAverage([])).toBeNull();
    });

    it('computes centimetric relative offset and < 1m bullseye flags for QField stakeout', () => {
        const origin = { lat: 38.260000, lng: -0.700000 };
        const north60cm = { lat: 38.2600054, lng: -0.700000 };
        const offset = computeRelativeOffsetMeters(origin, north60cm);

        expect(offset).not.toBeNull();
        expect(offset.inBullseye).toBe(true);
        expect(offset.onTargetCm).toBe(false);
        expect(offset.dyMeters).toBeCloseTo(0.6, 1);
        expect(Math.abs(offset.dxMeters)).toBeLessThan(0.05);
        expect(offset.bearingCardinal).toBe('N');
    });
});
