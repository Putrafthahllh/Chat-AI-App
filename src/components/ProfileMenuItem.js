import React, { useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';

const ProfileMenuItem = ({ icon, label, onPress, isToggle, toggleValue, onToggle }) => {
    const { theme } = useContext(ThemeContext);

    return (
        <TouchableOpacity
            style={[styles.container, { borderBottomColor: theme.border }]}
            onPress={onPress}
            activeOpacity={isToggle ? 1 : 0.7}
            disabled={isToggle}
        >
            <View style={styles.leftContent}>
                <View style={[styles.iconContainer, { backgroundColor: theme.isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }]}>
                    <Ionicons name={icon} size={20} color={theme.textPrimary} />
                </View>
                <Text style={[styles.label, { color: theme.textPrimary }]}>{label}</Text>
            </View>

            {isToggle ? (
                <Switch
                    value={toggleValue}
                    onValueChange={onToggle}
                    trackColor={{ false: '#CCC', true: theme.primaryEnd }}
                    thumbColor={theme.textPrimary}
                    ios_backgroundColor="#333"
                />
            ) : (
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 18,
        borderBottomWidth: 1,
    },
    leftContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    label: {
        fontSize: 16,
        fontWeight: '500',
    },
});

export default ProfileMenuItem;
