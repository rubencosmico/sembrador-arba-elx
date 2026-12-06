import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { ThemeProvider, ThemeToggleButton, THEME_STORAGE_KEY } from './ThemeContext';

describe('ThemeContext', () => {
    beforeEach(() => {
        window.localStorage.clear();
        document.documentElement.classList.remove('dark');
        delete document.documentElement.dataset.theme;
    });

    it('defaults to daylight high-contrast field mode and toggles to dark mode persisting in localStorage', () => {
        render(
            <ThemeProvider>
                <ThemeToggleButton />
            </ThemeProvider>
        );

        expect(document.documentElement.dataset.theme).toBe('field');
        expect(document.documentElement.classList.contains('dark')).toBe(false);

        const toggle = screen.getByRole('button', { name: 'Cambiar a Modo Oscuro' });
        expect(toggle).toHaveAttribute('aria-pressed', 'false');

        fireEvent.click(toggle);

        expect(document.documentElement.dataset.theme).toBe('dark');
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
        expect(screen.getByRole('button', { name: 'Cambiar a Modo Campo claro' })).toHaveAttribute('aria-pressed', 'true');
    });
});
