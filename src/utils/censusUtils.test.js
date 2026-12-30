import { describe, it, expect } from 'vitest';
import {
    CAMPAIGN_TYPES,
    getCampaignTypeInfo,
    SAPLING_SIZE_OPTIONS,
    ALCORQUE_STATUS_OPTIONS,
    PROTECTOR_STATUS_OPTIONS,
    PROTECTOR_TYPE_OPTIONS,
    slugifyZoneId,
    buildCensusSpeciesId,
    buildCensusSpeciesCatalog,
    mapSaplingSizeToGrowthStage,
    findNearbyLogs,
    getOptionLabel
} from './censusUtils';

describe('censusUtils', () => {
    it('returns default sowing type info when unknown or missing', () => {
        expect(getCampaignTypeInfo(undefined).id).toBe('sowing');
        expect(getCampaignTypeInfo('unknown').id).toBe('sowing');
        expect(getCampaignTypeInfo('census').shortLabel).toBe('Censo Zona');
        expect(CAMPAIGN_TYPES.map((t) => t.id)).toEqual(['sowing', 'census', 'planting', 'hybrid']);
    });

    it('slugifies zone names removing accents and punctuation', () => {
        expect(slugifyZoneId('Barranco de Barbasena — Sector Este')).toBe('barranco-de-barbasena-sector-este');
        expect(slugifyZoneId('  Peña del Águila (Norte) ')).toBe('pena-del-aguila-norte');
        expect(slugifyZoneId('   ')).toBeNull();
        expect(slugifyZoneId('')).toBeNull();
        expect(slugifyZoneId('a'.repeat(150)).length).toBeLessThanOrEqual(100);
    });

    it('builds valid deterministic census species IDs', () => {
        expect(buildCensusSpeciesId('Algarrobo')).toBe('census_algarrobo');
        expect(buildCensusSpeciesId('Tetraclinis articulata')).toBe('census_tetraclinis-articulata');
        expect(buildCensusSpeciesId('')).toBe('census_otra');
        expect(buildCensusSpeciesId('x'.repeat(200)).length).toBeLessThanOrEqual(120);
    });

    it('merges Open Seed Lab catalog, active seeds and campaign logs without duplicates', () => {
        const seeds = [
            { id: 'lot-1', species: 'Algarrobo', deleted: false },
            { id: 'lot-2', species: 'Especie Exotica', deleted: false },
            { id: 'lot-del', species: 'Especie Borrada', deleted: true }
        ];
        const logs = [
            { id: 'log-1', seedId: 'census_encina', seedName: 'Encina' },
            { id: 'log-2', seedId: 'census_acebuche-silvestre', seedName: 'Acebuche silvestre' }
        ];

        const catalog = buildCensusSpeciesCatalog(seeds, logs);
        const algarrobos = catalog.filter((entry) => entry.name.toLowerCase() === 'algarrobo');
        expect(algarrobos).toHaveLength(1);
        expect(catalog.some((entry) => entry.name === 'Especie Exotica')).toBe(true);
        expect(catalog.some((entry) => entry.name === 'Acebuche silvestre')).toBe(true);
        expect(catalog.some((entry) => entry.name === 'Especie Borrada')).toBe(false);
    });

    it('maps sapling size to growth stage with established fallback', () => {
        expect(mapSaplingSizeToGrowthStage('small')).toBe('seedling');
        expect(mapSaplingSizeToGrowthStage('medium')).toBe('juvenile');
        expect(mapSaplingSizeToGrowthStage('large')).toBe('established');
        expect(mapSaplingSizeToGrowthStage(null)).toBe('established');
    });

    it('finds nearby logs within threshold sorted by distance and excluding current log', () => {
        const target = { lat: 38.2661, lng: -0.6865 };
        const allLogs = [
            { id: 'self', location: { lat: 38.2661, lng: -0.6865 } },
            { id: 'far', location: { lat: 38.2665, lng: -0.6865 } },
            { id: 'mid', location: { lat: 38.26611, lng: -0.6865 } },
            { id: 'near', location: { lat: 38.266104, lng: -0.6865 } },
            { id: 'no-loc', location: null }
        ];

        const matches = findNearbyLogs(target, allLogs, { excludeLogId: 'self', thresholdMeters: 1.5 });
        expect(matches.map((m) => m.log.id)).toEqual(['near', 'mid']);
        expect(matches[0].distanceMeters).toBeLessThan(matches[1].distanceMeters);
    });

    it('exposes consistent labels for census options', () => {
        expect(getOptionLabel(SAPLING_SIZE_OPTIONS, 'medium')).toBe('Joven (25–80 cm)');
        expect(getOptionLabel(ALCORQUE_STATUS_OPTIONS, 'reparado')).toBe('Reparado hoy');
        expect(getOptionLabel(PROTECTOR_STATUS_OPTIONS, 'danado')).toBe('Dañado / Reponer');
        expect(getOptionLabel(PROTECTOR_TYPE_OPTIONS, 'carton')).toBe('Cartón');
        expect(getOptionLabel(PROTECTOR_TYPE_OPTIONS, 'plastico')).toBe('Plástico');
    });
});
