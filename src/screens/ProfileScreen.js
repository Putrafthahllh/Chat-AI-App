import React, { useContext, useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    StatusBar,
    Alert,
    Modal,
    TouchableOpacity,
    TouchableWithoutFeedback,
    ActivityIndicator,
    Image, // Added
} from 'react-native';
import * as ImagePicker from 'expo-image-picker'; // Added
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProfileMenuItem from '../components/ProfileMenuItem';
import { ThemeContext } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import supabase from '../lib/supabase'; // Added

const ProfileScreen = ({ navigation }) => {
    const { isDarkMode, toggleDarkMode, theme } = useContext(ThemeContext);
    const { user, profile, signOut, loading, updateProfile } = useAuth(); // Added updateProfile
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    const [uploading, setUploading] = useState(false); // Added uploading state

    const handleMenuPress = (label) => {
        Alert.alert(label, `${label} feature coming soon!`);
    };

    const handleLogout = () => {
        console.log('🔴 Logout button pressed');
        setShowLogoutModal(true);
    };

    const confirmLogout = () => {
        console.log('🔴 Logout confirmed');
        setShowLogoutModal(false);
        signOut();
    };

    const cancelLogout = () => {
        console.log('🔴 Logout cancelled');
        setShowLogoutModal(false);
    };

    const handleAvatarPress = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert("Permission Required", "Allow access to photos to upload profile picture.");
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.5,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                await uploadAvatar(result.assets[0]);
            }
        } catch (error) {
            console.error('Pick image error:', error);
            Alert.alert('Error', 'Failed to pick image');
        }
    };

    const uploadAvatar = async (imageAsset) => {
        try {
            setUploading(true);

            // Prepare file
            const ext = imageAsset.uri.split('.').pop().toLowerCase();
            const fileName = `${user.id}/${Date.now()}.${ext}`;
            const filePath = `${fileName}`;

            // Fetch Blob
            const response = await fetch(imageAsset.uri);
            const blob = await response.blob();

            // Upload to Supabase
            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, blob, {
                    contentType: imageAsset.mimeType || 'image/jpeg',
                    upsert: true,
                });

            if (uploadError) throw uploadError;

            // Get Public URL
            const { data } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            if (data?.publicUrl) {
                // Update Profile
                const { error: updateError } = await updateProfile({
                    avatar_url: data.publicUrl
                });

                if (updateError) throw updateError;

                Alert.alert('Success', 'Profile picture updated!');
            }
        } catch (error) {
            console.error('Upload avatar error:', error);
            Alert.alert('Upload Failed', error.message || 'Could not upload image');
        } finally {
            setUploading(false);
        }
    };

    // Get display name and email
    const displayName = profile?.username || user?.email?.split('@')[0] || 'User';
    const displayEmail = user?.email || 'Not logged in';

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
                    <TouchableOpacity
                        style={styles.avatarContainer}
                        onPress={handleAvatarPress}
                        disabled={uploading}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={[theme.primaryStart, theme.primaryEnd]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.avatar}
                        >
                            {uploading ? (
                                <ActivityIndicator size="small" color="#FFF" />
                            ) : profile?.avatar_url ? (
                                <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
                            ) : (
                                <Ionicons name="person" size={56} color="#FFF" />
                            )}
                        </LinearGradient>
                        {/* Glow Effect */}
                        <View style={styles.glow} />

                        {/* Edit Badge */}
                        <View style={styles.editBadge}>
                            <Ionicons name="camera" size={14} color="#FFF" />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.name}>{displayName}</Text>
                    <Text style={styles.email}>{displayEmail}</Text>
                </View>

                {/* Daily Digest Section - Removed as it's now in navbar */}

                {/* Realtime Chat Section - Removed as it's now in navbar */}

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
                        <ProfileMenuItem icon="log-out-outline" label="Logout" onPress={handleLogout} isDestructive />
                    </View>
                </View>

                <View style={styles.versionContainer}>
                    <Text style={styles.versionText}>Thinkra AI v2.0 (Redesigned)</Text>
                </View>
            </ScrollView>

            {/* Logout Confirmation Modal */}
            <Modal
                visible={showLogoutModal}
                transparent={true}
                animationType="fade"
                onRequestClose={cancelLogout}
            >
                <TouchableWithoutFeedback onPress={cancelLogout}>
                    <View style={styles.modalOverlay}>
                        <TouchableWithoutFeedback>
                            <View style={styles.modalContent}>
                                {/* Glow effect behind icon */}
                                <View style={styles.modalGlow} />

                                {/* Warning Icon */}
                                <View style={styles.modalIconWrapper}>
                                    <View style={styles.modalIconOuter}>
                                        <Ionicons name="warning" size={40} color="#FF4757" />
                                    </View>
                                </View>

                                <Text style={styles.modalTitle}>Log Out?</Text>
                                <Text style={styles.modalMessage}>
                                    Are you sure you want to log out? Ensure all your data is saved.
                                </Text>

                                <View style={styles.modalButtons}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={cancelLogout}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.logoutButton}
                                        onPress={confirmLogout}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons name="log-out-outline" size={18} color="#FFF" style={{ marginRight: 6 }} />
                                        <Text style={styles.logoutButtonText}>Yes, Log Out</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </TouchableWithoutFeedback>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>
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
    avatarImage: {
        width: 120,
        height: 120,
        borderRadius: 60,
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: theme.primaryStart,
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: theme.background,
        zIndex: 10,
        elevation: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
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
    // Modal styles - Premium Design
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#000000ff',
        borderRadius: 28,
        padding: 32,
        paddingTop: 40,
        width: '100%',
        maxWidth: 320,
        alignItems: 'center',
        // No border for cleaner look
        overflow: 'hidden',
        position: 'relative',
        // Shadow for white background
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 30,
        elevation: 20,
    },
    modalGlow: {
        position: 'absolute',
        top: -60,
        left: '50%',
        marginLeft: -75,
        width: 150,
        height: 150,
        borderRadius: 75,
        backgroundColor: 'rgba(139, 92, 246, 0.15)',
    },
    modalIconWrapper: {
        marginBottom: 20,
        zIndex: 1,
    },
    modalIconOuter: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'rgba(139, 92, 246, 0.3)',
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: 12,
        textAlign: 'center',
    },
    modalMessage: {
        fontSize: 15,
        color: '#D1D5DB', // Lighter gray for better contrast on black
        textAlign: 'center',
        marginBottom: 28,
        lineHeight: 22,
        paddingHorizontal: 8,
    },
    modalButtons: {
        flexDirection: 'column-reverse', // Stack buttons, Cancel at bottom
        gap: 12,
        width: '100%',
    },
    cancelButton: {
        width: '100%',
        paddingVertical: 16,
        borderRadius: 16,
        backgroundColor: 'transparent', // Minimalist for cancel
        borderWidth: 1,
        borderColor: '#374151',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#9CA3AF',
    },
    logoutButton: {
        width: '100%',
        paddingVertical: 16,
        borderRadius: 16,
        backgroundColor: '#8B5CF6',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    logoutButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFF',
    },
});

export default ProfileScreen;
