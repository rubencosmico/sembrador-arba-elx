import { describe, it, expect } from 'vitest';
import { spreadOverlappingCoordinates } from './mapLayers';

describe('spreadOverlappingCoordinates', () => {
    it('keeps separated coordinates untouched without marking them as spread', () => {
        const items = [
            { id: 'a', lat: 38.2661, lng: -0.6865 },
            { id: 'b', lat: 38.2700, lng: -0.6900 }
        ];

        const result = spreadOverlappingCoordinates(items, (i) => [i.lat, i.lng], {
            thresholdMeters: 25,
            radiusMeters: 35
        });

        expect(result).toHaveLength(2);
        expect(result[0]).toMatchObject({ item: items[0], lat: 38.2661, lng: -0.6865, isSpread: false });
        expect(result[1]).toMatchObject({ item: items[1], lat: 38.2700, lng: -0.6900, isSpread: false });
    });

    it('spreads identical or overlapping coordinates into distinct positions without mutating input', () => {
        const item1 = { id: 'c1', coordinates: { lat: 38.2661, lng: -0.6865 } };
        const item2 = { id: 'c2', coordinates: { lat: 38.26612, lng: -0.68651 } };
        const item3 = { id: 'invalid', coordinates: { lat: null, lng: null } };

        const result = spreadOverlappingCoordinates(
            [item1, item2, item3],
            (i) => i.coordinates,
            { thresholdMeters: 25, radiusMeters: 35 }
        );

        expect(result).toHaveLength(2);
        expect(result[0].isSpread).toBe(true);
        expect(result[1].isSpread).toBe(true);
        expect([result[0].lat, result[0].lng]).not.toEqual([result[1].lat, result[1].lng]);
        expect(result[0].originalLat).toBe(38.2661);
        expect(item1.coordinates.lat).toBe(38.2661);
        expect(item2.coordinates.lat).toBe(38.26612);
    });
});
