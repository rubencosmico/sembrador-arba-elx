import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ToastProvider, useToast } from './ToastProvider';

const Harness = ({ onConfirmResult }) => {
    const { toast, confirmDialog } = useToast();
    return (
        <div>
            <button
                type="button"
                onClick={() => toast({ type: 'success', message: 'Enlace copiado correctamente', durationMs: 0 })}
            >
                Lanzar Toast
            </button>
            <button
                type="button"
                onClick={async () => {
                    const accepted = await confirmDialog({
                        title: 'Eliminar punto',
                        message: '¿Seguro que quieres borrar este golpe?',
                        confirmLabel: 'Sí, eliminar',
                        destructive: true
                    });
                    onConfirmResult(accepted);
                }}
            >
                Abrir Confirmación
            </button>
        </div>
    );
};

describe('ToastProvider', () => {
    it('shows dismissible toast notifications and resolves accessible confirmDialog via button or Escape', async () => {
        const onConfirmResult = vi.fn();
        render(
            <ToastProvider>
                <Harness onConfirmResult={onConfirmResult} />
            </ToastProvider>
        );

        fireEvent.click(screen.getByRole('button', { name: 'Lanzar Toast' }));
        expect(screen.getByRole('status')).toHaveTextContent('Enlace copiado correctamente');
        fireEvent.click(screen.getByRole('button', { name: 'Cerrar notificación' }));
        expect(screen.queryByRole('status')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Abrir Confirmación' }));
        expect(screen.getByRole('alertdialog')).toHaveTextContent('¿Seguro que quieres borrar este golpe?');
        fireEvent.keyDown(window, { key: 'Escape' });
        await waitFor(() => expect(onConfirmResult).toHaveBeenCalledWith(false));

        fireEvent.click(screen.getByRole('button', { name: 'Abrir Confirmación' }));
        fireEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
        await waitFor(() => expect(onConfirmResult).toHaveBeenCalledWith(true));
    });
});
