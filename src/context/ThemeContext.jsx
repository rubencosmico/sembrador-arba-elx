import React, { createContext, useContext, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export const THEME_STORAGE_KEY = 'sembrador_theme';
export const THEME_MODES = {
    FIELD: 'field',
    DARK: 'dark'
};

const ThemeContext = createContext({
    theme: THEME_MODES.FIELD,
    isDark: false,
    setTheme: () => {},
    toggleTheme: () => {}
});

const readInitialTheme = () => {
    try {
        const stored = window.localStorage?.getItem(THEME_STORAGE_KEY);
        if (stored === THEME_MODES.DARK || stored === THEME_MODES.FIELD) {
            return stored;
        }
    } catch {
        // Ignore storage errors in private mode or restricted sandboxes
    }
    return THEME_MODES.FIELD;
};

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(readInitialTheme);

    useEffect(() => {
        const root = document.documentElement;
        root.dataset.theme = theme;
        root.classList.toggle('dark', theme === THEME_MODES.DARK);
        try {
            window.localStorage?.setItem(THEME_STORAGE_KEY, theme);
        } catch {
            // Ignore storage errors
        }
    }, [theme]);

    const toggleTheme = () => {
        setTheme((prev) => (prev === THEME_MODES.DARK ? THEME_MODES.FIELD : THEME_MODES.DARK));
    };

    return (
        <ThemeContext.Provider
            value={{
                theme,
                isDark: theme === THEME_MODES.DARK,
                setTheme,
                toggleTheme
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);

export const ThemeToggleButton = ({ className = '' }) => {
    const { isDark, toggleTheme } = useTheme();
    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Cambiar a Modo Campo claro' : 'Cambiar a Modo Oscuro'}
            title={isDark ? 'Cambiar a Modo Campo claro (alto contraste al sol)' : 'Cambiar a Modo Oscuro'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors shrink-0 ${
                isDark
                    ? 'bg-slate-800 border-slate-600 text-amber-300 hover:bg-slate-700'
                    : 'bg-white border-emerald-200 text-emerald-900 hover:bg-emerald-50 shadow-sm'
            } ${className}`}
        >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
            <span className="hidden sm:inline">{isDark ? 'Modo Campo' : 'Oscuro'}</span>
        </button>
    );
};
