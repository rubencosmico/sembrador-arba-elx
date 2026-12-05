import { describe, it, expect } from 'vitest';
import {
    calculateMoistureContent,
    evaluateMicrowaveCycles,
    estimateAcornRehydration
} from './seedLabCalculators';

describe('seedLabCalculators', () => {
    it('computes FW vs DW moisture content and enforces scale minimum sample weight', () => {
        const fw = calculateMoistureContent({
            wetWeightG: 25,
            dryWeightG: 15,
            basis: 'fw',
            scalePrecisionG: 0.01
        });
        expect(fw.mcPct).toBe(40);
        expect(fw.waterWeightG).toBe(10);
        expect(fw.minSampleG).toBe(20);
        expect(fw.sampleWeightValid).toBe(true);

        const underweight = calculateMoistureContent({
            wetWeightG: 5,
            dryWeightG: 4,
            basis: 'fw',
            scalePrecisionG: 0.01
        });
        expect(underweight.sampleWeightValid).toBe(false);

        const analytical = calculateMoistureContent({
            wetWeightG: 0.5,
            dryWeightG: 0.4,
            basis: 'dw',
            scalePrecisionG: 0.0001
        });
        expect(analytical.mcPct).toBe(25);
        expect(analytical.sampleWeightValid).toBe(true);
    });

    it('evaluates Microwave 2026 constant weight and estimates remaining drying hours', () => {
        const ongoing = evaluateMicrowaveCycles({
            initialWetG: 50,
            cycleWeightsG: [32.5, 29.0, 28.0],
            targetMcFw: 40,
            witnessRatePctPerHour: 0.06
        });
        expect(ongoing.isConstantWeight).toBe(false);
        expect(ongoing.lastDeltaG).toBe(1);
        expect(ongoing.currentMcFwPct).toBe(44);
        expect(ongoing.estimatedDryingHours).toBe(66.7);

        const constant = evaluateMicrowaveCycles({
            initialWetG: 50,
            cycleWeightsG: [32.5, 28.04, 28.0],
            targetMcFw: 40
        });
        expect(constant.isConstantWeight).toBe(true);
        expect(constant.lastDeltaG).toBe(0.04);
    });

    it('estimates Quercus acorn rehydration days at 4C and 20C with lethal <40% warning', () => {
        const cold = estimateAcornRehydration({ currentMcFw: 41, targetMcFw: 44, tempC: 4 });
        expect(cold.ratePctPerDay).toBe(0.15);
        expect(cold.deficitPct).toBe(3);
        expect(cold.daysNeeded).toBe(20);
        expect(cold.isLethalRisk).toBe(false);

        const warmLethal = estimateAcornRehydration({ currentMcFw: 38, targetMcFw: 44, tempC: 20 });
        expect(warmLethal.ratePctPerDay).toBe(0.3);
        expect(warmLethal.deficitPct).toBe(6);
        expect(warmLethal.daysNeeded).toBe(20);
        expect(warmLethal.isLethalRisk).toBe(true);
    });
});
