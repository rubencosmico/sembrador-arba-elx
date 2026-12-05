import { describe, it, expect } from 'vitest';
import {
    classifyExperimentArm,
    computeExperimentProgress,
    computeFundingEvidenceMetrics
} from './experimentAndFundingUtils';

describe('experimentAndFundingUtils', () => {
    it('classifies control vs treated arms from lotType, markerCode or seed treatment', () => {
        expect(classifyExperimentArm({ markerCode: '26-12-C-001' }, { id: 's1', lotType: 'hydropriming' })).toBe('control');
        expect(classifyExperimentArm({ markerCode: '26-12-P-002' }, { id: 's2', lotType: 'control' })).toBe('control');
        expect(classifyExperimentArm({ markerCode: '26-12-P-003' }, { id: 's3' })).toBe('treated');
        expect(classifyExperimentArm({}, { id: 's4', treatment: 'Testigo sin tratar' })).toBe('control');
    });

    it('tracks N>=50 sample progress separately per species and arm', () => {
        const seeds = [
            { id: 's-ctrl', species: 'Retama sphaerocarpa', lotType: 'control' },
            { id: 's-hp', species: 'Retama sphaerocarpa', lotType: 'hydropriming' },
            { id: 's-tet', species: 'Tetraclinis articulata', lotType: 'hydropriming' }
        ];
        const logs = [
            { seedId: 's-ctrl', seedName: 'Retama sphaerocarpa', holeCount: 52 },
            { seedId: 's-hp', seedName: 'Retama sphaerocarpa', holeCount: 50 },
            { seedId: 's-tet', seedName: 'Tetraclinis articulata', holeCount: 15 }
        ];

        const progress = computeExperimentProgress(logs, seeds, { targetN: 50 });
        expect(progress.readySpeciesCount).toBe(1);
        expect(progress.totalSpeciesCount).toBe(2);

        const retama = progress.rows.find((r) => r.species === 'Retama sphaerocarpa');
        expect(retama.pairReady).toBe(true);
        const tetraclinis = progress.rows.find((r) => r.species === 'Tetraclinis articulata');
        expect(tetraclinis.pairReady).toBe(false);
    });

    it('computes grant funding KPIs (cost/hole, cost/established, geo-photos and volunteer hours)', () => {
        const campaign = {
            landTenure: 'public',
            agreementRef: 'CONV-ELX-2026',
            volunteerCount: 12,
            volunteerHours: 48,
            areaHa: 2.5,
            totalBudgetEur: 1200
        };
        const logs = [
            {
                holeCount: 10,
                location: { lat: 38.26, lng: -0.68 },
                photoUrl: 'https://example.com/1.jpg',
                lastCheckupStatus: 'alive',
                lastSurvivingCount: 6
            },
            {
                holeCount: 10,
                location: { lat: null, lng: null },
                lastCheckupStatus: 'dead'
            }
        ];

        const metrics = computeFundingEvidenceMetrics(campaign, logs);
        expect(metrics.totalHoles).toBe(20);
        expect(metrics.geoTaggedPhotosCount).toBe(1);
        expect(metrics.establishedSeedlings).toBe(6);
        expect(metrics.costPerHoleEur).toBe(60);
        expect(metrics.costPerEstablishedEur).toBe(200);
        expect(metrics.holesPerVolunteerHour).toBe(0.42);
        expect(metrics.readinessItems).toEqual({
            landTenure: true,
            geoPhotos: true,
            volunteerHours: true,
            areaHa: true
        });
    });
});
