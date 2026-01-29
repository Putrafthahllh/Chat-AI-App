import { StyleSheet, Platform } from 'react-native';
import { darkTheme } from './colors';

// Font Family Constants
export const fonts = {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semiBold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
};

// This file is mostly legacy now that we use dynamic themes, 
// but we keep it for shared non-color-dependent styles.
export const globalStyles = StyleSheet.create({
    container: {
        flex: 1,
    },
    center: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    // Typography
    headerTitle: {
        fontSize: 28,
        fontWeight: '700',
        fontFamily: fonts.bold,
        letterSpacing: 0.5,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        fontFamily: fonts.semiBold,
    },
    subtitle: {
        fontSize: 14,
        fontWeight: '500',
        fontFamily: fonts.medium,
    },
    bodyText: {
        fontSize: 16,
        fontFamily: fonts.regular,
    },
});

export default globalStyles;
