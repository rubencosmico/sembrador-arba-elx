import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CampaignManager from './CampaignManager';
import * as firestore from 'firebase/firestore';

vi.mock('firebase/firestore', async () => {
    const actual = await vi.importActual('firebase/firestore');
    return {
        ...actual,
        collection: vi.fn((_db, ...segments) => segments.join('/')),
        doc: vi.fn((_db, ...segments) => segments.join('/')),
        query: vi.fn((target) => target),
        where: vi.fn((field, op, val) => ({ field, op, val })),
        or: vi.fn((...clauses) => ({ or: clauses })),
        orderBy: vi.fn(),
        onSnapshot: vi.fn(),
        getDocs: vi.fn(),
        addDoc: vi.fn(),
        updateDoc: vi.fn(),
        deleteDoc: vi.fn(),
        writeBatch: vi.fn(),
        serverTimestamp: () => 'MOCK_TIMESTAMP',
        arrayUnion: vi.fn((v) => v),
        arrayRemove: vi.fn((v) => v)
    };
});

vi.mock('../utils/imageUtils', () => ({
    compressImage: vi.fn().mockResolvedValue('data:image/mock')
}));

vi.mock('./MapView', () => ({
    default: ({ logs }) => <div data-testid="map-view">Map logs: {logs.length}</div>
}));

describe('CampaignManager', () => {
    const mockDb = {};
    const mockAppId = 'test-app';
    const mockUser = { uid: 'owner-1', displayName: 'Elena' };

    const mockCampaignDoc = {
        id: 'camp-1',
        data: () => ({
            name: 'Jornada Serra del Molar',
            description: 'Reforestación anual',
            status: 'active',
            visibility: 'public',
            ownerId: 'owner-1',
            coordinators: [],
            participants: ['owner-1', 'u2']
        })
    };

    const mockSeedDocs = [
        {
            id: 's1',
            data: () => ({
                species: 'Carrasca',
                provider: 'Vivero Forestal',
                treatment: 'Hidratación',
                totalQuantity: 50,
                userAssignments: [{ userId: 'owner-1', quantity: 20 }]
            })
        },
        {
            id: 's2-legacy',
            data: () => ({
                species: 'Coscoja',
                provider: 'Vivero Legacy',
                quantity: 35,
                userAssignments: []
            })
        }
    ];

    const mockLogDocs = [
        {
            id: 'l1',
            data: () => ({
                seedId: 's1',
                seedName: 'Carrasca',
                userId: 'owner-1',
                groupName: 'Elena',
                holeCount: 5,
                microsite: 'Bajo arbusto',
                notes: 'Zona húmeda',
                withSubstrate: true,
                withProtector: false,
                timestamp: { seconds: 1000 },
                location: { lat: 38.2669, lng: -0.6983, acc: 12 }
            })
        },
        {
            id: 'l2',
            data: () => ({
                seedId: 's2-legacy',
                seedName: 'Coscoja',
                ownerId: 'u2',
                userName: 'Marcos',
                groupName: 'Marcos',
                holeCount: 12,
                microsite: 'Roca',
                notes: 'Ladera solana',
                withSubstrate: false,
                withProtector: true,
                timestamp: { seconds: 2000 }
            })
        }
    ];

    beforeEach(() => {
        vi.clearAllMocks();

        firestore.onSnapshot.mockImplementation((target, cb) => {
            if (typeof target === 'string' && target.endsWith('/campaigns')) {
                cb({ docs: [mockCampaignDoc] });
            } else if (typeof target === 'string' && target.endsWith('/seeds')) {
                cb({ docs: mockSeedDocs });
            } else if (typeof target === 'string' && target.endsWith('/logs')) {
                cb({ docs: mockLogDocs });
            } else {
                cb({ docs: [] });
            }
            return vi.fn();
        });

        firestore.getDocs.mockImplementation(async (target) => {
            if (typeof target === 'string' && target.endsWith('users')) {
                return { empty: false, docs: [{ data: () => ({ displayName: 'Elena' }) }] };
            }
            return { empty: true, docs: [] };
        });

        firestore.updateDoc.mockResolvedValue();
    });

    it('renders seed lots including legacy quantity and enforces assignment bounds', async () => {
        const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

        render(
            <CampaignManager
                db={mockDb}
                appId={mockAppId}
                user={mockUser}
                isSuperAdmin={false}
                initialCampaignId="camp-1"
                onBack={vi.fn()}
                onNavigate={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'Jornada Serra del Molar' })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText('Lotes'));

        await waitFor(() => {
            expect(screen.getByText('Carrasca')).toBeInTheDocument();
            expect(screen.getByText('Coscoja')).toBeInTheDocument();
        });

        expect(screen.getByText('50 TOTAL')).toBeInTheDocument();
        expect(screen.getByText('30 RESTANTES')).toBeInTheDocument();
        expect(screen.getByText('35 TOTAL')).toBeInTheDocument();
        expect(screen.getByText('35 RESTANTES')).toBeInTheDocument();

        const inputs = screen.getAllByPlaceholderText('0');
        const legacySeedInput = inputs[inputs.length - 1];
        fireEvent.change(legacySeedInput, { target: { value: '40' } });
        expect(screen.getByRole('alert')).toHaveTextContent(/Solo quedan 35 disponibles/i);

        fireEvent.change(legacySeedInput, { target: { value: '15' } });
        await waitFor(() => {
            expect(firestore.updateDoc).toHaveBeenCalled();
        });

        alertSpy.mockRestore();
    });

    it('filters logs, sorts columns via handleSort, and expands GPS location with MapPin', async () => {
        render(
            <CampaignManager
                db={mockDb}
                appId={mockAppId}
                user={mockUser}
                isSuperAdmin={true}
                initialCampaignId="camp-1"
                onBack={vi.fn()}
                onNavigate={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'Jornada Serra del Molar' })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText('Datos'));

        await waitFor(() => {
            expect(screen.getByText('Carrasca')).toBeInTheDocument();
            expect(screen.getByText('Coscoja')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText('Especie'));
        fireEvent.click(screen.getByText('Golpes'));

        const searchInput = screen.getByPlaceholderText('Buscar en registros (sembrador, especie, notas)...');
        fireEvent.change(searchInput, { target: { value: 'Carrasca' } });

        expect(screen.getByText('Carrasca')).toBeInTheDocument();
        expect(screen.queryByText('Coscoja')).not.toBeInTheDocument();

        fireEvent.click(screen.getByText('Carrasca'));

        await waitFor(() => {
            expect(screen.getByText('38.266900, -0.698300')).toBeInTheDocument();
        });
    });

    it('links an Open Seed Lab protocol and saves genetic provenance on new seed lot', async () => {
        firestore.addDoc.mockResolvedValue({ id: 'new-seed-1' });

        render(
            <CampaignManager
                db={mockDb}
                appId={mockAppId}
                user={mockUser}
                isSuperAdmin={false}
                initialCampaignId="camp-1"
                onBack={vi.fn()}
                onNavigate={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'Jornada Serra del Molar' })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText('Lotes'));
        fireEvent.click(screen.getByRole('button', { name: /\+ Añadir Nuevo Lote/i }));

        const protocolSelect = await screen.findByLabelText('Protocolo Open Seed Lab');
        fireEvent.change(protocolSelect, { target: { value: 'proto-ceratonia-siliqua' } });

        const speciesInput = screen.getByPlaceholderText('Ej: Encina, Algarrobo...');
        const treatmentInput = screen.getByPlaceholderText('Ej: Lijada, Hidropriming...');
        expect(speciesInput.value).toBe('Algarrobo');
        expect(treatmentInput.value).toBe("Escaldado 150 ml/30 sem. (o H₂SO₄ 90') + HP 2 d RA (secar antes de G0)");

        fireEvent.change(screen.getByPlaceholderText('Procedencia genética (ej: Serra del Molar)'), {
            target: { value: 'Serra del Molar' }
        });
        fireEvent.change(screen.getByPlaceholderText('Año cosecha (ej: 2026)'), {
            target: { value: '2026' }
        });

        const totalQtyInputs = screen.getAllByPlaceholderText('0');
        fireEvent.change(totalQtyInputs[0], { target: { value: '100' } });

        fireEvent.click(screen.getByRole('button', { name: /Guardar Semillas/i }));

        await waitFor(() => {
            expect(firestore.addDoc).toHaveBeenCalledWith(
                'artifacts/test-app/public/data/seeds',
                expect.objectContaining({
                    campaignId: 'camp-1',
                    species: 'Algarrobo',
                    treatment: "Escaldado 150 ml/30 sem. (o H₂SO₄ 90') + HP 2 d RA (secar antes de G0)",
                    protocolId: 'proto-ceratonia-siliqua',
                    originLocation: 'Serra del Molar',
                    harvestYear: '2026',
                    totalQuantity: 100
                })
            );
        });
    });

    it('auto-calculates seeds from sample weight, saves P1.2 traceability fields, and displays lot alerts', async () => {
        firestore.addDoc.mockResolvedValue({ id: 'new-seed-p12' });
        firestore.onSnapshot.mockImplementation((target, cb) => {
            if (typeof target === 'string' && target.endsWith('/campaigns')) {
                cb({ docs: [mockCampaignDoc] });
            } else if (typeof target === 'string' && target.endsWith('/seeds')) {
                cb({
                    docs: [
                        ...mockSeedDocs,
                        {
                            id: 's3-alert',
                            data: () => ({
                                species: 'Pistacia lentiscus',
                                totalQuantity: 200,
                                lotType: 'pregerminated',
                                primingDate: '2025-01-01',
                                pregerminationTempC: 20,
                                userAssignments: []
                            })
                        }
                    ]
                });
            } else if (typeof target === 'string' && target.endsWith('/logs')) {
                cb({ docs: mockLogDocs });
            } else {
                cb({ docs: [] });
            }
            return vi.fn();
        });

        render(
            <CampaignManager
                db={mockDb}
                appId={mockAppId}
                user={mockUser}
                isSuperAdmin={false}
                initialCampaignId="camp-1"
                onBack={vi.fn()}
                onNavigate={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'Jornada Serra del Molar' })).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText('Lotes'));

        expect(screen.getByText(/Priming caducado/)).toBeInTheDocument();
        expect(screen.getByText(/Riesgo de choque térmico/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /\+ Añadir Nuevo Lote/i }));
        fireEvent.change(screen.getByPlaceholderText('Ej: Encina, Algarrobo...'), {
            target: { value: 'Pistacia lentiscus' }
        });
        fireEvent.click(screen.getByRole('button', { name: /Trazabilidad avanzada, peso y priming/i }));
        expect(screen.getByText(/Atemperar el envase cerrado 1–2 horas/)).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText('Peso Total (g)'), { target: { value: '250' } });
        fireEvent.change(screen.getByLabelText('Peso 50 sem. (g)'), { target: { value: '12.5' } });
        expect(screen.getByText('Estimación: 1000 semillas')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Usar en Cant. Total' }));

        fireEvent.change(screen.getByLabelText('Tipo de Lote'), { target: { value: 'pregerminated' } });
        fireEvent.change(screen.getByLabelText('Envase de Almacenamiento'), { target: { value: 'pebd_50um' } });
        fireEvent.change(screen.getByLabelText('%mcfw Humedad'), { target: { value: '5.2' } });
        fireEvent.change(screen.getByLabelText('Fecha Priming'), { target: { value: '2026-11-25' } });
        fireEvent.change(screen.getByLabelText('Tª Pregerminación (°C)'), { target: { value: '15' } });

        fireEvent.click(screen.getByRole('button', { name: /Guardar Semillas/i }));

        await waitFor(() => {
            expect(firestore.addDoc).toHaveBeenCalledWith(
                'artifacts/test-app/public/data/seeds',
                expect.objectContaining({
                    species: 'Pistacia lentiscus',
                    totalQuantity: 1000,
                    lotType: 'pregerminated',
                    containerType: 'pebd_50um',
                    storageMoisturePctFW: 5.2,
                    weightTotalG: 250,
                    weight50SeedsG: 12.5,
                    primingDate: '2026-11-25',
                    pregerminationTempC: 15
                })
            );
        });
    });

    it('renders Experiment A/B progress, funding KPIs, and triggers Semillistas template & dossier exports', async () => {
        const expCampaignDoc = {
            id: 'camp-1',
            data: () => ({
                name: 'Jornada Experimental Barbasena',
                status: 'active',
                visibility: 'public',
                ownerId: 'owner-1',
                coordinators: [],
                participants: ['owner-1'],
                experimentType: 'priming_vs_control',
                experimentTargetN: 50,
                landTenure: 'public',
                volunteerHours: 20,
                totalBudgetEur: 200
            })
        };

        firestore.onSnapshot.mockImplementation((target, cb) => {
            if (typeof target === 'string' && target.endsWith('/campaigns')) {
                cb({ docs: [expCampaignDoc] });
            } else if (typeof target === 'string' && target.endsWith('/seeds')) {
                cb({
                    docs: [
                        { id: 's-ctrl', data: () => ({ species: 'Retama', lotType: 'control', totalQuantity: 100, userAssignments: [] }) },
                        { id: 's-hp', data: () => ({ species: 'Retama', lotType: 'hydropriming', totalQuantity: 100, userAssignments: [] }) }
                    ]
                });
            } else if (typeof target === 'string' && target.endsWith('/logs')) {
                cb({
                    docs: [
                        { id: 'l-ctrl', data: () => ({ seedId: 's-ctrl', seedName: 'Retama', holeCount: 50, timestamp: { seconds: 100 } }) },
                        { id: 'l-hp', data: () => ({ seedId: 's-hp', seedName: 'Retama', holeCount: 50, lastCheckupStatus: 'alive', lastSurvivingCount: 25, timestamp: { seconds: 200 } }) }
                    ]
                });
            } else {
                cb({ docs: [] });
            }
            return vi.fn();
        });

        const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
        const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

        render(
            <CampaignManager
                db={mockDb}
                appId={mockAppId}
                user={mockUser}
                isSuperAdmin={false}
                initialCampaignId="camp-1"
                onBack={vi.fn()}
                onNavigate={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'Jornada Experimental Barbasena' })).toBeInTheDocument();
        });

        fireEvent.change(screen.getByLabelText('Tenencia del Terreno'), { target: { value: 'private' } });
        expect(firestore.updateDoc).toHaveBeenCalledWith(
            'artifacts/test-app/public/data/campaigns/camp-1',
            { landTenure: 'private' }
        );

        fireEvent.click(screen.getByText('Datos'));

        expect(await screen.findByText(/Progreso Experimento A\/B/)).toBeInTheDocument();
        expect(screen.getByText('1/1 especies listas')).toBeInTheDocument();
        expect(screen.getByText('Evidencias Financiación y Coste Real')).toBeInTheDocument();
        expect(screen.getByText('2 €')).toBeInTheDocument();
        expect(screen.getByText('8 €')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Plantilla Semillistas/i }));
        fireEvent.click(screen.getByRole('button', { name: /Dossier Financiación/i }));
        expect(createObjectUrlSpy).toHaveBeenCalledTimes(2);

        createObjectUrlSpy.mockRestore();
        revokeObjectUrlSpy.mockRestore();
    });

    it('creates a census campaign with zone slug and updates campaignType, zoneName and collectedProtectorsCount in settings', async () => {
        firestore.addDoc.mockResolvedValue({ id: 'new-camp-census' });

        render(
            <CampaignManager
                db={mockDb}
                appId={mockAppId}
                user={mockUser}
                isSuperAdmin={false}
                onBack={vi.fn()}
                onNavigate={vi.fn()}
            />
        );

        await waitFor(() => {
            expect(screen.getByText('Jornada Serra del Molar')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('button', { name: /Crear Nueva Jornada de Siembra/i }));
        fireEvent.change(screen.getByPlaceholderText(/Nombre de la jornada/i), {
            target: { value: 'Censo Barbasena 3/1' }
        });
        fireEvent.change(screen.getByLabelText('Tipo de nueva jornada'), {
            target: { value: 'census' }
        });
        fireEvent.change(screen.getByLabelText('Zona de la nueva jornada'), {
            target: { value: 'Barranco de Barbasena' }
        });
        fireEvent.click(screen.getByRole('button', { name: 'Crear' }));

        await waitFor(() => {
            expect(firestore.addDoc).toHaveBeenCalledWith(
                'artifacts/test-app/public/data/campaigns',
                expect.objectContaining({
                    name: 'Censo Barbasena 3/1',
                    campaignType: 'census',
                    zoneName: 'Barranco de Barbasena',
                    zoneId: 'barranco-de-barbasena',
                    collectedProtectorsCount: 0
                })
            );
        });

        fireEvent.click(screen.getByRole('button', { name: /Gestionar/i }));
        await waitFor(() => {
            expect(screen.getByRole('heading', { name: 'Jornada Serra del Molar' })).toBeInTheDocument();
        });

        fireEvent.change(screen.getByLabelText('Tipo de Actuación'), { target: { value: 'census' } });
        expect(firestore.updateDoc).toHaveBeenCalledWith(
            'artifacts/test-app/public/data/campaigns/camp-1',
            { campaignType: 'census' }
        );

        fireEvent.change(screen.getByLabelText('Zona / Parcela Habitual'), { target: { value: 'Serra del Molar' } });
        expect(firestore.updateDoc).toHaveBeenCalledWith(
            'artifacts/test-app/public/data/campaigns/camp-1',
            { zoneName: 'Serra del Molar', zoneId: 'serra-del-molar' }
        );

        fireEvent.click(screen.getByRole('button', { name: 'Sumar protector recogido' }));
        expect(firestore.updateDoc).toHaveBeenCalledWith(
            'artifacts/test-app/public/data/campaigns/camp-1',
            { collectedProtectorsCount: 1 }
        );
    });
});
