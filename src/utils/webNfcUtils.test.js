import { describe, expect, it, vi } from 'vitest';
import {
    findLogByNfcTag,
    isWebNfcSupported,
    normalizeNfcTagId,
    scanNfcTagOnce
} from './webNfcUtils';

describe('webNfcUtils', () => {
    it('normalizes NFC serial numbers and detects browser support safely', () => {
        expect(normalizeNfcTagId(' 04:a1:b2:c3 ')).toBe('04:A1:B2:C3');
        expect(normalizeNfcTagId('')).toBe('');
        expect(isWebNfcSupported({})).toBe(false);
        expect(isWebNfcSupported({ NDEFReader: class MockReader {} })).toBe(true);
    });

    it('reads a single NFC tag via NDEFReader mock and resolves normalized UID + text record', async () => {
        class MockNDEFReader {
            constructor() {
                this.listeners = {};
            }
            addEventListener(event, cb) {
                this.listeners[event] = cb;
            }
            scan() {
                setTimeout(() => {
                    this.listeners.reading({
                        serialNumber: '04:f1:22:ab',
                        message: {
                            records: [
                                {
                                    recordType: 'text',
                                    encoding: 'utf-8',
                                    data: new TextEncoder().encode('ELX-26-P-004')
                                }
                            ]
                        }
                    });
                }, 0);
                return Promise.resolve();
            }
        }

        const result = await scanNfcTagOnce({ NDEFReaderClass: MockNDEFReader, timeoutMs: 2000 });
        expect(result).toEqual({
            serialNumber: '04:F1:22:AB',
            textRecord: 'ELX-26-P-004'
        });

        await expect(scanNfcTagOnce({ NDEFReaderClass: null })).rejects.toThrow(/Web NFC/i);
    });

    it('matches field sowing logs by nfcTagId or fallback markerCode', () => {
        const logs = [
            { id: 'log-1', markerCode: 'ELX-26-P-001', nfcTagId: '04:A1:B2:C3' },
            { id: 'log-2', markerCode: 'ELX-26-C-002', nfcTagId: null }
        ];

        expect(findLogByNfcTag(logs, '04:a1:b2:c3')?.id).toBe('log-1');
        expect(findLogByNfcTag(logs, 'elx-26-c-002')?.id).toBe('log-2');
        expect(findLogByNfcTag(logs, 'UNKNOWN')).toBeNull();
    });
});
