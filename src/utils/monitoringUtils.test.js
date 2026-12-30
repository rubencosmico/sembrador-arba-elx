import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    calculateDistanceMeters,
    formatDistanceMeters,
    calculateBearingCardinal,
    computeMonitoringStats,
    computeSemillistasMetrics,
    getNextCheckupPhase,
    extractInheritedCheckupDefaults,
    fetchPostSowingRainfall
} from './monitoringUtils';

describe('monitoringUtils', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('calculates Haversine distance and cardinal bearing accurately', () => {
        const dSame = calculateDistanceMeters(38.2661, -0.6865, 38.2661, -0.6865);
        expect(dSame).toBe(0);

        const dNorth = calculateDistanceMeters(38.2661, -0.6865, 38.26619, -0.6865);
        expect(dNorth).toBeGreaterThan(9.5);
        expect(dNorth).toBeLessThan(10.5);
        expect(calculateBearingCardinal(38.2661, -0.6865, 38.26619, -0.6865)).toBe('N');
        expect(calculateBearingCardinal(38.2661, -0.6865, 38.2661, -0.6864)).toBe('E');

        expect(formatDistanceMeters(0.42)).toBe('42 cm');
        expect(formatDistanceMeters(12.34)).toBe('12.3 m');
        expect(formatDistanceMeters(250)).toBe('250 m');
        expect(formatDistanceMeters(1450)).toBe('1.45 km');
    });

    it('computes survival statistics and breakdowns by microsite, orientation and treatment', () => {
        const seeds = [
            { id: 's1', species: 'Ceratonia siliqua', treatment: 'Escarificación térmica' },
            { id: 's2', species: 'Pinus halepensis', treatment: '' }
        ];
        const logs = [
            {
                id: 'l1',
                seedId: 's1',
                seedName: 'Ceratonia siliqua',
                microsite: 'Nodriza Viva',
                orientation: 'Norte',
                lastCheckupStatus: 'alive',
                lastSurvivingCount: 2
            },
            {
                id: 'l2',
                seedId: 's1',
                seedName: 'Ceratonia siliqua',
                microsite: 'Nodriza Viva',
                orientation: 'Norte',
                lastCheckupStatus: 'dead'
            },
            {
                id: 'l3',
                seedId: 's2',
                seedName: 'Pinus halepensis',
                microsite: 'Alcorque',
                orientation: 'Sur',
                lastCheckupStatus: null
            }
        ];

        const stats = computeMonitoringStats(logs, seeds);
        expect(stats.totalLogs).toBe(3);
        expect(stats.reviewedLogs).toBe(2);
        expect(stats.reviewCoveragePct).toBe(67);
        expect(stats.aliveLogs).toBe(1);
        expect(stats.deadLogs).toBe(1);
        expect(stats.survivalRatePct).toBe(50);
        expect(stats.totalSurvivingSeedlings).toBe(2);

        const nodriza = stats.byMicrosite.find((m) => m.label === 'Nodriza Viva');
        expect(nodriza).toEqual({
            label: 'Nodriza Viva',
            total: 2,
            reviewed: 2,
            alive: 1,
            survivalPct: 50
        });
    });

    it('aggregates post-sowing rainfall and temperature from Open-Meteo archive API', async () => {
        const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
            ok: true,
            json: async () => ({
                daily: {
                    precipitation_sum: [0, 12.4, 0.3, 8.1],
                    temperature_2m_max: [18.2, 16.5, 21.4, 19.0]
                }
            })
        });

        const res = await fetchPostSowingRainfall({
            lat: 38.2661,
            lng: -0.6865,
            startDateIso: '2026-01-01',
            endDateIso: '2026-01-04'
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(res).toEqual({
            totalRainMm: 20.8,
            rainyDays: 2,
            maxTempC: 21.4,
            startDateIso: '2026-01-01',
            endDateIso: '2026-01-04'
        });
    });

    it('computes Semillistas T1 emergence, Supervivencia 1, Supervivencia 2 and Quercus flow without T1', () => {
        const logs = [
            { id: 'l-pine', seedName: 'Pinus halepensis', holeCount: 1, quantity: '4' },
            { id: 'l-quercus', seedName: 'Quercus ilex', holeCount: 2, quantity: '1' }
        ];
        const checkups = [
            { id: 'c1', logId: 'l-pine', phase: 'T1', status: 'alive', survivingCount: 2, sunlightSpringPct: 75, weedCompetition: 1, timestamp: { seconds: 100 } },
            { id: 'c2', logId: 'l-pine', phase: 'T2', status: 'alive', survivingCount: 1, deadCount: 1, timestamp: { seconds: 200 } },
            { id: 'c3', logId: 'l-quercus', phase: 'T2', status: 'alive', survivingCount: 1, halfAliveCount: 1, deadCount: 0, timestamp: { seconds: 300 } }
        ];

        const metrics = computeSemillistasMetrics(logs, checkups);
        expect(metrics.totalT1SownSeeds).toBe(6);
        expect(metrics.totalT1Emerged).toBe(4);
        expect(metrics.emergenceSeedPct).toBe(67);
        expect(metrics.emergenceHolePct).toBe(100);
        expect(metrics.quercusEstimatedLogs).toBe(1);
        expect(metrics.totalT2Alive).toBe(2);
        expect(metrics.totalT2HalfAlive).toBe(1);
        expect(metrics.survival1Pct).toBe(33);
        expect(metrics.s2BaselineCount).toBe(4);
        expect(metrics.s2AliveCount).toBe(2);
        expect(metrics.survival2Pct).toBe(50);

        const fullStats = computeMonitoringStats(logs, [], checkups);
        expect(fullStats.semillistas.survival2Pct).toBe(50);
    });

    it('excludes baseline_census logs from Semillistas emergence/survival metrics while counting them as alive in monitoring stats', () => {
        const logs = [
            {
                id: 'c-1',
                seedName: 'Algarrobo',
                holeCount: 1,
                quantity: '1',
                recordOrigin: 'baseline_census',
                materialType: 'sapling',
                lastCheckupStatus: 'alive',
                lastSurvivingCount: 1
            },
            {
                id: 's-1',
                seedName: 'Retama',
                holeCount: 1,
                quantity: '4',
                lastCheckupStatus: 'alive',
                lastSurvivingCount: 2
            }
        ];
        const checkups = [
            { id: 'chk-c1', logId: 'c-1', phase: 'T1', status: 'alive', survivingCount: 1, timestamp: { seconds: 100 } },
            { id: 'chk-s1', logId: 's-1', phase: 'T1', status: 'alive', survivingCount: 2, timestamp: { seconds: 100 } }
        ];

        const stats = computeMonitoringStats(logs, [], checkups);
        expect(stats.aliveLogs).toBe(2);
        expect(stats.totalSurvivingSeedlings).toBe(3);
        expect(stats.semillistas.t1EvaluatedLogs).toBe(1);
        expect(stats.semillistas.totalT1SownSeeds).toBe(4);
        expect(stats.semillistas.totalT1Emerged).toBe(2);
    });

    it('suggests next checkup phase and extracts inherited sunlight & weed defaults', () => {
        expect(getNextCheckupPhase([])).toBe('T1');
        const prev = [
            { phase: 'T1', sunlightSpringPct: 75, weedCompetition: 2, timestamp: { seconds: 100 } },
            { phase: 'T2', sunlightSummerPct: 50, weedCompetition: 1, timestamp: { seconds: 200 } }
        ];
        expect(getNextCheckupPhase(prev)).toBe('T3');
        expect(extractInheritedCheckupDefaults(prev)).toEqual({
            sunlightSpringPct: 75,
            sunlightSummerPct: 50,
            weedCompetition: 1,
            inheritedFromPhase: 'T2'
        });
    });
});

