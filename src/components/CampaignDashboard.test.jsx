import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CampaignDashboard from './CampaignDashboard';
import * as firestore from 'firebase/firestore';

vi.mock('firebase/firestore', async () => {
    const actual = await vi.importActual('firebase/firestore');
    return {
        ...actual,
        collection: vi.fn((_db, ...segments) => segments.join('/')),
        doc: vi.fn((_db, ...segments) => segments.join('/')),
        query: vi.fn((target) => target),
        where: vi.fn((field, op, val) => ({ field, op, val })),
        onSnapshot: vi.fn((_q, cb) => {
            cb({ docs: [] });
            return vi.fn();
        }),
        addDoc: vi.fn(),
        updateDoc: vi.fn(),
        serverTimestamp: () => 'MOCK_TS'
    };
});

vi.mock('firebase/storage', () => ({
    ref: vi.fn(),
    uploadString: vi.fn(),
    getDownloadURL: vi.fn()
}));

vi.mock('./MapView', () => ({
    default: ({ logs, colorByStatus }) => (
        <div data-testid="map-view" data-colored={String(Boolean(colorByStatus))}>
            Map logs: {logs.length}
        </div>
    )
}));

describe('CampaignDashboard - Monitoring & Metadata', () => {
    const mockDb = {};
    const mockCampaign = {
        id: 'camp-1',
        name: 'Sierra de Elche',
        organizationName: 'ARBA Elx',
        locationName: 'Crevillent, Alicante',
        biome: 'Matorral semiárido mediterráneo',
        status: 'active',
        visibility: 'public',
        ownerId: 'owner-1',
        participants: ['user-1'],
        coordinates: { lat: 38.2661, lng: -0.6865 }
    };

    const mockSeeds = [
        { id: 's1', species: 'Ceratonia siliqua', treatment: 'Escarificación térmica', totalQuantity: 100 }
    ];

    const mockLogs = [
        {
            id: 'log-1',
            seedId: 's1',
            seedName: 'Ceratonia siliqua',
            markerCode: '26-12-P-014',
            markerColor: 'Naranja',
            microsite: 'Nodriza Viva',
            orientation: 'Norte',
            holeCount: 1,
            quantity: '2',
            location: { lat: 38.2661, lng: -0.6865, acc: 2 },
            timestamp: { seconds: 1700000000 }
        },
        {
            id: 'log-2',
            seedId: 's1',
            seedName: 'Tetraclinis articulata',
            markerCode: '26-12-P-015',
            microsite: 'Pino muerto / Rama caída',
            orientation: 'Sur con techo',
            holeCount: 1,
            quantity: '3',
            location: { lat: 38.2663, lng: -0.6867, acc: 2 },
            timestamp: { seconds: 1700000100 }
        }
    ];

    beforeEach(() => {
        vi.clearAllMocks();
        firestore.addDoc.mockResolvedValue({ id: 'chk-new' });
        firestore.updateDoc.mockResolvedValue();
        vi.spyOn(globalThis, 'fetch').mockResolvedValue({
            ok: true,
            json: async () => ({
                daily: {
                    precipitation_sum: [5.2, 10.3],
                    temperature_2m_max: [20.1, 22.4]
                }
            })
        });
    });

    it('renders organization metadata, opens monitoring radar, and saves a checkup review', async () => {
        render(
            <CampaignDashboard
                db={mockDb}
                appId="test-app"
                campaign={mockCampaign}
                user={{ uid: 'user-1', displayName: 'Lucía', isAnonymous: false }}
                userProfile={{ displayName: 'Lucía' }}
                logs={mockLogs}
                seeds={mockSeeds}
                onSelectRole={vi.fn()}
                onBack={vi.fn()}
                onLoginClick={vi.fn()}
                isSuperAdmin={false}
            />
        );

        expect(screen.getByText(/ARBA Elx/)).toBeInTheDocument();
        expect(screen.getByText(/Crevillent, Alicante/)).toBeInTheDocument();
        expect(screen.getByText('Matorral semiárido mediterráneo')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Seguimiento' }));

        await waitFor(() => {
            expect(screen.getByText('Cobertura Revisión')).toBeInTheDocument();
            expect(screen.getByText('15.5 mm')).toBeInTheDocument();
        });

        expect(screen.getByTestId('map-view')).toHaveAttribute('data-colored', 'true');

        fireEvent.click(screen.getAllByRole('button', { name: 'Revisar' })[0]);

        expect(screen.getByText('1. Estado Observado')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Guardar Revisión/i }));

        await waitFor(() => {
            expect(firestore.addDoc).toHaveBeenCalledTimes(1);
            expect(firestore.updateDoc).toHaveBeenCalledTimes(1);
        });

        expect(firestore.addDoc.mock.calls[0][1]).toMatchObject({
            campaignId: 'camp-1',
            logId: 'log-1',
            status: 'alive',
            survivingCount: 1,
            reviewerId: 'user-1',
            reviewerName: 'Lucía'
        });

        expect(firestore.updateDoc.mock.calls[0][1]).toMatchObject({
            lastCheckupStatus: 'alive',
            lastSurvivingCount: 1,
            checkupCount: 1,
            lastCheckupBy: 'Lucía'
        });
    }, 15000);

    it('filters radar by physical code, shows Semillistas metrics, cotyledon guide and inherits previous defaults', async () => {
        firestore.onSnapshot.mockImplementation((_q, cb) => {
            cb({
                docs: [
                    {
                        id: 'chk-t1',
                        data: () => ({
                            logId: 'log-1',
                            phase: 'T1',
                            status: 'alive',
                            survivingCount: 2,
                            sunlightSpringPct: 75,
                            sunlightSummerPct: 25,
                            weedCompetition: 2,
                            timestamp: { seconds: 1700000500 }
                        })
                    }
                ]
            });
            return vi.fn();
        });

        render(
            <CampaignDashboard
                db={mockDb}
                appId="test-app"
                campaign={mockCampaign}
                user={{ uid: 'user-1', displayName: 'Lucía', isAnonymous: false }}
                userProfile={{ displayName: 'Lucía' }}
                logs={mockLogs}
                seeds={mockSeeds}
                onSelectRole={vi.fn()}
                onBack={vi.fn()}
                onLoginClick={vi.fn()}
                isSuperAdmin={false}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Seguimiento' }));

        fireEvent.click(screen.getByRole('tab', { name: 'Analítica Semillistas' }));
        expect(await screen.findByText('% Emergencia (T1)')).toBeInTheDocument();
        expect(screen.getByText('Supervivencia 1 (Global)')).toBeInTheDocument();
        expect(screen.getByText('Supervivencia 2 (Estival)')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('tab', { name: 'Radar y Diana' }));
        const codeInput = screen.getByLabelText('Buscar punto por código físico o especie');
        fireEvent.change(codeInput, { target: { value: '014' } });

        expect(screen.getByText('26-12-P-014')).toBeInTheDocument();
        expect(screen.queryByText('26-12-P-015')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Revisar 1-toque 26-12-P-014/i }));

        expect(screen.getByText(/Pre-carga desde T1/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'T2' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'Primavera 75%' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'Verano 25%' })).toHaveAttribute('aria-pressed', 'true');

        fireEvent.click(screen.getByRole('button', { name: /Guía offline de cotiledones/i }));
        expect(screen.getByText('Exactamente 5 acículas cotiledonares')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Espigada \(falta de luz\)/i }));
        fireEvent.click(screen.getByRole('button', { name: /Escarda realizada/i }));
        fireEvent.click(screen.getByRole('button', { name: 'Conejo / Roedura' }));

        fireEvent.click(screen.getByRole('button', { name: /Guardar Revisión/i }));

        await waitFor(() => {
            expect(firestore.addDoc).toHaveBeenCalledTimes(1);
        });

        expect(firestore.addDoc.mock.calls[0][1]).toMatchObject({
            phase: 'T2',
            sunlightSpringPct: 75,
            sunlightSummerPct: 25,
            weedCompetition: 2,
            vigor: 'espigado_falta_luz',
            weeded15cm: true,
            causes: ['rabbit']
        });
    }, 15000);

    it('renders Botón Rojo hourly hydric balance metrics and saves a soil probe via updateDoc', async () => {
        const todayIso = new Date().toISOString().slice(0, 10);
        vi.spyOn(globalThis, 'fetch').mockResolvedValue({
            ok: true,
            json: async () => ({
                daily: {
                    precipitation_sum: [52],
                    temperature_2m_max: [16.5]
                },
                hourly: {
                    time: [
                        `${todayIso}T06:00`,
                        `${todayIso}T07:00`,
                        `${todayIso}T08:00`,
                        `${todayIso}T09:00`,
                        `${todayIso}T10:00`,
                        `${todayIso}T11:00`
                    ],
                    precipitation: [12, 8, 8, 8, 8, 8],
                    temperature_2m: [14, 14, 15, 15, 16, 16]
                }
            })
        });

        render(
            <CampaignDashboard
                db={mockDb}
                appId="test-app"
                campaign={{ ...mockCampaign, soilTexture: 'arenoso', altitudeMeters: 150, soilProbes: [] }}
                user={{ uid: 'owner-1', displayName: 'Lucía', isAnonymous: false }}
                userProfile={{ displayName: 'Lucía' }}
                logs={mockLogs}
                seeds={mockSeeds}
                onSelectRole={vi.fn()}
                onBack={vi.fn()}
                onLoginClick={vi.fn()}
                isSuperAdmin={false}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Seguimiento' }));
        fireEvent.click(screen.getByRole('tab', { name: 'Botón Rojo y Catas' }));

        expect(await screen.findByText('Inteligencia Hídrica · Semáforo Botón Rojo')).toBeInTheDocument();
        expect(await screen.findByText('49 mm')).toBeInTheDocument();
        expect(screen.getByText('49 cm')).toBeInTheDocument();
        expect(screen.getByText('Escorrentía: 3 mm')).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText('Profundidad frente húmedo (cm)'), { target: { value: '52' } });
        fireEvent.change(screen.getByLabelText('Notas de cata'), { target: { value: 'Barbasena surco' } });
        fireEvent.click(screen.getByRole('button', { name: 'Registrar Cata' }));

        await waitFor(() => {
            expect(firestore.updateDoc).toHaveBeenCalledWith(
                'artifacts/test-app/public/data/campaigns/camp-1',
                expect.objectContaining({
                    soilProbes: [
                        expect.objectContaining({
                            wetDepthCm: 52,
                            notes: 'Barbasena surco',
                            recordedBy: 'Lucía'
                        })
                    ]
                })
            );
        });
    });

    it('opens QField <1m centimetric bullseye mode (Diana) and 1-tap Web NFC checkup', async () => {
        const logsWithNfc = [
            ...mockLogs,
            {
                id: 'log-nfc',
                seedId: 's1',
                seedName: 'Pinus halepensis',
                markerCode: '26-12-P-099',
                markerType: 'biomarker_nfc',
                markerPlacement: 'north_50cm',
                nfcTagId: '04:AA:BB:CC',
                microsite: 'Pino muerto / Rama caída',
                orientation: 'Sur con techo',
                holeCount: 1,
                quantity: '2',
                location: { lat: 38.2661, lng: -0.6865, acc: 0.02, gnssSource: 'rtk_external', sampleCount: 5 },
                timestamp: { seconds: 1700000100 }
            }
        ];

        const originalGeolocation = window.navigator.geolocation;
        Object.defineProperty(global.navigator, 'geolocation', {
            configurable: true,
            value: {
                watchPosition: vi.fn((success) => {
                    success({ coords: { latitude: 38.2661, longitude: -0.6865, accuracy: 0.02 } });
                    return 77;
                }),
                clearWatch: vi.fn()
            }
        });

        window.NDEFReader = class MockNDEFReader {
            constructor() {
                this.listeners = {};
            }
            addEventListener(event, cb) {
                this.listeners[event] = cb;
            }
            scan() {
                setTimeout(() => {
                    this.listeners.reading?.({
                        serialNumber: '04:aa:bb:cc',
                        message: { records: [] }
                    });
                }, 0);
                return Promise.resolve();
            }
        };

        try {
            const { unmount } = render(
                <CampaignDashboard
                    db={mockDb}
                    appId="test-app"
                    campaign={mockCampaign}
                    user={{ uid: 'owner-1', displayName: 'Lucía', isAnonymous: false }}
                    userProfile={{ displayName: 'Lucía' }}
                    logs={logsWithNfc}
                    seeds={mockSeeds}
                    onSelectRole={vi.fn()}
                    onBack={vi.fn()}
                    onLoginClick={vi.fn()}
                    isSuperAdmin={false}
                />
            );

            fireEvent.click(screen.getByRole('button', { name: 'Seguimiento' }));

            const dianaButtons = screen.getAllByRole('button', { name: 'Diana' });
            fireEvent.click(dianaButtons[dianaButtons.length - 1]);

            const bullseye = screen.getByLabelText('Diana centimétrica QField');
            expect(bullseye).toBeInTheDocument();
            expect(bullseye).toHaveTextContent('RTK FIX (< 5 cm)');
            expect(bullseye).toHaveTextContent('+50 cm Norte');
            expect(bullseye).toHaveTextContent('Sobre el objetivo');

            fireEvent.click(screen.getByRole('button', { name: 'Cerrar Diana' }));
            expect(screen.queryByLabelText('Diana centimétrica QField')).not.toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: /Escanear NFC/i }));

            expect(await screen.findByRole('button', { name: /Guardar Revisión/i })).toBeInTheDocument();
            expect(screen.getByText(/Punto localizado vía NFC: 26-12-P-099/i)).toBeInTheDocument();
            unmount();
        } finally {
            Object.defineProperty(global.navigator, 'geolocation', {
                configurable: true,
                value: originalGeolocation
            });
            delete window.NDEFReader;
        }
    }, 15000);

    it('unlocks census action without assigned seed lots, updates collected protectors counter, and displays sapling details', async () => {
        const onSelectRoleMock = vi.fn();
        const censusCampaign = {
            ...mockCampaign,
            campaignType: 'census',
            zoneId: 'barranco-barbasena',
            zoneName: 'Barranco Barbasena',
            collectedProtectorsCount: 3
        };
        const censusLogs = [
            {
                id: 'c-log-1',
                seedId: 'census_algarrobo',
                seedName: 'Algarrobo',
                materialType: 'sapling',
                recordOrigin: 'baseline_census',
                saplingSize: 'large',
                alcorqueStatus: 'reparado',
                protectorStatus: 'retirado',
                protectorType: 'plastico',
                lastCheckupStatus: 'alive',
                lastSurvivingCount: 1,
                holeCount: 1,
                userName: 'Rubén',
                location: { lat: 38.2661, lng: -0.6865, acc: 1.5 },
                timestamp: { seconds: 1700000200 }
            }
        ];

        render(
            <CampaignDashboard
                db={mockDb}
                appId="test-app"
                campaign={censusCampaign}
                user={{ uid: 'owner-1', displayName: 'Lucía', isAnonymous: false }}
                userProfile={{ displayName: 'Lucía' }}
                logs={censusLogs}
                seeds={[]}
                onSelectRole={onSelectRoleMock}
                onBack={vi.fn()}
                onLoginClick={vi.fn()}
                isSuperAdmin={false}
            />
        );

        expect(screen.getByText('Censo Zona')).toBeInTheDocument();
        expect(screen.getByText('Barranco Barbasena')).toBeInTheDocument();
        expect(screen.getByText('plantón vivo')).toBeInTheDocument();
        expect(screen.getByTestId('collected-protectors-value')).toHaveTextContent('3');

        fireEvent.click(screen.getByRole('button', { name: /Censar Plantón/i }));
        expect(onSelectRoleMock).toHaveBeenCalledWith('sower', 'form');

        fireEvent.click(screen.getByRole('button', { name: 'Sumar 5 protectores recogidos' }));
        expect(screen.getByTestId('collected-protectors-value')).toHaveTextContent('8');
        await waitFor(() => {
            expect(firestore.updateDoc).toHaveBeenCalledWith(
                'artifacts/test-app/public/data/campaigns/camp-1',
                { collectedProtectorsCount: 8 }
            );
        });

        fireEvent.click(screen.getByRole('button', { name: 'Lista' }));
        fireEvent.click(screen.getByRole('heading', { name: 'Algarrobo' }));

        expect(await screen.findByText('Censo Base Vivo')).toBeInTheDocument();
        expect(screen.getByText(/Consolidado \(> 80 cm\)/)).toBeInTheDocument();
        expect(screen.getByText(/Reparado hoy/)).toBeInTheDocument();
        expect(screen.getByText(/Retirado hoy \(Plástico\)/)).toBeInTheDocument();
    });
});
