import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    computeHourlyHydricBalance,
    parseMeteoCsv,
    fetchHourlyHydricBalance
} from './hydricBalanceUtils';

describe('hydricBalanceUtils', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('caps torrential hourly runoff by soil texture (9 / 5 / 2 L/h) and computes depth in cm', () => {
        const times = ['2026-11-10T10:00'];
        const precip = [80];

        const arenoso = computeHourlyHydricBalance({
            hourlyTimes: times,
            hourlyPrecipMm: precip,
            soilTexture: 'arenoso',
            altitudeMeters: 150,
            referenceDate: '2026-11-11T12:00:00Z'
        });
        expect(arenoso.effectiveRainMm).toBe(9);
        expect(arenoso.runoffLossMm).toBe(71);
        expect(arenoso.estimatedDepthCm).toBe(9);

        const francoarenoso = computeHourlyHydricBalance({
            hourlyTimes: times,
            hourlyPrecipMm: precip,
            soilTexture: 'francoarenoso',
            altitudeMeters: 150,
            referenceDate: '2026-11-11T12:00:00Z'
        });
        expect(francoarenoso.effectiveRainMm).toBe(5);
        expect(francoarenoso.estimatedDepthCm).toBe(3.8);

        const arcilloso = computeHourlyHydricBalance({
            hourlyTimes: times,
            hourlyPrecipMm: precip,
            soilTexture: 'francoarcilloso',
            altitudeMeters: 150,
            referenceDate: '2026-11-11T12:00:00Z'
        });
        expect(arcilloso.effectiveRainMm).toBe(2);
        expect(arcilloso.estimatedDepthCm).toBe(0.8);
    });

    it('excludes September low-altitude rain and light showers (< 5 mm/day)', () => {
        const res = computeHourlyHydricBalance({
            hourlyTimes: [
                '2026-09-18T10:00',
                '2026-10-05T09:00',
                '2026-10-05T10:00',
                '2026-11-10T08:00',
                '2026-11-10T09:00'
            ],
            hourlyPrecipMm: [35, 2, 2.2, 8, 9],
            soilTexture: 'arenoso',
            altitudeMeters: 150,
            referenceDate: '2026-11-11T12:00:00Z'
        });

        expect(res.septemberIgnoredMm).toBe(35);
        expect(res.lightRainIgnoredMm).toBe(4.2);
        expect(res.effectiveRainMm).toBe(17);
        expect(res.flags.septemberWarning).toBe(true);
    });

    it('computes Botón Rojo green, amber drying countdown, and probe calibration override', () => {
        const hours = [
            '2026-11-10T06:00',
            '2026-11-10T07:00',
            '2026-11-10T08:00',
            '2026-11-10T09:00',
            '2026-11-10T10:00',
            '2026-11-10T11:00'
        ];
        const mm = [8, 8, 8, 8, 8, 8]; // 48 mm efectivos -> 48 cm en arenoso

        const green = computeHourlyHydricBalance({
            hourlyTimes: hours,
            hourlyPrecipMm: mm,
            soilTexture: 'arenoso',
            altitudeMeters: 150,
            referenceDate: '2026-11-12T12:00:00Z'
        });
        expect(green.calibratedDepthCm).toBe(48);
        expect(green.daysSinceLastEffectiveRain).toBe(2);
        expect(green.redButton.status).toBe('green');
        expect(green.redButton.orthodoxReady).toBe(true);
        expect(green.redButton.quercusReady).toBe(false);

        const drying = computeHourlyHydricBalance({
            hourlyTimes: hours,
            hourlyPrecipMm: mm,
            soilTexture: 'arenoso',
            altitudeMeters: 150,
            referenceDate: '2026-11-15T12:00:00Z' // +5 días -> desecación superficial
        });
        expect(drying.flags.sandyDryingAlert).toBe(true);
        expect(drying.redButton.status).toBe('amber');
        expect(drying.redButton.recommendation).toMatch(/sustrato húmedo|semilla seca/i);

        const calibrated = computeHourlyHydricBalance({
            hourlyTimes: ['2026-11-10T06:00'],
            hourlyPrecipMm: [8],
            soilTexture: 'arenoso',
            altitudeMeters: 150,
            soilProbes: [{ id: 'p1', date: '2026-11-10', wetDepthCm: 85, surfaceState: 'humedo' }],
            referenceDate: '2026-11-11T12:00:00Z'
        });
        expect(calibrated.flags.calibratedByProbe).toBe(true);
        expect(calibrated.calibratedDepthCm).toBe(85);
        expect(calibrated.redButton.status).toBe('green');
        expect(calibrated.redButton.quercusReady).toBe(true);
    });

    it('parses MeteoElx semicolon CSV with decimal commas and fetches hourly archive', async () => {
        const csv = [
            'Fecha;Lluvia_mm;Temp_C',
            '10/11/2026 08:00;9,5;14,2',
            '10/11/2026 09:00;12,0;14,8'
        ].join('\n');

        const parsed = parseMeteoCsv(csv);
        expect(parsed.hourlyTimes).toEqual(['2026-11-10T08:00', '2026-11-10T09:00']);
        expect(parsed.hourlyPrecipMm).toEqual([9.5, 12]);

        vi.spyOn(globalThis, 'fetch').mockResolvedValue({
            ok: true,
            json: async () => ({
                hourly: {
                    time: parsed.hourlyTimes,
                    precipitation: parsed.hourlyPrecipMm,
                    temperature_2m: parsed.hourlyTempC
                }
            })
        });

        const res = await fetchHourlyHydricBalance({
            lat: 38.2661,
            lng: -0.6865,
            startDateIso: '2026-11-01',
            endDateIso: '2026-11-10',
            soilTexture: 'arenoso',
            altitudeMeters: 150,
            referenceDate: '2026-11-11T12:00:00Z'
        });

        expect(res.rawRainMm).toBe(21.5);
        expect(res.effectiveRainMm).toBe(18);
        expect(res.runoffLossMm).toBe(3.5);
    });
});
