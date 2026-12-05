export const SCALE_PRECISION_RULES = [
    { precisionG: 0.01, label: 'Báscula 0,01 g', minSampleG: 20 },
    { precisionG: 0.001, label: 'Báscula 0,001 g', minSampleG: 2 },
    { precisionG: 0.0001, label: 'Báscula analítica 0,0001 g', minSampleG: 0.2 }
];

export const MICROWAVE_2026_STEPS = [
    'Distribuir muestra en corona (donut) entre 2 platos sin papel absorbente.',
    'Ciclo 1: 4 min y pesar inmediatamente.',
    'Ciclo 2: 2 min y pesar.',
    'Ciclos de 1 min hasta peso constante (variación ≤ 0,05 g).'
];

export const calculateMoistureContent = ({
    wetWeightG,
    dryWeightG,
    basis = 'fw',
    scalePrecisionG = 0.01
} = {}) => {
    const wet = Number(wetWeightG);
    const dry = Number(dryWeightG);
    if (!Number.isFinite(wet) || !Number.isFinite(dry) || wet <= 0 || dry <= 0 || dry > wet) {
        return null;
    }

    const mcPct = basis === 'dw'
        ? ((wet - dry) / dry) * 100
        : ((wet - dry) / wet) * 100;

    const precisionRule =
        SCALE_PRECISION_RULES.find((r) => r.precisionG === Number(scalePrecisionG)) ||
        SCALE_PRECISION_RULES[0];

    return {
        mcPct: Number(mcPct.toFixed(2)),
        basis,
        waterWeightG: Number((wet - dry).toFixed(3)),
        minSampleG: precisionRule.minSampleG,
        sampleWeightValid: wet >= precisionRule.minSampleG
    };
};

export const evaluateMicrowaveCycles = ({
    initialWetG,
    cycleWeightsG = [],
    targetMcFw = 40,
    witnessRatePctPerHour = 0.06
} = {}) => {
    const wet = Number(initialWetG);
    const valid = (cycleWeightsG || [])
        .map(Number)
        .filter((w) => Number.isFinite(w) && w > 0);

    if (!Number.isFinite(wet) || wet <= 0 || valid.length === 0) {
        return null;
    }

    const dryWeightG = valid[valid.length - 1];
    const lastDeltaG = valid.length >= 2
        ? Number(Math.abs(valid[valid.length - 1] - valid[valid.length - 2]).toFixed(3))
        : null;
    const isConstantWeight = lastDeltaG !== null && lastDeltaG <= 0.05;

    const currentMcFw = calculateMoistureContent({
        wetWeightG: wet,
        dryWeightG,
        basis: 'fw'
    });

    const target = Number(targetMcFw);
    const rate = Number(witnessRatePctPerHour);
    const estimatedDryingHours =
        currentMcFw && Number.isFinite(target) && Number.isFinite(rate) && rate > 0 && currentMcFw.mcPct > target
            ? Number(((currentMcFw.mcPct - target) / rate).toFixed(1))
            : 0;

    return {
        dryWeightG,
        lastDeltaG,
        isConstantWeight,
        currentMcFwPct: currentMcFw?.mcPct ?? null,
        targetMcFw: Number.isFinite(target) ? target : 40,
        estimatedDryingHours
    };
};

export const estimateAcornRehydration = ({
    currentMcFw,
    targetMcFw = 44,
    tempC = 4
} = {}) => {
    const current = Number(currentMcFw);
    const target = Number(targetMcFw);
    const temp = Number(tempC);
    if (!Number.isFinite(current) || current < 0 || current > 100) {
        return null;
    }

    const validTemp = Number.isFinite(temp) ? temp : 4;
    const validTarget = Number.isFinite(target) ? target : 44;
    const ratePctPerDay = validTemp <= 8 ? 0.15 : validTemp >= 18 ? 0.3 : 0.25;
    const isLethalRisk = current < 40;
    const deficitPct = Number(Math.max(0, validTarget - current).toFixed(2));
    const daysNeeded = deficitPct > 0 ? Number((deficitPct / ratePctPerDay).toFixed(1)) : 0;

    let recommendation = 'Humedad óptima para almacenamiento o siembra directa en suelo húmedo.';
    if (isLethalRisk) {
        recommendation =
            'Por debajo de 40 %mcfw hay riesgo letal: iniciar rehidratación controlada o remojo en agua fría de inmediato.';
    } else if (deficitPct > 0) {
        recommendation =
            validTemp <= 8
                ? `Rehidratar en cámara/nevera a ${validTemp} °C (~${daysNeeded} d) o acelerar con remojo previo (máx. 4,5 días).`
                : `Remojo controlado a ${validTemp} °C durante ~${daysNeeded} d hasta alcanzar ${validTarget} %mcfw sin pudrición.`;
    }

    return {
        currentMcFw: current,
        targetMcFw: validTarget,
        tempC: validTemp,
        ratePctPerDay,
        deficitPct,
        daysNeeded,
        isLethalRisk,
        recommendation
    };
};
