import React, { createContext, useState, useMemo } from 'react';
import { darkTheme, lightTheme } from '../theme/colors';

export const ThemeContext = createContext({
    isDarkMode: true,
    toggleDarkMode: () => { },
    theme: darkTheme, // Default theme in context
});

export const ThemeProvider = ({ children }) => {
    const [isDarkMode, setIsDarkMode] = useState(true);

    const toggleDarkMode = () => {
        setIsDarkMode((prev) => !prev);
    };

    // Memoize the theme object so it only changes when isDarkMode changes
    const theme = useMemo(() => (isDarkMode ? darkTheme : lightTheme), [isDarkMode]);

    return (
        <ThemeContext.Provider value={{ isDarkMode, toggleDarkMode, theme }}>
            {children}
        </ThemeContext.Provider>
    );
};
