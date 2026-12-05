export const normalizeNfcTagId = (rawId) => (
    String(rawId || '')
        .trim()
        .replace(/\s+/g, '')
        .toUpperCase()
);

export const isWebNfcSupported = (win = typeof window !== 'undefined' ? window : undefined) => (
    Boolean(win && typeof win.NDEFReader === 'function')
);

const extractTextFromRecord = (record) => {
    if (!record || record.recordType !== 'text' || !record.data) return '';
    try {
        const encoding = record.encoding || 'utf-8';
        return new TextDecoder(encoding).decode(record.data).trim();
    } catch {
        return '';
    }
};

export const scanNfcTagOnce = async ({ timeoutMs = 15000, NDEFReaderClass } = {}) => {
    const ReaderCtor = NDEFReaderClass || (typeof window !== 'undefined' ? window.NDEFReader : null);
    if (typeof ReaderCtor !== 'function') {
        throw new Error('Este navegador no soporta Web NFC (requiere Chrome en Android con HTTPS).');
    }

    const reader = new ReaderCtor();
    const controller = new AbortController();

    return new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            controller.abort();
            reject(new Error('Tiempo de espera agotado al acercar la etiqueta NFC.'));
        }, timeoutMs);

        const cleanup = () => {
            clearTimeout(timer);
            controller.abort();
        };

        reader.addEventListener('reading', (event) => {
            if (settled) return;
            settled = true;
            cleanup();

            const records = Array.from(event?.message?.records || []);
            const textRecord = records.map(extractTextFromRecord).find(Boolean) || '';
            const serialNumber = normalizeNfcTagId(event?.serialNumber || textRecord);

            if (!serialNumber) {
                reject(new Error('Etiqueta NFC leída sin número de serie ni texto identificador.'));
                return;
            }
            resolve({ serialNumber, textRecord });
        });

        reader.addEventListener('readingerror', () => {
            if (settled) return;
            settled = true;
            cleanup();
            reject(new Error('No se pudo leer la etiqueta NFC. Acércala más a la antena trasera.'));
        });

        Promise.resolve(reader.scan({ signal: controller.signal })).catch((err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            reject(err instanceof Error ? err : new Error('Error iniciando lector Web NFC.'));
        });
    });
};

export const findLogByNfcTag = (logs = [], scannedValue) => {
    const normalized = normalizeNfcTagId(scannedValue);
    if (!normalized) return null;

    return (logs || []).find((log) => {
        const tagMatch = normalizeNfcTagId(log?.nfcTagId) === normalized;
        const codeMatch = normalizeNfcTagId(log?.markerCode) === normalized;
        return tagMatch || codeMatch;
    }) || null;
};
