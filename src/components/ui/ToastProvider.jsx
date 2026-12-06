import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const fallbackApi = {
    toast: () => {},
    confirmDialog: async ({ message }) => {
        if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
            return window.confirm(message);
        }
        return true;
    }
};

const ToastContext = createContext(fallbackApi);

const TOAST_STYLES = {
    success: 'bg-emerald-700 text-white border-emerald-500',
    error: 'bg-red-700 text-white border-red-500',
    warning: 'bg-amber-100 text-amber-950 border-amber-400',
    info: 'bg-slate-800 text-white border-slate-600'
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const [confirmState, setConfirmState] = useState(null);
    const confirmResolverRef = useRef(null);

    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const toast = useCallback(({ type = 'info', message, durationMs = 4200 }) => {
        if (!message) return;
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
        if (durationMs > 0) {
            setTimeout(() => dismissToast(id), durationMs);
        }
    }, [dismissToast]);

    const closeConfirm = useCallback((accepted) => {
        if (confirmResolverRef.current) {
            confirmResolverRef.current(Boolean(accepted));
            confirmResolverRef.current = null;
        }
        setConfirmState(null);
    }, []);

    const confirmDialog = useCallback(({
        title = 'Confirmar acción',
        message,
        confirmLabel = 'Confirmar',
        cancelLabel = 'Cancelar',
        destructive = false
    }) => {
        if (confirmResolverRef.current) {
            confirmResolverRef.current(false);
        }
        return new Promise((resolve) => {
            confirmResolverRef.current = resolve;
            setConfirmState({ title, message, confirmLabel, cancelLabel, destructive });
        });
    }, []);

    useEffect(() => {
        if (!confirmState) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                closeConfirm(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [confirmState, closeConfirm]);

    return (
        <ToastContext.Provider value={{ toast, confirmDialog }}>
            {children}

            <div
                aria-live="polite"
                aria-atomic="true"
                className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[1500] flex flex-col gap-2 pointer-events-none"
            >
                {toasts.map((item) => {
                    const Icon = item.type === 'success'
                        ? CheckCircle2
                        : item.type === 'error' || item.type === 'warning'
                            ? AlertTriangle
                            : Info;
                    return (
                        <div
                            key={item.id}
                            role="status"
                            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-2xl border-2 shadow-2xl text-sm font-bold ${TOAST_STYLES[item.type] || TOAST_STYLES.info}`}
                        >
                            <Icon size={18} className="shrink-0 mt-0.5" />
                            <span className="flex-1 leading-snug">{item.message}</span>
                            <button
                                type="button"
                                onClick={() => dismissToast(item.id)}
                                aria-label="Cerrar notificación"
                                className="p-1 rounded-lg opacity-80 hover:opacity-100 shrink-0"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    );
                })}
            </div>

            {confirmState && (
                <div
                    className="fixed inset-0 z-[1600] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => closeConfirm(false)}
                >
                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="toast-confirm-title"
                        aria-describedby="toast-confirm-message"
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5"
                    >
                        <div className="space-y-2">
                            <h2 id="toast-confirm-title" className="text-lg font-black flex items-center gap-2">
                                {confirmState.destructive && <AlertTriangle size={20} className="text-red-600 shrink-0" />}
                                <span>{confirmState.title}</span>
                            </h2>
                            <p id="toast-confirm-message" className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                {confirmState.message}
                            </p>
                        </div>

                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => closeConfirm(false)}
                                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold uppercase hover:bg-slate-200"
                            >
                                {confirmState.cancelLabel}
                            </button>
                            <button
                                type="button"
                                onClick={() => closeConfirm(true)}
                                className={`px-5 py-2.5 rounded-xl text-white text-xs font-black uppercase shadow-lg ${
                                    confirmState.destructive
                                        ? 'bg-red-600 hover:bg-red-700'
                                        : 'bg-emerald-700 hover:bg-emerald-800'
                                }`}
                            >
                                {confirmState.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ToastContext.Provider>
    );
};

export const useToast = () => useContext(ToastContext);
