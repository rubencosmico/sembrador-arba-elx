import { describe, it, expect } from 'vitest';
import {
    generateLogCSV,
    generateLogGeoJSON,
    generateSemillistasTemplateCSV,
    generateFundingDossierMarkdown
} from './csvUtils';

describe('generateLogCSV', () => {
    it('generates correct CSV headers and data including checkup status', () => {
        const mockLogs = [{
            id: '1',
            timestamp: { seconds: 1600000000 },
            groupName: 'Equipo A',
            seedName: 'Pino',
            seedId: 's1',
            microsite: 'Roca',
            holeCount: 5,
            notes: 'Test note',
            withProtector: true,
            withSubstrate: false,
            markerCode: '26-12-P-009',
            markerColor: 'Amarillo',
            sowerExperience: 'tecnico',
            lastCheckupStatus: 'alive',
            lastSurvivingCount: 2,
            checkupCount: 1
        }];
        const mockSeeds = [{ id: 's1', treatment: 'Fungicida' }];

        const csv = generateLogCSV(mockLogs, mockSeeds, 'c1');

        expect(csv).toContain('Fecha,Hora,Jornada');
        expect(csv).toContain('Estado Seguimiento,Plántulas Vivas,Revisiones');
        expect(csv).toContain('Código Físico,Color Marcador,Perfil Sembrador');
        expect(csv).toContain('Tipo Material,Origen Registro,Zona,Porte,Estado Alcorque,Estado Protector,Tipo Protector');
        expect(csv).toContain('Equipo A');
        expect(csv).toContain('Fungicida');
        expect(csv).toContain('Test note');
        expect(csv).toContain('Sí,No');
        expect(csv).toContain('Vivo,2,1');
        expect(csv).toContain('"26-12-P-009","Amarillo",tecnico');
    });
});

describe('generateLogGeoJSON', () => {
    it('exports valid GeoJSON FeatureCollection with lng/lat coordinates and metadata', () => {
        const logs = [
            {
                id: 'l1',
                seedId: 's1',
                seedName: 'Ceratonia siliqua',
                holeCount: 3,
                quantity: '2',
                microsite: 'Pino muerto / Rama caída',
                orientation: 'Sur con techo',
                withSubstrate: true,
                withProtector: false,
                markerCode: '26-12-P-014',
                markerColor: 'Naranja',
                sowerExperience: 'voluntario',
                location: { lat: 38.2661, lng: -0.6865, acc: 1.5 },
                lastCheckupStatus: 'alive',
                lastSurvivingCount: 2,
                checkupCount: 1
            },
            {
                id: 'l2-no-gps',
                seedId: 's1',
                seedName: 'Ceratonia siliqua',
                location: { lat: null, lng: null, acc: null }
            }
        ];
        const seeds = [{
            id: 's1',
            species: 'Ceratonia siliqua',
            provider: 'ARBA',
            treatment: 'Agua caliente',
            protocolId: 'proto-ceratonia-siliqua',
            originLocation: 'Elche Norte',
            harvestYear: '2026'
        }];

        const geo = JSON.parse(generateLogGeoJSON(logs, seeds, 'Jornada Test'));
        expect(geo.type).toBe('FeatureCollection');
        expect(geo.name).toBe('Jornada Test');
        expect(geo.features).toHaveLength(1);
        expect(geo.features[0].geometry).toEqual({
            type: 'Point',
            coordinates: [-0.6865, 38.2661]
        });
        expect(geo.features[0].properties.treatment).toBe('Agua caliente');
        expect(geo.features[0].properties.seedProtocolId).toBe('proto-ceratonia-siliqua');
        expect(geo.features[0].properties.seedOriginLocation).toBe('Elche Norte');
        expect(geo.features[0].properties.seedHarvestYear).toBe('2026');
        expect(geo.features[0].properties.checkupStatus).toBe('alive');
        expect(geo.features[0].properties.survivingSeedlings).toBe(2);
        expect(geo.features[0].properties.markerCode).toBe('26-12-P-014');
        expect(geo.features[0].properties.markerColor).toBe('Naranja');
        expect(geo.features[0].properties.sowerExperience).toBe('voluntario');
    });

    it('exports census sapling metadata in CSV and GeoJSON', () => {
        const logs = [{
            id: 'c1',
            seedId: 'census_algarrobo',
            seedName: 'Algarrobo',
            holeCount: 1,
            quantity: '1',
            zoneId: 'barranco-barbasena',
            materialType: 'sapling',
            recordOrigin: 'baseline_census',
            saplingSize: 'medium',
            alcorqueStatus: 'reparado',
            protectorStatus: 'bueno',
            protectorType: 'carton',
            lastCheckupStatus: 'alive',
            lastSurvivingCount: 1,
            location: { lat: 38.26, lng: -0.68, acc: 2 }
        }];

        const csv = generateLogCSV(logs, [], 'camp-census');
        expect(csv).toContain('sapling,baseline_census,"barranco-barbasena",medium,reparado,bueno,carton');

        const geo = JSON.parse(generateLogGeoJSON(logs, [], 'Censo Barbasena'));
        expect(geo.features[0].properties.zoneId).toBe('barranco-barbasena');
        expect(geo.features[0].properties.materialType).toBe('sapling');
        expect(geo.features[0].properties.recordOrigin).toBe('baseline_census');
        expect(geo.features[0].properties.saplingSize).toBe('medium');
        expect(geo.features[0].properties.alcorqueStatus).toBe('reparado');
        expect(geo.features[0].properties.protectorStatus).toBe('bueno');
        expect(geo.features[0].properties.protectorType).toBe('carton');
    });
});

describe('Semillistas S2S Template & Funding Dossier exporters', () => {
    it('exports standardized Semillistas S2S template CSV with parcel metadata and T1/T2 checkup columns', () => {
        const campaign = {
            name: 'Barranco de Barbasena',
            organizationName: 'ARBA Elx',
            soilTexture: 'arenoso',
            altitudeMeters: 150,
            experimentType: 'priming_vs_control'
        };
        const seeds = [{ id: 's1', species: 'Retama sphaerocarpa', lotType: 'hydropriming', originLocation: 'Elche' }];
        const logs = [{
            id: 'l1',
            seedId: 's1',
            seedName: 'Retama sphaerocarpa',
            holeCount: 1,
            quantity: '4',
            markerCode: '26-12-P-001',
            markerColor: 'Amarillo',
            microsite: 'Nodriza Viva',
            orientation: 'Sur con techo',
            sowerExperience: 'tecnico',
            location: { lat: 38.26, lng: -0.68 }
        }];
        const checkups = [{
            logId: 'l1',
            phase: 'T2',
            status: 'alive',
            survivingCount: 3,
            deadCount: 1,
            halfAliveCount: 0,
            sunlightSpringPct: 75,
            sunlightSummerPct: 50,
            weedCompetition: 1,
            vigor: 'normal',
            weeded15cm: true,
            causes: ['rabbit'],
            timestamp: { seconds: 1700000000 }
        }];

        const csv = generateSemillistasTemplateCSV(campaign, logs, seeds, checkups);
        expect(csv).toContain('# Semillistas S2S Parcela,"Barranco de Barbasena"');
        expect(csv).toContain('Codigo_Fisico,Color_Marcador,Especie,Tipo_Lote');
        expect(csv).toContain('"26-12-P-001","Amarillo","Retama sphaerocarpa","hydropriming"');
        expect(csv).toContain(',4,3,1,0,"T2","alive",75,50,');
    });

    it('exports funding evidence Markdown dossier with cost KPIs and geotagged photo table', () => {
        const campaign = {
            name: 'Sierra de Crevillent',
            landTenure: 'public',
            agreementRef: 'CONV-2026',
            areaHa: 2.0,
            volunteerCount: 10,
            volunteerHours: 40,
            totalBudgetEur: 500
        };
        const logs = [{
            id: 'l1',
            markerCode: '26-12-P-001',
            seedName: 'Quercus ilex',
            holeCount: 10,
            quantity: '1',
            lastCheckupStatus: 'alive',
            lastSurvivingCount: 5,
            location: { lat: 38.25, lng: -0.71 },
            photoUrl: 'https://example.com/q1.jpg'
        }];

        const md = generateFundingDossierMarkdown(campaign, logs, [], []);
        expect(md).toContain('# Dossier de Evidencias — Sierra de Crevillent');
        expect(md).toContain('**Tenencia del terreno:** public (Ref. convenio: CONV-2026)');
        expect(md).toContain('**Coste por golpe:** 50 €');
        expect(md).toContain('**Coste por plántula establecida:** 100 €');
        expect(md).toContain('https://example.com/q1.jpg');
    });
});
