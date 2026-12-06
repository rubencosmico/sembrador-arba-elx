import React from 'react';
import { ArrowLeft, MapPin, Target, Check, Radio, Crosshair, Droplets, FlaskConical, Zap } from 'lucide-react';

const ManualView = ({ onBack, onClose }) => {
    const handleClose = onBack || onClose || (() => {});
    return (
        <div className="absolute inset-0 bg-[#f1f5f0] z-50 overflow-y-auto animate-slideRight">
            <header className="glass-card sticky top-0 z-30 px-4 sm:px-6 py-4 flex items-center gap-4 border-b border-emerald-200 shadow-sm">
                <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Volver al formulario de siembra"
                    className="w-11 h-11 bg-white rounded-full flex items-center justify-center text-emerald-950 shadow-sm border border-emerald-200 active:scale-95 transition-all"
                >
                    <ArrowLeft size={20} />
                </button>
                <h1 className="text-xl font-extrabold text-emerald-950">Manual Rápido de Campo</h1>
            </header>

            <main className="p-5 sm:p-6 pb-24 space-y-6 max-w-2xl mx-auto">
                <div className="bg-white p-5 rounded-3xl border border-emerald-200 shadow-sm">
                    <p className="text-emerald-950 font-medium text-base leading-relaxed">
                        Guía práctica de <strong className="font-black">Sembrador ARBA Elx</strong> para registrar siembras con precisión submétrica/RTK, hacer seguimiento longitudinal y consultar protocolos de semillas.
                    </p>
                </div>

                <section className="space-y-3">
                    <h2 className="text-base font-black text-emerald-950 uppercase tracking-tight flex items-center gap-2">
                        <span className="w-7 h-7 bg-emerald-700 text-white rounded-full flex items-center justify-center text-xs font-black">1</span>
                        Siembra Ágil en Serie (Modo Sticky)
                    </h2>
                    <div className="bg-amber-50 rounded-2xl p-5 border border-amber-300 shadow-sm space-y-2.5 text-sm text-amber-950">
                        <p className="font-bold flex items-center gap-2">
                            <Zap size={16} className="text-amber-700 shrink-0" />
                            <span>Trabaja con 1 especie y 1 estrategia por tanda</span>
                        </p>
                        <ul className="space-y-2 leading-relaxed">
                            <li><strong>Modo Serie (Sticky):</strong> actívalo arriba en el formulario; tras guardar un golpe mantiene especie, micrositio, orientación y color, y avanza al siguiente código físico.</li>
                            <li><strong>Sustrato sin hidrogel:</strong> si marcas sustrato, recuerda nunca mezclarlo con hidrogel ni polímeros hidratados.</li>
                            <li><strong>Sin cobertura:</strong> no cierres la pestaña; las siembras y fotos quedan en cola local y suben al recuperar señal.</li>
                        </ul>
                    </div>
                </section>

                <section className="space-y-3">
                    <h2 className="text-base font-black text-emerald-950 uppercase tracking-tight flex items-center gap-2">
                        <span className="w-7 h-7 bg-emerald-700 text-white rounded-full flex items-center justify-center text-xs font-black">2</span>
                        Marcaje Físico (`AA-MM-T-NNN`), NFC y GPS/RTK
                    </h2>
                    <div className="space-y-3">
                        <div className="bg-white p-5 rounded-3xl border border-emerald-200 shadow-sm space-y-2 text-sm text-emerald-900">
                            <h3 className="font-bold text-emerald-950 flex items-center gap-2">
                                <Target size={18} className="text-emerald-700 shrink-0" />
                                <span>Código Físico, Balizas y Web NFC</span>
                            </h3>
                            <p>Usa códigos <span className="font-mono font-bold">AA-MM-T-NNN</span> (<span className="font-bold">P</span> Priming / <span className="font-bold">C</span> Control) o pulsa <strong>Autogenerar</strong>. Puedes registrar tipo de cono/estaca, posición (p. ej. <em>+50 cm Norte anti-escarda</em>) y escanear chips <strong>NFC NTAG213</strong> en Chrome Android.</p>
                        </div>

                        <div className="bg-white p-5 rounded-3xl border border-emerald-200 shadow-sm space-y-2 text-sm text-emerald-900">
                            <h3 className="font-bold text-emerald-950 flex items-center gap-2">
                                <MapPin size={18} className="text-emerald-700 shrink-0" />
                                <span>GPS Submétrico y GNSS RTK (&lt; 5 cm)</span>
                            </h3>
                            <p>Pulsa <strong>Activar GPS</strong> para escucha continua. Puedes usar <strong>Promediar 5 s</strong> para mejorar precisión, abrir <strong>Situar / Afinar en mapa</strong> (ortofoto PNOA + cruceta de <strong>25 cm / 1 m</strong>) o activar <strong>Bloqueo RTK</strong> si llevas receptor externo vía Mock Locations (ERVA/IGN).</p>
                            <div className="inline-flex items-center gap-2 text-xs font-bold bg-emerald-100 text-emerald-950 px-3 py-1.5 rounded-lg">
                                <Check size={14} /> Verifica «GPS OK» o «RTK FIX (&lt; 5 cm)» antes de guardar
                            </div>
                        </div>
                    </div>
                </section>

                <section className="space-y-3">
                    <h2 className="text-base font-black text-emerald-950 uppercase tracking-tight flex items-center gap-2">
                        <span className="w-7 h-7 bg-emerald-700 text-white rounded-full flex items-center justify-center text-xs font-black">3</span>
                        Seguimiento: Radar, Diana &lt; 1 m, NFC y Botón Rojo
                    </h2>
                    <div className="bg-white p-5 rounded-3xl border border-emerald-200 shadow-sm space-y-2.5 text-sm text-emerald-900 leading-relaxed">
                        <p className="flex items-start gap-2">
                            <Droplets size={16} className="text-blue-700 shrink-0 mt-1" />
                            <span><strong>Botón Rojo hídrico:</strong> consulta lluvia efectiva horaria, penetración estimada del frente húmedo y registra catas reales con azada.</span>
                        </p>
                        <p className="flex items-start gap-2">
                            <Crosshair size={16} className="text-emerald-700 shrink-0 mt-1" />
                            <span><strong>Diana Centimétrica QField (&lt; 1 m):</strong> localiza el hoyo exacto con anillos de 2 m / 1 m / 25 cm y desplazamiento en centímetros.</span>
                        </p>
                        <p className="flex items-start gap-2">
                            <Radio size={16} className="text-indigo-700 shrink-0 mt-1" />
                            <span><strong>1-toque NFC y Guía de Cotiledones:</strong> busca por los últimos dígitos, escanea un chip NFC para abrir la revisión directa y consulta la guía offline de plántulas (p. ej. <em>Tetraclinis</em> = 5 acículas).</span>
                        </p>
                    </div>
                </section>

                <section className="space-y-3">
                    <h2 className="text-base font-black text-emerald-950 uppercase tracking-tight flex items-center gap-2">
                        <span className="w-7 h-7 bg-emerald-700 text-white rounded-full flex items-center justify-center text-xs font-black">4</span>
                        Open Seed Lab y Calculadoras Científicas
                    </h2>
                    <div className="bg-white p-5 rounded-3xl border border-emerald-200 shadow-sm text-sm text-emerald-900 leading-relaxed flex items-start gap-2.5">
                        <FlaskConical size={18} className="text-emerald-700 shrink-0 mt-0.5" />
                        <span>Consulta <strong>19 especies autóctonas</strong> con profundidad de siembra, preferencia lumínica e historial empírico en campo, y usa las calculadoras de <strong>%MC (FW/DW)</strong>, <strong>Microondas 2026</strong> y <strong>rehidratación de bellotas</strong>.</span>
                    </div>
                </section>
            </main>
        </div>
    );
};

export default ManualView;
