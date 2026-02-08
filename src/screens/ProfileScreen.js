import React, { useContext, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    StatusBar,
    Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProfileMenuItem from '../components/ProfileMenuItem';
import { ThemeContext } from '../context/ThemeContext';

const ProfileScreen = ({ navigation }) => {
    const { isDarkMode, toggleDarkMode, theme } = useContext(ThemeContext);

    const handleMenuPress = (label) => {
        Alert.alert(label, `${label} feature coming soon!`);
    };

    const styles = useMemo(() => createStyles(theme), [theme]);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} backgroundColor={theme.background} />

            {/* Background Gradient Spot */}
            <LinearGradient
                colors={[theme.secondaryStart, 'transparent']}
                style={{
                    position: 'absolute',
                    top: -50,
                    right: -50,
                    width: 300,
                    height: 300,
                    opacity: 0.05,
                    borderRadius: 150,
                }}
                pointerEvents="none"
            />

            <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Profile</Text>
                </View>

                <View style={styles.profileCard}>
                    <View style={styles.avatarContainer}>
                        <LinearGradient
                            colors={[theme.primaryStart, theme.primaryEnd]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.avatar}
                        >
                            <Ionicons name="person" size={56} color="#FFF" />
                        </LinearGradient>
                        {/* Glow Effect */}
                        <View style={styles.glow} />
                    </View>
                    <Text style={styles.name}>Chriss</Text>
                    <Text style={styles.email}>example@email.com</Text>
                </View>

                {/* Daily Digest Section - NEW! */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>📰 Daily Digest</Text>
                    <View style={styles.menuGroup}>
                        <ProfileMenuItem
                            icon="newspaper-outline"
                            label="Daily AI Digest"
                            onPress={() => navigation.navigate('DigestSettings')}
                        />
                    </View>
                </View>

                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Account</Text>
                    <View style={styles.menuGroup}>
                        <ProfileMenuItem icon="person-outline" label="Edit Profile" onPress={() => handleMenuPress('Edit Profile')} />
                        <ProfileMenuItem icon="settings-outline" label="App Settings" onPress={() => handleMenuPress('App Settings')} />
                    </View>
                </View>

                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Updates</Text>
                    <View style={styles.menuGroup}>
                        <ProfileMenuItem icon="sparkles-outline" label="What's new" onPress={() => handleMenuPress("What's new")} />
                        <ProfileMenuItem icon="help-circle-outline" label="FAQ" onPress={() => handleMenuPress('FAQ')} />
                    </View>
                </View>

                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Preferences</Text>
                    <View style={styles.menuGroup}>
                        <ProfileMenuItem
                            icon={isDarkMode ? "moon" : "sunny"}
                            label="Dark Mode"
                            isToggle
                            toggleValue={isDarkMode}
                            onToggle={toggleDarkMode}
                        />
                        <ProfileMenuItem icon="color-palette-outline" label="Theme" onPress={() => handleMenuPress('Theme')} />
                        <ProfileMenuItem icon="chatbubble-ellipses-outline" label="Default chat settings" onPress={() => handleMenuPress('Default chat settings')} />
                        <ProfileMenuItem icon="language-outline" label="Language" onPress={() => handleMenuPress('Language')} />
                        <ProfileMenuItem icon="notifications-outline" label="Notifications" onPress={() => handleMenuPress('Notifications')} />
                    </View>
                </View>

                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Support</Text>
                    <View style={styles.menuGroup}>
                        <ProfileMenuItem icon="document-text-outline" label="Privacy Policy" onPress={() => handleMenuPress('Privacy Policy')} />
                        <ProfileMenuItem icon="shield-checkmark-outline" label="Terms of Service" onPress={() => handleMenuPress('Terms of Service')} />
                        <ProfileMenuItem icon="mail-outline" label="Contact Us" onPress={() => handleMenuPress('Contact Us')} />
                    </View>
                </View>

                <View style={styles.sectionContainer}>
                    <View style={styles.menuGroup}>
                        <ProfileMenuItem icon="log-out-outline" label="Logout" onPress={() => Alert.alert('Logout', 'See you soon!')} />
                    </View>
                </View>

                <View style={styles.versionContainer}>
                    <Text style={styles.versionText}>Thinkra AI v2.0 (Redesigned)</Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const createStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    header: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 20,
    },
    headerTitle: {
        fontSize: 34,
        fontWeight: '800',
        color: theme.textPrimary,
        letterSpacing: 0.5,
    },
    profileCard: {
        alignItems: 'center',
        marginBottom: 32,
    },
    avatarContainer: {
        marginBottom: 16,
        position: 'relative',
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    glow: {
        position: 'absolute',
        top: 10,
        left: 10,
        right: 10,
        bottom: 10,
        borderRadius: 60,
        backgroundColor: theme.primaryStart,
        opacity: 0.4,
        transform: [{ scale: 1.1 }],
        zIndex: 1,
        shadowColor: theme.primaryStart,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 20,
        elevation: 10,
    },
    name: {
        fontSize: 24,
        fontWeight: '700',
        color: theme.textPrimary,
        marginBottom: 4,
        letterSpacing: 0.5,
    },
    email: {
        fontSize: 14,
        color: theme.textSecondary,
        marginBottom: 12,
    },
    badgeContainer: {
        marginTop: 8,
    },
    badge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(99, 102, 241, 0.3)',
    },
    badgeText: {
        fontSize: 10,
        fontWeight: '800',
        color: theme.accentLight,
        letterSpacing: 1.5,
    },
    sectionContainer: {
        marginBottom: 24,
        paddingHorizontal: 16,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: theme.textMuted,
        marginBottom: 12,
        marginLeft: 12,
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    menuGroup: {
        backgroundColor: theme.cardBackground,
        borderRadius: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: theme.border,
    },
    versionContainer: {
        alignItems: 'center',
        paddingVertical: 24,
        marginBottom: 20,
    },
    versionText: {
        fontSize: 12,
        color: theme.textMuted,
        opacity: 0.5,
    },
});

export default ProfileScreen;
