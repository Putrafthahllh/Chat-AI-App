import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { ThemeContext } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const GlobalNotification = () => {
    const { notification, hideNotification } = useNotification();
    const { theme, isDarkMode } = useContext(ThemeContext);
    const navigation = useNavigation();

    if (!notification.visible) return null;

    const handlePress = () => {
        hideNotification();
        if (notification.onPress) {
            notification.onPress();
        } else if (notification.data && notification.data.screen) {
            navigation.navigate(notification.data.screen, notification.data.params);
        }
    };

    return (
        <View style={styles.overlay}>
            <TouchableOpacity
                activeOpacity={1}
                onPress={hideNotification}
                style={{ flex: 1, width: '100%', justifyContent: 'flex-start', alignItems: 'center', paddingTop: Platform.OS === 'ios' ? 50 : 30 }}
            >
                <TouchableOpacity
                    style={[styles.card, { backgroundColor: isDarkMode ? '#1C1C1E' : '#FFFFFF' }]}
                    activeOpacity={0.95}
                    onPress={handlePress}
                >
                    {/* Gradient Header */}
                    <LinearGradient
                        colors={[theme.primaryStart, theme.primaryEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.gradientHeader}
                    >
                        <View style={styles.iconContainer}>
                            <Ionicons name="checkmark-circle" size={28} color="#FFF" />
                        </View>
                        <TouchableOpacity
                            style={styles.closeBtn}
                            onPress={(e) => {
                                e.stopPropagation();
                                hideNotification();
                            }}
                            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                        >
                            <Ionicons name="close" size={20} color="rgba(255,255,255,0.8)" />
                        </TouchableOpacity>
                    </LinearGradient>

                    <View style={styles.content}>
                        <Text style={[styles.title, { color: theme.textPrimary }]}>{notification.title}</Text>
                        <Text style={[styles.message, { color: theme.textSecondary }]}>{notification.message}</Text>

                        {/* Action Button */}
                        <LinearGradient
                            colors={[theme.primaryStart, theme.primaryEnd]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.actionBtn}
                        >
                            <Text style={styles.actionText}>View</Text>
                            <Ionicons name="arrow-forward" size={16} color="#FFF" />
                        </LinearGradient>
                    </View>
                </TouchableOpacity>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.3)', // Subtle dim
        zIndex: 9999,
        elevation: 9999,
    },
    card: {
        borderRadius: 20,
        width: '90%',
        maxWidth: 360,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.3,
                shadowRadius: 20,
            },
            android: {
                elevation: 10,
            },
        }),
    },
    gradientHeader: {
        paddingVertical: 15,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeBtn: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: 'rgba(0,0,0,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: 20,
        alignItems: 'center',
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
        textAlign: 'center',
    },
    message: {
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 20,
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 25,
        gap: 8,
    },
    actionText: {
        color: '#FFF',
        fontWeight: '600',
    },
});

export default GlobalNotification;
