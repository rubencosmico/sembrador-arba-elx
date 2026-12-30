import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import SowingForm from './SowingForm';
import {
    DEFAULT_MAP_LAYER,
    MAP_LAYERS,
    formatGpsAccuracy,
    nudgeCoordinates
} from '../utils/mapLayers';
import { HYDROGEL_WARNING, generateNextMarkerCode } from '../utils/sowingUtils';

describe('mapLayers utilities', () => {
    it('uses PNOA satellite as default layer with zoom headroom to 22', () => {
        expect(DEFAULT_MAP_LAYER).toBe('pnoa');
        expect(MAP_LAYERS.pnoa.maxNativeZoom).toBe(19);
        expect(MAP_LAYERS.pnoa.maxZoom).toBe(22);
        expect(MAP_LAYERS.esri.maxZoom).toBe(22);
        expect(MAP_LAYERS.osm.maxZoom).toBe(22);
    });

    it('formats sub-meter accuracy in centimeters and meter-level in meters', () => {
        expect(formatGpsAccuracy(0.35)).toBe('35 cm');
        expect(formatGpsAccuracy(4.24)).toBe('4.2 m');
        expect(formatGpsAccuracy(12.4)).toBe('12 m');
        expect(formatGpsAccuracy(null)).toBe('--');
    });

    it('nudges coordinates by ~25 cm in cardinal directions', () => {
        const startLat = 38.2661;
        const startLng = -0.6865;

        const north = nudgeCoordinates(startLat, startLng, 'N', 0.25);
        expect(north.lat).toBeGreaterThan(startLat);
        expect(north.lng).toBe(startLng);
        expect(north.lat - startLat).toBeCloseTo(0.0000023, 6);

        const east = nudgeCoordinates(startLat, startLng, 'E', 0.25);
        expect(east.lat).toBe(startLat);
        expect(east.lng).toBeGreaterThan(startLng);
    });
});

describe('SowingForm', () => {
    const mockSeeds = [
        { id: '1', species: 'Quercus ilex', provider: 'Vivero A' },
        { id: '2', species: 'Pinus halepensis', provider: 'Vivero B' }
    ];

    const originalGeolocation = global.navigator.geolocation;

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    afterEach(() => {
        Object.defineProperty(global.navigator, 'geolocation', {
            configurable: true,
            value: originalGeolocation
        });
    });

    it('renders correctly with given seeds', () => {
        render(
            <SowingForm
                initialData={null}
                seeds={mockSeeds}
                onSave={vi.fn()}
                onCancel={vi.fn()}
                isSaving={false}
            />
        );

        expect(screen.getByText('1. ¿Qué estás sembrando?')).toBeInTheDocument();
        expect(screen.getByText('Quercus ilex')).toBeInTheDocument();
        expect(screen.getByText('Pinus halepensis')).toBeInTheDocument();
    });

    it('captures GPS via watchPosition, allows 25cm nudge & layer switching, and saves only lat/lng/acc', async () => {
        let watchCallback = null;
        const watchPositionMock = vi.fn((successCb) => {
            watchCallback = successCb;
            successCb({
                coords: { latitude: 38.2661, longitude: -0.6865, accuracy: 8.4 }
            });
            return 42;
        });
        const clearWatchMock = vi.fn();

        Object.defineProperty(global.navigator, 'geolocation', {
            configurable: true,
            value: {
                watchPosition: watchPositionMock,
                clearWatch: clearWatchMock,
                getCurrentPosition: vi.fn()
            }
        });

        const onSaveMock = vi.fn().mockResolvedValue(undefined);

        render(
            <SowingForm
                initialData={null}
                seeds={mockSeeds}
                existingLogs={[
                    {
                        id: 'other-1',
                        seedName: 'Olea europaea',
                        holeCount: 2,
                        location: { lat: 38.26615, lng: -0.68645, acc: 5 }
                    }
                ]}
                onSave={onSaveMock}
                onCancel={vi.fn()}
                isSaving={false}
            />
        );

        // Activate GPS stabilization
        fireEvent.click(screen.getByText('Activar GPS'));

        expect(watchPositionMock).toHaveBeenCalledTimes(1);
        expect(await screen.findByText('GPS OK (8.4 m)')).toBeInTheDocument();

        // Precision satellite map opens automatically with IGN Satellite active by default
        const ignButton = screen.getByRole('button', { name: 'Satélite (IGN)' });
        const osmButton = screen.getByRole('button', { name: 'Callejero' });
        expect(ignButton).toHaveAttribute('aria-pressed', 'true');
        expect(osmButton).toHaveAttribute('aria-pressed', 'false');

        // Layer switcher changes layer cleanly
        fireEvent.click(osmButton);
        expect(osmButton).toHaveAttribute('aria-pressed', 'true');
        expect(ignButton).toHaveAttribute('aria-pressed', 'false');

        // Subsequent improved sub-meter RTK reading updates location & displays cm
        act(() => {
            watchCallback({
                coords: { latitude: 38.2662, longitude: -0.6866, accuracy: 0.45 }
            });
        });
        expect(await screen.findByText('GPS OK (45 cm)')).toBeInTheDocument();

        // User nudges the point 25 cm North
        fireEvent.click(screen.getByRole('button', { name: 'Mover 25 cm al Norte' }));
        expect(screen.getByText('Ajuste manual')).toBeInTheDocument();

        // Another GPS tick arrives, should NOT overwrite user's manually adjusted pin
        act(() => {
            watchCallback({
                coords: { latitude: 38.267, longitude: -0.687, accuracy: 5 }
            });
        });

        // Recentrar en GPS restores the latest raw GPS fix and clears manual flag
        fireEvent.click(screen.getByRole('button', { name: /Recentrar en GPS/i }));
        expect(screen.queryByText('Ajuste manual')).not.toBeInTheDocument();

        // Nudge again 25 cm North from latest GPS fix (38.267, -0.687) before saving
        fireEvent.click(screen.getByRole('button', { name: 'Mover 25 cm al Norte' }));
        expect(screen.getByText('Ajuste manual')).toBeInTheDocument();

        // Select seed and submit
        fireEvent.click(screen.getByText('Quercus ilex'));
        fireEvent.click(screen.getByText('Registrar Siembra'));

        await waitFor(() => {
            expect(onSaveMock).toHaveBeenCalledTimes(1);
        });

        const savedPayload = onSaveMock.mock.calls[0][0];
        const expectedNorth = nudgeCoordinates(38.267, -0.687, 'N', 0.25);

        expect(Object.keys(savedPayload.location).sort()).toEqual(['acc', 'lat', 'lng']);
        expect(savedPayload.location.lat).toBeCloseTo(expectedNorth.lat, 6);
        expect(savedPayload.location.lng).toBeCloseTo(expectedNorth.lng, 6);
        expect(savedPayload.location.acc).toBe(5);
        expect(clearWatchMock).toHaveBeenCalledWith(42);
    }, 15000);

    it('shows species depth guidance, autogenerates AA-MM-T-NNN marker, warns on substrate hydrogel & subzone, and emits new P0.2 fields', async () => {
        const currentFirst = generateNextMarkerCode([], { treatmentCode: 'P' });
        const prefix = currentFirst.slice(0, -3);
        const existingCode = `${prefix}004`;
        const expectedNextCode = `${prefix}005`;

        const seedsWithTreatment = [
            { id: '1', species: 'Quercus ilex', provider: 'Vivero A', treatment: 'Hidropriming 24h' },
            { id: '2', species: 'Pinus halepensis', provider: 'Vivero B' }
        ];
        const onSaveMock = vi.fn().mockResolvedValue(undefined);

        render(
            <SowingForm
                initialData={null}
                seeds={seedsWithTreatment}
                existingLogs={[{ id: 'prev-1', markerCode: existingCode }]}
                onSave={onSaveMock}
                onCancel={vi.fn()}
                isSaving={false}
            />
        );

        fireEvent.click(screen.getByText('Quercus ilex'));
        expect(screen.getByText('Profundidad recomendada:')).toBeInTheDocument();
        expect(screen.getByText(/3–4 cm/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Opciones avanzadas/i }));
        fireEvent.click(screen.getByRole('button', { name: /Autogenerar/i }));
        expect(screen.getByLabelText('Código físico de marcador')).toHaveValue(expectedNextCode);

        fireEvent.click(screen.getByRole('button', { name: 'Naranja' }));
        fireEvent.click(screen.getByRole('button', { name: 'Pino muerto / Rama caída' }));
        expect(screen.getByText(/Modo Subzona compartido/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Sur con techo' }));
        fireEvent.click(screen.getByRole('button', { name: 'Sustrato' }));
        expect(screen.getByText(HYDROGEL_WARNING)).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Técnico \/ Formado/i }));
        fireEvent.click(screen.getByText('Registrar Siembra'));

        await waitFor(() => {
            expect(onSaveMock).toHaveBeenCalledTimes(1);
        });

        const payload = onSaveMock.mock.calls[0][0];
        expect(payload.markerCode).toBe(expectedNextCode);
        expect(payload.markerColor).toBe('Naranja');
        expect(payload.sowerExperience).toBe('tecnico');
        expect(payload.microsite).toBe('Pino muerto / Rama caída');
        expect(payload.orientation).toBe('Sur con techo');
        expect(payload.withSubstrate).toBe(true);
    }, 15000);

    it('supports RTK FIX badge, 5s sample averaging, optional RTK lock, physical marker catalog and Web NFC scanning', async () => {
        const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
        const clearWatchMock = vi.fn();
        let watchCallIndex = 0;

        Object.defineProperty(global.navigator, 'geolocation', {
            configurable: true,
            value: {
                watchPosition: vi.fn((success) => {
                    watchCallIndex += 1;
                    if (watchCallIndex === 1) {
                        success({ coords: { latitude: 38.266, longitude: -0.686, accuracy: 12 } });
                    } else {
                        for (let i = 0; i < 5; i += 1) {
                            success({ coords: { latitude: 38.2661, longitude: -0.6865, accuracy: 0.02 } });
                        }
                    }
                    return watchCallIndex;
                }),
                clearWatch: clearWatchMock,
                getCurrentPosition: vi.fn()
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
                        serialNumber: '04:a1:b2:c3',
                        message: { records: [] }
                    });
                }, 0);
                return Promise.resolve();
            }
        };

        try {
            const onSaveMock = vi.fn().mockResolvedValue(undefined);
            render(
                <SowingForm
                    seeds={mockSeeds}
                    onSave={onSaveMock}
                    onCancel={vi.fn()}
                    isSaving={false}
                />
            );

            fireEvent.click(screen.getByText('Quercus ilex'));
            fireEvent.click(screen.getByRole('button', { name: /Activar GPS/i }));
            fireEvent.click(screen.getByRole('button', { name: /Bloqueo RTK/i }));

            fireEvent.click(screen.getByText('Registrar Siembra'));
            expect(screen.getByRole('alert')).toHaveTextContent(/Bloqueo RTK activo/i);
            expect(onSaveMock).not.toHaveBeenCalled();

            fireEvent.click(screen.getByRole('button', { name: /Promediar 5 s/i }));

            expect(screen.getByText('RTK FIX (< 5 cm)')).toBeInTheDocument();
            expect(screen.getByText('Promedio 5 muestras')).toBeInTheDocument();

            fireEvent.click(screen.getByRole('button', { name: /Opciones avanzadas/i }));
            fireEvent.change(screen.getByLabelText('Tipo de marcador físico'), {
                target: { value: 'biomarker_nfc' }
            });
            fireEvent.change(screen.getByLabelText('Posición del marcador físico'), {
                target: { value: 'north_50cm' }
            });

            fireEvent.click(screen.getByRole('button', { name: /Escanear NFC/i }));
            await waitFor(() => {
                expect(screen.getByLabelText('ID de etiqueta NFC')).toHaveValue('04:A1:B2:C3');
            });

            fireEvent.click(screen.getByText('Registrar Siembra'));
            await waitFor(() => {
                expect(onSaveMock).toHaveBeenCalledTimes(1);
            });

            const payload = onSaveMock.mock.calls[0][0];
            expect(payload.markerType).toBe('biomarker_nfc');
            expect(payload.markerPlacement).toBe('north_50cm');
            expect(payload.nfcTagId).toBe('04:A1:B2:C3');
            expect(payload.location.gnssSource).toBe('rtk_external');
            expect(payload.location.sampleCount).toBe(5);
            expect(payload.location.acc).toBeLessThanOrEqual(0.05);
        } finally {
            alertSpy.mockRestore();
            delete window.NDEFReader;
        }
    });

    it('renders census mode with species catalog/custom input, size/alcorque/protector+type chips, and duplicate warning < 1.5m', async () => {
        const onSaveMock = vi.fn().mockResolvedValue(undefined);
        const existingCampaignLogs = [
            {
                id: 'other-sapling',
                seedId: 'census_algarrobo',
                seedName: 'Algarrobo',
                saplingSize: 'large',
                userId: 'other-user',
                userName: 'Marta',
                location: { lat: 38.2661, lng: -0.6865, acc: 1.5 }
            }
        ];

        render(
            <SowingForm
                initialData={{
                    location: { lat: 38.266105, lng: -0.6865, acc: 1.2 }
                }}
                seeds={[]}
                campaignType="census"
                campaignLogs={existingCampaignLogs}
                currentUserId="me-1"
                onSave={onSaveMock}
                onCancel={vi.fn()}
                isSaving={false}
            />
        );

        expect(screen.getByText('1. Especie del plantón vivo')).toBeInTheDocument();
        expect(screen.queryByText('Cantidad de Golpes')).not.toBeInTheDocument();
        expect(screen.queryByText('Semillas por Hoyo')).not.toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent(/Posible duplicado/i);
        expect(screen.getByRole('alert')).toHaveTextContent(/Marta/i);

        const searchInput = screen.getByLabelText('1. Especie del plantón vivo');
        fireEvent.change(searchInput, { target: { value: 'Acebuche raro' } });
        fireEvent.click(screen.getByRole('button', { name: /\+ Usar "Acebuche raro" como otra especie/i }));

        fireEvent.click(screen.getByRole('button', { name: /Joven \(25–80 cm\)/i }));
        fireEvent.click(screen.getByRole('button', { name: 'Reparado hoy' }));
        expect(screen.queryByText('Tipo de protector')).not.toBeInTheDocument();

        fireEvent.click(screen.getAllByRole('button', { name: 'Buen estado' })[1]);
        expect(screen.getByText('Tipo de protector')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Dañado / Reponer' }));
        expect(screen.getByText('Tipo de protector')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Cartón' }));
        fireEvent.click(screen.getByRole('button', { name: 'Plástico' }));
        fireEvent.click(screen.getByRole('button', { name: 'Sin protector' }));
        expect(screen.queryByText('Tipo de protector')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Retirado hoy' }));
        fireEvent.click(screen.getByRole('button', { name: 'Cartón' }));

        fireEvent.change(screen.getByLabelText('Notas (Opcional)'), {
            target: { value: 'Rebrote basal vigoroso' }
        });

        fireEvent.click(screen.getByRole('button', { name: /Actualizar Plantón|Guardar Plantón Vivo/i }));

        await waitFor(() => {
            expect(onSaveMock).toHaveBeenCalledTimes(1);
        });

        const payload = onSaveMock.mock.calls[0][0];
        expect(payload).toMatchObject({
            seedId: 'census_acebuche-raro',
            seedName: 'Acebuche raro',
            holeCount: 1,
            quantity: '1',
            saplingSize: 'medium',
            alcorqueStatus: 'reparado',
            protectorStatus: 'retirado',
            protectorType: 'carton',
            notes: 'Rebrote basal vigoroso'
        });
    });
});
