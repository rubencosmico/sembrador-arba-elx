import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, beforeEach, afterAll, describe, it } from 'vitest';
import {
    initializeTestEnvironment,
    assertSucceeds,
    assertFails
} from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteField, Timestamp } from 'firebase/firestore';

const PROJECT_ID = 'demo-arba-elx';
const APP_ID = 'arba-elx';
const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');

const REAL_USER_CLAIMS = { firebase: { sign_in_provider: 'google.com' } };
const ANON_USER_CLAIMS = { firebase: { sign_in_provider: 'anonymous' } };

const logDocPath = (logId) =>
    `artifacts/${APP_ID}/public/data/logs/${logId}`;

const checkupDocPath = (checkupId) =>
    `artifacts/${APP_ID}/public/data/checkups/${checkupId}`;

const campaignDocPath = (campId) =>
    `artifacts/${APP_ID}/public/data/campaigns/${campId}`;

const seedDocPath = (seedId) =>
    `artifacts/${APP_ID}/public/data/seeds/${seedId}`;

const makeBaseLog = (userId = 'sower-1') => ({
    campaignId: 'camp-1',
    seedId: 'seed-1',
    seedName: 'Quercus ilex',
    holeCount: 1,
    quantity: '2',
    microsite: 'Pino muerto / Rama caída',
    orientation: 'Sur con techo',
    withSubstrate: false,
    withProtector: true,
    notes: 'Siembra experimental',
    location: { lat: 38.2661, lng: -0.6865, acc: 1.2 },
    photoUrl: null,
    syncStatus: 'synced',
    groupId: `user_${userId}`,
    groupName: 'Sembrador',
    userId,
    ownerId: userId,
    userName: 'Rubén',
    timestamp: Timestamp.now()
});

describe('Firestore Security Rules — logs P0.2 & AST limits', () => {
    let testEnv;

    beforeAll(async () => {
        const rules = fs.readFileSync(RULES_PATH, 'utf8');
        testEnv = await initializeTestEnvironment({
            projectId: PROJECT_ID,
            firestore: {
                host: '127.0.0.1',
                port: 8088,
                rules
            }
        });
    });

    beforeEach(async () => {
        await testEnv.clearFirestore();
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            const adminDb = ctx.firestore();
            await setDoc(doc(adminDb, campaignDocPath('camp-1')), {
                name: 'Jornada Test',
                status: 'active',
                visibility: 'public',
                ownerId: 'owner-1',
                participants: ['owner-1', 'sower-1', 'reviewer-1'],
                createdAt: Timestamp.now()
            });
        });
    });

    afterAll(async () => {
        if (testEnv) {
            await testEnv.cleanup();
        }
    });

    it('allows real participant to create log with P0.2 fields (markerCode, markerColor, sowerExperience)', async () => {
        const db = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            setDoc(doc(db, logDocPath('log-p02')), {
                ...makeBaseLog('sower-1'),
                markerCode: '26-12-P-001',
                markerColor: 'Naranja',
                sowerExperience: 'tecnico'
            })
        );
    });

    it('preserves backward compatibility when omitting P0.2 fields or setting them to null', async () => {
        const db = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(setDoc(doc(db, logDocPath('log-omitted')), makeBaseLog('sower-1')));
        await assertSucceeds(
            setDoc(doc(db, logDocPath('log-nullable')), {
                ...makeBaseLog('sower-1'),
                markerCode: null,
                markerColor: null,
                sowerExperience: null
            })
        );
    });

    it('rejects invalid P0.2 values and leaked client helper fields', async () => {
        const db = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();

        await assertFails(
            setDoc(doc(db, logDocPath('bad-exp')), {
                ...makeBaseLog('sower-1'),
                sowerExperience: 'experto'
            })
        );

        await assertFails(
            setDoc(doc(db, logDocPath('bad-code-len')), {
                ...makeBaseLog('sower-1'),
                markerCode: 'X'.repeat(41)
            })
        );

        await assertFails(
            setDoc(doc(db, logDocPath('bad-color-len')), {
                ...makeBaseLog('sower-1'),
                markerColor: 'Y'.repeat(31)
            })
        );

        await assertFails(
            setDoc(doc(db, logDocPath('leaked-helper')), {
                ...makeBaseLog('sower-1'),
                markerTreatmentCode: 'P'
            })
        );
    });

    it('allows log owner to update markerCode, markerColor and sowerExperience', async () => {
        const db = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        const ref = doc(db, logDocPath('log-own-update'));
        await assertSucceeds(setDoc(ref, makeBaseLog('sower-1')));

        await assertSucceeds(
            updateDoc(ref, {
                markerCode: '26-12-C-008',
                markerColor: 'Azul',
                sowerExperience: 'voluntario',
                updatedAt: Timestamp.now()
            })
        );
    });

    it('allows non-owner reviewer to update only checkup summary fields (verifies canUpdateLog AST budget)', async () => {
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), logDocPath('log-checkup')), {
                ...makeBaseLog('sower-1'),
                markerCode: '26-12-P-002',
                markerColor: 'Amarillo',
                sowerExperience: 'tecnico'
            });
        });

        const reviewerDb = testEnv.authenticatedContext('reviewer-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            updateDoc(doc(reviewerDb, logDocPath('log-checkup')), {
                lastCheckupStatus: 'alive',
                lastCheckupAt: Timestamp.now(),
                lastSurvivingCount: 2,
                lastGrowthStage: 'cotyledons',
                checkupCount: 1,
                lastCheckupBy: 'Revisor',
                updatedAt: Timestamp.now()
            })
        );
    });

    it('prevents non-owner reviewer from modifying sowing marker fields', async () => {
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), logDocPath('log-protected')), {
                ...makeBaseLog('sower-1'),
                markerCode: '26-12-P-003'
            });
        });

        const reviewerDb = testEnv.authenticatedContext('reviewer-1', REAL_USER_CLAIMS).firestore();
        await assertFails(
            updateDoc(doc(reviewerDb, logDocPath('log-protected')), {
                markerCode: '26-12-P-999'
            })
        );
    });

    it('blocks anonymous user from creating a log in a modern campaign', async () => {
        const anonDb = testEnv.authenticatedContext('anon-1', ANON_USER_CLAIMS).firestore();
        await assertFails(setDoc(doc(anonDb, logDocPath('log-anon')), makeBaseLog('anon-1')));
    });

    it('allows non-owner campaign manager to perform worst-case full-log sowing update under AST budget', async () => {
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), logDocPath('log-mgr-update')), makeBaseLog('sower-1'));
        });

        const managerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            updateDoc(doc(managerDb, logDocPath('log-mgr-update')), {
                holeCount: 3,
                microsite: 'Nodriza Viva',
                orientation: 'Este',
                withSubstrate: true,
                withProtector: false,
                quantity: '4',
                markerCode: '26-12-P-099',
                markerColor: 'Verde',
                sowerExperience: 'tecnico',
                notes: 'Editado completo por coordinador de jornada',
                location: { lat: 38.2662, lng: -0.6866, acc: 0.8 },
                photoUrl: 'https://example.com/p.jpg',
                syncStatus: 'synced',
                updatedAt: Timestamp.now()
            })
        );
    });

    it('allows deleting legacy photo field on update while blocking adding it', async () => {
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), logDocPath('log-legacy')), {
                ...makeBaseLog('sower-1'),
                photo: 'data:image/jpeg;base64,abc'
            });
        });

        const ownerDb = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        const ref = doc(ownerDb, logDocPath('log-legacy'));

        await assertSucceeds(updateDoc(ref, { photo: deleteField() }));

        const freshRef = doc(ownerDb, logDocPath('log-no-legacy-add'));
        await assertSucceeds(setDoc(freshRef, makeBaseLog('sower-1')));
        await assertFails(updateDoc(freshRef, { photo: 'data:image/jpeg;base64,xyz' }));
    });
});

describe('Firestore Security Rules — checkups P0.3', () => {
    let testEnv;

    const makeBaseCheckup = (reviewerId = 'reviewer-1') => ({
        campaignId: 'camp-1',
        logId: 'log-1',
        status: 'alive',
        survivingCount: 2,
        growthStage: 'seedling',
        causes: ['drought'],
        notes: 'Revisión inicial',
        photoUrl: null,
        reviewerId,
        reviewerName: 'Revisor',
        timestamp: Timestamp.now()
    });

    beforeAll(async () => {
        const rules = fs.readFileSync(RULES_PATH, 'utf8');
        testEnv = await initializeTestEnvironment({
            projectId: PROJECT_ID,
            firestore: {
                host: '127.0.0.1',
                port: 8088,
                rules
            }
        });
    });

    beforeEach(async () => {
        await testEnv.clearFirestore();
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), campaignDocPath('camp-1')), {
                name: 'Jornada Checkups',
                status: 'active',
                visibility: 'public',
                ownerId: 'owner-1',
                participants: ['owner-1', 'reviewer-1'],
                createdAt: Timestamp.now()
            });
        });
    });

    afterAll(async () => {
        if (testEnv) {
            await testEnv.cleanup();
        }
    });

    it('allows participant to create checkup with all 8 P0.3 ecological fields and rabbit cause', async () => {
        const db = testEnv.authenticatedContext('reviewer-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            setDoc(doc(db, checkupDocPath('chk-p03')), {
                ...makeBaseCheckup('reviewer-1'),
                phase: 'T2',
                deadCount: 1,
                halfAliveCount: 1,
                sunlightSpringPct: 75,
                sunlightSummerPct: 25,
                weedCompetition: 2,
                vigor: 'espigado_falta_luz',
                weeded15cm: true,
                causes: ['rabbit']
            })
        );
    });

    it('preserves backward compatibility when omitting P0.3 checkup fields', async () => {
        const db = testEnv.authenticatedContext('reviewer-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(setDoc(doc(db, checkupDocPath('chk-legacy')), makeBaseCheckup('reviewer-1')));
    });

    it('rejects invalid P0.3 checkup field values and unknown extra fields', async () => {
        const db = testEnv.authenticatedContext('reviewer-1', REAL_USER_CLAIMS).firestore();

        await assertFails(
            setDoc(doc(db, checkupDocPath('chk-bad-phase')), {
                ...makeBaseCheckup('reviewer-1'),
                phase: 'T9'
            })
        );

        await assertFails(
            setDoc(doc(db, checkupDocPath('chk-bad-vigor')), {
                ...makeBaseCheckup('reviewer-1'),
                vigor: 'malo'
            })
        );

        await assertFails(
            setDoc(doc(db, checkupDocPath('chk-bad-weed')), {
                ...makeBaseCheckup('reviewer-1'),
                weedCompetition: 5
            })
        );

        await assertFails(
            setDoc(doc(db, checkupDocPath('chk-bad-sun')), {
                ...makeBaseCheckup('reviewer-1'),
                sunlightSpringPct: 120
            })
        );

        await assertFails(
            setDoc(doc(db, checkupDocPath('chk-extra')), {
                ...makeBaseCheckup('reviewer-1'),
                unexpectedField: true
            })
        );
    });
});

describe('Firestore Security Rules — campaigns P1.1', () => {
    let testEnv;

    beforeAll(async () => {
        const rules = fs.readFileSync(RULES_PATH, 'utf8');
        testEnv = await initializeTestEnvironment({
            projectId: PROJECT_ID,
            firestore: {
                host: '127.0.0.1',
                port: 8088,
                rules
            }
        });
    });

    beforeEach(async () => {
        await testEnv.clearFirestore();
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), campaignDocPath('camp-hydric')), {
                name: 'Barranco Barbasena',
                status: 'active',
                visibility: 'public',
                ownerId: 'owner-1',
                participants: ['owner-1'],
                createdAt: Timestamp.now()
            });
        });
    });

    afterAll(async () => {
        if (testEnv) {
            await testEnv.cleanup();
        }
    });

    it('allows campaign owner to update soilTexture, altitudeMeters and soilProbes', async () => {
        const ownerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            updateDoc(doc(ownerDb, campaignDocPath('camp-hydric')), {
                soilTexture: 'arenoso',
                altitudeMeters: 150,
                soilProbes: [
                    {
                        id: 'probe-1',
                        date: '2026-11-12',
                        wetDepthCm: 48,
                        surfaceState: 'humedo',
                        notes: 'Cata azada Barbasena'
                    }
                ]
            })
        );
    });

    it('rejects invalid soilTexture or out-of-range altitudeMeters', async () => {
        const ownerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();

        await assertFails(
            updateDoc(doc(ownerDb, campaignDocPath('camp-hydric')), {
                soilTexture: 'turba_invalida'
            })
        );

        await assertFails(
            updateDoc(doc(ownerDb, campaignDocPath('camp-hydric')), {
                altitudeMeters: 5000
            })
        );
    });
});

describe('Firestore Security Rules — seeds P1.2', () => {
    let testEnv;

    const makeBaseSeed = () => ({
        campaignId: 'camp-seeds',
        species: 'Pistacia lentiscus',
        provider: 'ARBA Elx',
        treatment: 'HP 2d',
        totalQuantity: 1000,
        assignedSeeds: [],
        userAssignments: [],
        createdAt: Timestamp.now()
    });

    beforeAll(async () => {
        const rules = fs.readFileSync(RULES_PATH, 'utf8');
        testEnv = await initializeTestEnvironment({
            projectId: PROJECT_ID,
            firestore: {
                host: '127.0.0.1',
                port: 8088,
                rules
            }
        });
    });

    beforeEach(async () => {
        await testEnv.clearFirestore();
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), campaignDocPath('camp-seeds')), {
                name: 'Jornada Lotes',
                status: 'active',
                visibility: 'public',
                ownerId: 'owner-1',
                participants: ['owner-1'],
                createdAt: Timestamp.now()
            });
        });
    });

    afterAll(async () => {
        if (testEnv) {
            await testEnv.cleanup();
        }
    });

    it('allows campaign owner to create seed lot with all 9 P1.2 traceability fields', async () => {
        const ownerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            setDoc(doc(ownerDb, seedDocPath('seed-p12')), {
                ...makeBaseSeed(),
                lotType: 'pregerminated',
                harvestDate: '2026-10-18',
                motherTreeCount: 48,
                weightTotalG: 250,
                weight50SeedsG: 12.5,
                storageMoisturePctFW: 5.2,
                containerType: 'pebd_50um',
                primingDate: '2026-11-25',
                pregerminationTempC: 15
            })
        );
    });

    it('preserves backward compatibility for legacy seed lots without P1.2 fields', async () => {
        const ownerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(setDoc(doc(ownerDb, seedDocPath('seed-legacy')), makeBaseSeed()));
    });

    it('rejects invalid lotType, containerType or storageMoisturePctFW > 100', async () => {
        const ownerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();

        await assertFails(
            setDoc(doc(ownerDb, seedDocPath('seed-bad-type')), {
                ...makeBaseSeed(),
                lotType: 'magic_priming'
            })
        );

        await assertFails(
            setDoc(doc(ownerDb, seedDocPath('seed-bad-container')), {
                ...makeBaseSeed(),
                containerType: 'cubo_abierto'
            })
        );

        await assertFails(
            setDoc(doc(ownerDb, seedDocPath('seed-bad-moisture')), {
                ...makeBaseSeed(),
                storageMoisturePctFW: 120
            })
        );
    });
});

describe('Firestore Security Rules — campaigns P2.2/P2.3', () => {
    let testEnv;

    beforeAll(async () => {
        const rules = fs.readFileSync(RULES_PATH, 'utf8');
        testEnv = await initializeTestEnvironment({
            projectId: PROJECT_ID,
            firestore: {
                host: '127.0.0.1',
                port: 8088,
                rules
            }
        });
    });

    beforeEach(async () => {
        await testEnv.clearFirestore();
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), campaignDocPath('camp-exp')), {
                name: 'Sierra del Molar A/B',
                status: 'active',
                visibility: 'public',
                ownerId: 'owner-1',
                participants: ['owner-1'],
                createdAt: Timestamp.now()
            });
        });
    });

    afterAll(async () => {
        if (testEnv) {
            await testEnv.cleanup();
        }
    });

    it('allows campaign owner to update P2.2/P2.3 experiment and funding fields', async () => {
        const ownerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            updateDoc(doc(ownerDb, campaignDocPath('camp-exp')), {
                experimentType: 'priming_vs_control',
                experimentTargetN: 50,
                landTenure: 'public',
                agreementRef: 'CONV-ELX-2026-04',
                volunteerCount: 18,
                volunteerHours: 72.5,
                areaHa: 4.5,
                totalBudgetEur: 1250
            })
        );
    });

    it('rejects invalid experimentType, invalid landTenure or negative totalBudgetEur', async () => {
        const ownerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();

        await assertFails(
            updateDoc(doc(ownerDb, campaignDocPath('camp-exp')), {
                experimentType: 'experimento_desconocido'
            })
        );

        await assertFails(
            updateDoc(doc(ownerDb, campaignDocPath('camp-exp')), {
                landTenure: 'terreno_invalido'
            })
        );

        await assertFails(
            updateDoc(doc(ownerDb, campaignDocPath('camp-exp')), {
                totalBudgetEur: -10
            })
        );
    });
});

describe('Firestore Security Rules — logs P2.C', () => {
    let testEnv;

    beforeAll(async () => {
        const rules = fs.readFileSync(RULES_PATH, 'utf8');
        testEnv = await initializeTestEnvironment({
            projectId: PROJECT_ID,
            firestore: {
                host: '127.0.0.1',
                port: 8088,
                rules
            }
        });
    });

    beforeEach(async () => {
        await testEnv.clearFirestore();
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            const adminDb = ctx.firestore();
            await setDoc(doc(adminDb, campaignDocPath('camp-1')), {
                name: 'Jornada RTK NFC',
                status: 'active',
                visibility: 'public',
                ownerId: 'owner-1',
                participants: ['owner-1', 'sower-1', 'reviewer-1'],
                createdAt: Timestamp.now()
            });
        });
    });

    afterAll(async () => {
        if (testEnv) {
            await testEnv.cleanup();
        }
    });

    it('allows creating a log with RTK location, markerType, markerPlacement and nfcTagId', async () => {
        const sowerDb = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            setDoc(doc(sowerDb, logDocPath('log-rtk-1')), {
                ...makeBaseLog('sower-1'),
                location: {
                    lat: 38.2661,
                    lng: -0.6865,
                    acc: 0.02,
                    gnssSource: 'rtk_external',
                    sampleCount: 6
                },
                markerType: 'biomarker_nfc',
                markerPlacement: 'north_50cm',
                nfcTagId: '04:A1:B2:C3'
            })
        );
    });

    it('rejects invalid RTK fields, invalid markerType and non-owner changes to nfcTagId', async () => {
        const sowerDb = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        const reviewerDb = testEnv.authenticatedContext('reviewer-1', REAL_USER_CLAIMS).firestore();

        await assertFails(
            setDoc(doc(sowerDb, logDocPath('log-bad-source')), {
                ...makeBaseLog('sower-1'),
                location: { lat: 38.2661, lng: -0.6865, acc: 0.02, gnssSource: 'satellite_fake' }
            })
        );

        await assertFails(
            setDoc(doc(sowerDb, logDocPath('log-bad-samples')), {
                ...makeBaseLog('sower-1'),
                location: { lat: 38.2661, lng: -0.6865, acc: 0.02, sampleCount: 150 }
            })
        );

        await assertFails(
            setDoc(doc(sowerDb, logDocPath('log-bad-marker-type')), {
                ...makeBaseLog('sower-1'),
                markerType: 'marcador_inventado_de_oro'
            })
        );

        await assertSucceeds(
            setDoc(doc(sowerDb, logDocPath('log-nfc-protected')), {
                ...makeBaseLog('sower-1'),
                markerType: 'biomarker_nfc',
                nfcTagId: '04:A1:B2:C3'
            })
        );

        await assertFails(
            updateDoc(doc(reviewerDb, logDocPath('log-nfc-protected')), {
                nfcTagId: '99:99:99:99'
            })
        );
    });
});

describe('Firestore Security Rules — Fase A (Zonas + Censo de Plantones Vivos)', () => {
    let testEnv;

    beforeAll(async () => {
        const rules = fs.readFileSync(RULES_PATH, 'utf8');
        testEnv = await initializeTestEnvironment({
            projectId: PROJECT_ID,
            firestore: {
                host: '127.0.0.1',
                port: 8088,
                rules
            }
        });
    });

    beforeEach(async () => {
        await testEnv.clearFirestore();
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), campaignDocPath('camp-census')), {
                name: 'Censo Sierra del Molar',
                status: 'active',
                visibility: 'public',
                ownerId: 'owner-1',
                coordinators: ['coord-1'],
                participants: ['owner-1', 'coord-1', 'sower-1', 'reviewer-1'],
                createdAt: Timestamp.now()
            });
        });
    });

    afterAll(async () => {
        if (testEnv) {
            await testEnv.cleanup();
        }
    });

    it('allows campaign create and update with campaignType, zoneId, zoneName and collectedProtectorsCount', async () => {
        const ownerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();
        const ref = doc(ownerDb, campaignDocPath('camp-new-census'));

        await assertSucceeds(
            setDoc(ref, {
                name: 'Censo Zona Norte',
                status: 'active',
                visibility: 'public',
                ownerId: 'owner-1',
                participants: ['owner-1'],
                campaignType: 'census',
                zoneId: 'zone-norte-01',
                zoneName: 'Barranco Norte',
                collectedProtectorsCount: 12,
                createdAt: Timestamp.now()
            })
        );

        await assertSucceeds(
            updateDoc(ref, {
                campaignType: 'hybrid',
                zoneId: 'zone-norte-02',
                zoneName: 'Barranco Norte Ampliado',
                collectedProtectorsCount: 25
            })
        );
    });

    it('rejects invalid campaignType or negative/float collectedProtectorsCount', async () => {
        const ownerDb = testEnv.authenticatedContext('owner-1', REAL_USER_CLAIMS).firestore();
        const ref = doc(ownerDb, campaignDocPath('camp-census'));

        await assertFails(
            updateDoc(ref, { campaignType: 'invalid_type' })
        );

        await assertFails(
            updateDoc(ref, { collectedProtectorsCount: -1 })
        );

        await assertFails(
            updateDoc(ref, { collectedProtectorsCount: 3.5 })
        );

        await assertFails(
            updateDoc(ref, { collectedProtectorsCount: 100001 })
        );
    });

    it('allows creating a baseline_census sapling log with initial alive checkup summary', async () => {
        const sowerDb = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            setDoc(doc(sowerDb, logDocPath('log-baseline-1')), {
                ...makeBaseLog('sower-1'),
                campaignId: 'camp-census',
                zoneId: 'zone-norte-01',
                materialType: 'sapling',
                recordOrigin: 'baseline_census',
                saplingSize: 'medium',
                alcorqueStatus: 'reparado',
                protectorStatus: 'bueno',
                protectorType: 'malla',
                lastCheckupStatus: 'alive',
                lastSurvivingCount: 1,
                lastGrowthStage: 'established',
                lastCheckupAt: Timestamp.now(),
                lastCheckupBy: 'Rubén',
                checkupCount: 0
            })
        );
    });

    it('allows worst-case baseline_census log create and coordinator update with all optional fields', async () => {
        const sowerDb = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        const fullLog = {
            ...makeBaseLog('sower-1'),
            campaignId: 'camp-census',
            location: {
                lat: 38.2661,
                lng: -0.6865,
                acc: 0.03,
                gnssSource: 'rtk_external',
                sampleCount: 8
            },
            photoUrl: 'https://example.com/sapling.jpg',
            markerCode: '26-12-C-001',
            markerColor: 'Verde',
            sowerExperience: 'tecnico',
            markerType: 'biomarker_nfc',
            markerPlacement: 'north_50cm',
            nfcTagId: '04:AA:BB:CC',
            zoneId: 'zone-norte-01',
            materialType: 'sapling',
            recordOrigin: 'baseline_census',
            saplingSize: 'large',
            alcorqueStatus: 'reparado',
            protectorStatus: 'bueno',
            protectorType: 'malla',
            lastCheckupStatus: 'alive',
            lastSurvivingCount: 1,
            lastGrowthStage: 'established',
            lastCheckupAt: Timestamp.now(),
            lastCheckupBy: 'Rubén',
            checkupCount: 0
        };
        await assertSucceeds(setDoc(doc(sowerDb, logDocPath('log-baseline-full')), fullLog));

        const coordDb = testEnv.authenticatedContext('coord-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            updateDoc(doc(coordDb, logDocPath('log-baseline-full')), {
                saplingSize: 'medium',
                alcorqueStatus: 'bueno',
                protectorStatus: 'retirado',
                protectorType: 'carton',
                notes: 'Actualización completa de censo por coordinador',
                updatedAt: Timestamp.now()
            })
        );
    });

    it('allows owner and coordinator to update census fields on a log', async () => {
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            await setDoc(doc(ctx.firestore(), logDocPath('log-census-edit')), {
                ...makeBaseLog('sower-1'),
                campaignId: 'camp-census',
                zoneId: 'zone-norte-01',
                materialType: 'sapling',
                recordOrigin: 'baseline_census',
                saplingSize: 'small',
                alcorqueStatus: 'necesita_reparacion',
                protectorStatus: 'danado',
                protectorType: 'plastico',
                lastCheckupStatus: 'alive',
                lastSurvivingCount: 1,
                lastGrowthStage: 'juvenile',
                lastCheckupAt: Timestamp.now(),
                lastCheckupBy: 'Rubén',
                checkupCount: 0
            });
        });

        const ownerDb = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            updateDoc(doc(ownerDb, logDocPath('log-census-edit')), {
                saplingSize: 'medium',
                alcorqueStatus: 'reparado',
                updatedAt: Timestamp.now()
            })
        );

        const coordDb = testEnv.authenticatedContext('coord-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            updateDoc(doc(coordDb, logDocPath('log-census-edit')), {
                zoneId: 'zone-sur-02',
                materialType: 'sapling',
                recordOrigin: 'finding_unlogged',
                saplingSize: 'large',
                alcorqueStatus: 'bueno',
                protectorStatus: 'retirado',
                protectorType: 'carton',
                updatedAt: Timestamp.now()
            })
        );
    });

    it('rejects lastCheckupStatus on create unless recordOrigin is baseline_census and status is alive', async () => {
        const sowerDb = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();

        await assertFails(
            setDoc(doc(sowerDb, logDocPath('log-summary-no-origin')), {
                ...makeBaseLog('sower-1'),
                campaignId: 'camp-census',
                lastCheckupStatus: 'alive'
            })
        );

        await assertFails(
            setDoc(doc(sowerDb, logDocPath('log-summary-initial')), {
                ...makeBaseLog('sower-1'),
                campaignId: 'camp-census',
                recordOrigin: 'initial',
                lastCheckupStatus: 'alive'
            })
        );

        await assertFails(
            setDoc(doc(sowerDb, logDocPath('log-baseline-dead')), {
                ...makeBaseLog('sower-1'),
                campaignId: 'camp-census',
                recordOrigin: 'baseline_census',
                lastCheckupStatus: 'dead'
            })
        );
    });

    it('rejects invalid enum values for all log census fields', async () => {
        const sowerDb = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        const base = { ...makeBaseLog('sower-1'), campaignId: 'camp-census' };

        await assertFails(setDoc(doc(sowerDb, logDocPath('bad-mat')), { ...base, materialType: 'cutting' }));
        await assertFails(setDoc(doc(sowerDb, logDocPath('bad-orig')), { ...base, recordOrigin: 'unknown' }));
        await assertFails(setDoc(doc(sowerDb, logDocPath('bad-size')), { ...base, saplingSize: 'huge' }));
        await assertFails(setDoc(doc(sowerDb, logDocPath('bad-alc')), { ...base, alcorqueStatus: 'destruido' }));
        await assertFails(setDoc(doc(sowerDb, logDocPath('bad-prot-st')), { ...base, protectorStatus: 'roto' }));
        await assertFails(setDoc(doc(sowerDb, logDocPath('bad-prot-ty')), { ...base, protectorType: 'acero' }));
    });

    it('preserves backward compatibility for log create without census fields', async () => {
        const sowerDb = testEnv.authenticatedContext('sower-1', REAL_USER_CLAIMS).firestore();
        await assertSucceeds(
            setDoc(doc(sowerDb, logDocPath('log-no-census')), {
                ...makeBaseLog('sower-1'),
                campaignId: 'camp-census'
            })
        );
    });
});
