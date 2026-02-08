/**
 * DigestSettingsScreen - Pengaturan Daily AI Digest
 * - Time Picker untuk pilih jam
 * - Topic Selector (Teknologi, Bisnis, Olahraga, dll)
 * - Custom Prompt input
 * - Toggle on/off
 */

import React, { useState, useEffect, useContext } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Switch,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
    Platform,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeContext } from '../context/ThemeContext';
import { saveDigestSettings, getDigestSettings, testDigest, getDigestHistory } from '../services/api';

// Topic gradient colors - Darker, more elegant tones
const TOPIC_COLORS = {
    technology: ['#5b6fc7', '#6941a5'],
    business: ['#d979df', '#d43f56'],
    sports: ['#3a8fd9', '#00c4d4'],
    entertainment: ['#d85a87', '#dc9e2a'],
    science: ['#76d4c9', '#d9a8bb'],
    politics: ['#b87ca3', '#d9c896'],
    health: ['#66d9e8', '#4d8ad9'],
    finance: ['#d9a8d4', '#c4b6c7'],
    education: ['#d9bf9e', '#d9906f'],
    environment: ['#7ba3d9', '#97c9de'],
    ai: ['#d979df', '#d43f56'],
    crypto: ['#27a8a6', '#2b0654'],
    automotive: ['#dc9e2a', '#d85a87'],
    space: ['#3a8fd9', '#00c4d4'],
    gaming: ['#5b6fc7', '#6941a5'],
    food: ['#d85a87', '#dc9e2a'],
    travel: ['#66d9e8', '#4d8ad9'],
    fashion: ['#d9bf9e', '#d9906f'],
};

// Topics yang tersedia
const TOPICS = [
    { id: 'technology', label: 'Technology', icon: 'hardware-chip', colors: TOPIC_COLORS.technology },
    { id: 'business', label: 'Business', icon: 'briefcase', colors: TOPIC_COLORS.business },
    { id: 'sports', label: 'Sports', icon: 'football', colors: TOPIC_COLORS.sports },
    { id: 'entertainment', label: 'Entertainment', icon: 'film', colors: TOPIC_COLORS.entertainment },
    { id: 'science', label: 'Science', icon: 'flask', colors: TOPIC_COLORS.science },
    { id: 'politics', label: 'Politics', icon: 'podium', colors: TOPIC_COLORS.politics },
    { id: 'health', label: 'Health & Medicine', icon: 'medical', colors: TOPIC_COLORS.health },
    { id: 'finance', label: 'Finance & Economy', icon: 'cash', colors: TOPIC_COLORS.finance },
    { id: 'education', label: 'Education', icon: 'school', colors: TOPIC_COLORS.education },
    { id: 'environment', label: 'Environment', icon: 'leaf', colors: TOPIC_COLORS.environment },
    { id: 'ai', label: 'AI & Machine Learning', icon: 'bulb', colors: TOPIC_COLORS.ai },
    { id: 'crypto', label: 'Crypto & Blockchain', icon: 'logo-bitcoin', colors: TOPIC_COLORS.crypto },
    { id: 'automotive', label: 'Automotive', icon: 'car', colors: TOPIC_COLORS.automotive },
    { id: 'space', label: 'Space & Astronomy', icon: 'planet', colors: TOPIC_COLORS.space },
    { id: 'gaming', label: 'Gaming & Esports', icon: 'game-controller', colors: TOPIC_COLORS.gaming },
    { id: 'food', label: 'Food & Culinary', icon: 'restaurant', colors: TOPIC_COLORS.food },
    { id: 'travel', label: 'Travel & Tourism', icon: 'airplane', colors: TOPIC_COLORS.travel },
    { id: 'fashion', label: 'Fashion & Lifestyle', icon: 'shirt', colors: TOPIC_COLORS.fashion },
];

// Languages yang tersedia
const LANGUAGES = [
    { id: 'id', label: 'Bahasa Indonesia', flag: '🇮🇩' },
    { id: 'en', label: 'English', flag: '🇺🇸' },
    { id: 'es', label: 'Español', flag: '🇪🇸' },
    { id: 'fr', label: 'Français', flag: '🇫🇷' },
    { id: 'de', label: 'Deutsch', flag: '🇩🇪' },
    { id: 'ja', label: '日本語', flag: '🇯🇵' },
    { id: 'ko', label: '한국어', flag: '🇰🇷' },
];

// Notification sounds
const SOUNDS = [
    { id: 'default', label: 'Default', icon: 'notifications' },
    { id: 'alert', label: 'Alert', icon: 'alert-circle' },
    { id: 'chime', label: 'Chime', icon: 'musical-notes' },
    { id: 'bell', label: 'Bell', icon: 'notifications-circle' },
    { id: 'ping', label: 'Ping', icon: 'radio-button-on' },
];

const DigestSettingsScreen = ({ navigation }) => {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);

    // Settings state
    const [enabled, setEnabled] = useState(false);
    const [selectedTime, setSelectedTime] = useState(new Date());
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [selectedTopics, setSelectedTopics] = useState(['technology']); // Changed to array
    const [customPrompt, setCustomPrompt] = useState('');
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastDigest, setToastDigest] = useState(null);
    const [pushToken, setPushToken] = useState('');
    const [deviceId, setDeviceId] = useState('');
    const [selectedLanguage, setSelectedLanguage] = useState('en'); // New
    const [selectedSound, setSelectedSound] = useState('default'); // New

    // Load settings on mount
    useEffect(() => {
        initializeSettings();
    }, []);

    const initializeSettings = async () => {
        try {
            // Get or create persistent device ID
            let id = await AsyncStorage.getItem('@deviceId');

            if (!id) {
                // Generate new device ID only if not exists
                id = Device.modelId || Device.deviceName || `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                await AsyncStorage.setItem('@deviceId', id);
                console.log('📱 New device ID created:', id);
            } else {
                console.log('📱 Existing device ID loaded:', id);
            }

            setDeviceId(id);

            // Register for push notifications
            const token = await registerForPushNotifications();
            if (token) {
                setPushToken(token);
            }

            // Load existing settings
            const result = await getDigestSettings(id);
            if (result.success && result.settings) {
                const s = result.settings;
                setEnabled(s.enabled || false);

                // Handle topics - can be array or single string (backward compatibility)
                if (Array.isArray(s.topics)) {
                    setSelectedTopics(s.topics);
                } else if (s.topic) {
                    setSelectedTopics([s.topic]);
                } else {
                    setSelectedTopics(['technology']);
                }

                setCustomPrompt(s.customPrompt || '');
                setSelectedLanguage(s.language || 'en');
                setSelectedSound(s.notificationSound || 'default');

                if (s.digestTime) {
                    const [hours, minutes] = s.digestTime.split(':').map(Number);
                    const date = new Date();
                    date.setUTCHours(hours, minutes, 0, 0);
                    setSelectedTime(date);
                }
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const registerForPushNotifications = async () => {
        if (!Device.isDevice) {
            Alert.alert('Info', 'Push notifications only work on physical devices');
            return null;
        }

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            Alert.alert('Error', 'Push notification permissions not granted');
            return null;
        }

        try {
            const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
            const token = await Notifications.getExpoPushTokenAsync({ projectId });
            return token.data;
        } catch (error) {
            // Push notifications don't work in Expo Go - this is expected
            console.log('ℹ️ Push token registration skipped (Expo Go limitation)');
            return null;
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            // Convert time to UTC format "HH:MM"
            const utcHours = selectedTime.getUTCHours().toString().padStart(2, '0');
            const utcMinutes = selectedTime.getUTCMinutes().toString().padStart(2, '0');
            const digestTime = `${utcHours}:${utcMinutes}`;

            const result = await saveDigestSettings({
                deviceId,
                pushToken,
                digestTime,
                topic: selectedTopics, // Send as array
                customPrompt: customPrompt.trim() || null,
                enabled,
                language: selectedLanguage,
                notificationSound: selectedSound,
            });

            if (result.success) {
                Alert.alert('Success', 'Daily Digest settings saved successfully!');
            } else {
                Alert.alert('Error', result.error || 'Failed to save settings');
            }
        } catch (error) {
            Alert.alert('Error', error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleTestDigest = async () => {
        setTesting(true);
        try {
            const result = await testDigest({
                deviceId,
                topic: selectedTopics, // Send as array
                customPrompt: customPrompt.trim() || null,
                language: selectedLanguage,
            });

            console.log('📊 Digest test result:', result.success ? 'SUCCESS' : 'FAILED');


            if (result.success) {
                console.log('✅ Showing success notification...');

                // Show big fake notification (no auto-navigate)
                setToastMessage('✅ Digest Created Successfully!');
                setToastDigest(result.digest);
                setShowToast(true);
            } else {
                console.log('❌ Showing error alert:', result.error);
                Alert.alert('Error', result.error || 'Failed to generate digest');
            }
        } catch (error) {
            console.log('💥 Exception caught:', error.message);
            Alert.alert('Error', error.message);
        } finally {
            setTesting(false);
        }
    };

    const formatTime = (date) => {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const onTimeChange = (event, date) => {
        setShowTimePicker(Platform.OS === 'ios');
        if (date) {
            setSelectedTime(date);
        }
    };

    const styles = createStyles(theme, isDarkMode);

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.accent} />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Daily Digest</Text>
                <TouchableOpacity onPress={() => navigation.navigate('DigestHistory', { deviceId })} style={styles.historyButton}>
                    <Ionicons name="time-outline" size={24} color={theme.textPrimary} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Enable Toggle - Enhanced Header */}
                <LinearGradient
                    colors={enabled ? [theme.primaryStart + '20', theme.primaryEnd + '10'] : [theme.cardBackground, theme.cardBackground]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.card, styles.headerCard]}
                >
                    <View style={styles.cardHeader}>
                        <View style={[styles.iconCircle, enabled && styles.iconCircleActive]}>
                            <Ionicons name="notifications" size={24} color={enabled ? "#FFF" : theme.textSecondary} />
                        </View>
                        <View style={styles.cardHeaderText}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Text style={styles.cardTitle}>Daily Digest</Text>
                                {enabled && (
                                    <View style={styles.activeBadge}>
                                        <Text style={styles.activeBadgeText}>Active</Text>
                                    </View>
                                )}
                            </View>
                            <Text style={styles.cardSubtitle}>
                                Receive automated AI-powered news summaries
                            </Text>
                        </View>
                        <Switch
                            value={enabled}
                            onValueChange={setEnabled}
                            trackColor={{ false: theme.border, true: theme.primaryStart }}
                            thumbColor={enabled ? '#FFF' : theme.textMuted}
                            ios_backgroundColor={theme.border}
                        />
                    </View>
                </LinearGradient>

                {/* Time Picker - Modern Design */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Delivery Schedule</Text>
                    <TouchableOpacity
                        style={[styles.timeCard, !enabled && styles.disabledCard]}
                        onPress={() => setShowTimePicker(true)}
                        disabled={!enabled}
                        activeOpacity={0.7}
                    >
                        <View style={styles.timeIconContainer}>
                            <Ionicons name="time" size={28} color={enabled ? theme.primaryStart : theme.textMuted} />
                        </View>
                        <View style={styles.timeTextContainer}>
                            <Text style={[styles.timeLabel, !enabled && styles.disabledText]}>Daily at</Text>
                            <Text style={[styles.timeDisplay, !enabled && styles.disabledText]}>
                                {formatTime(selectedTime)}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={22} color={theme.textMuted} />
                    </TouchableOpacity>
                    <Text style={styles.helperText}>
                        Your local timezone. Digest will be sent daily at this hour.
                    </Text>
                </View>

                {showTimePicker && (
                    <DateTimePicker
                        value={selectedTime}
                        mode="time"
                        is24Hour={true}
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        onChange={onTimeChange}
                    />
                )}

                {/* Topic Selector - Horizontal Carousel */}
                <View style={styles.card}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Select Topics</Text>
                        <View style={styles.counterBadge}>
                            <Text style={styles.counterText}>{selectedTopics.length}/6</Text>
                        </View>
                    </View>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.topicsCarousel}
                    >
                        {TOPICS.map((topic) => {
                            const isSelected = selectedTopics.includes(topic.id);
                            return (
                                <TouchableOpacity
                                    key={topic.id}
                                    style={[
                                        styles.topicCardNew,
                                        !enabled && styles.disabledChip,
                                    ]}
                                    activeOpacity={0.7}
                                    onPress={() => {
                                        if (!enabled) return;
                                        if (isSelected) {
                                            if (selectedTopics.length > 1) {
                                                setSelectedTopics(selectedTopics.filter(t => t !== topic.id));
                                            }
                                        } else {
                                            if (selectedTopics.length < 6) {
                                                setSelectedTopics([...selectedTopics, topic.id]);
                                            }
                                        }
                                    }}
                                    disabled={!enabled}
                                >
                                    {isSelected ? (
                                        <LinearGradient
                                            colors={topic.colors}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={styles.topicGradientNew}
                                        >
                                            <View style={styles.topicIconCircle}>
                                                <Ionicons name={topic.icon} size={24} color="#FFF" />
                                            </View>
                                            <Text style={styles.topicLabelNew}>{topic.label}</Text>
                                            <View style={styles.checkmarkCircle}>
                                                <Ionicons name="checkmark" size={14} color="#FFF" />
                                            </View>
                                        </LinearGradient>
                                    ) : (
                                        <View style={styles.topicContentNew}>
                                            <View style={[styles.topicIconCircle, { backgroundColor: theme.border }]}>
                                                <Ionicons name={topic.icon} size={24} color={theme.textSecondary} />
                                            </View>
                                            <Text style={styles.topicLabelInactive}>{topic.label}</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                    <Text style={styles.helperText}>
                        Swipe to browse topics. Select up to 6 topics for your digest.
                    </Text>
                </View>

                {/* Language Selector - Vertical Cards */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Digest Language</Text>
                    <View style={styles.languageList}>
                        {LANGUAGES.map((lang) => {
                            const isSelected = selectedLanguage === lang.id;
                            return (
                                <TouchableOpacity
                                    key={lang.id}
                                    style={[
                                        styles.languageCardNew,
                                        isSelected && styles.languageCardActive,
                                        !enabled && styles.disabledChip,
                                    ]}
                                    onPress={() => enabled && setSelectedLanguage(lang.id)}
                                    disabled={!enabled}
                                    activeOpacity={0.7}
                                >
                                    {isSelected && (
                                        <LinearGradient
                                            colors={[theme.primaryStart, theme.primaryEnd]}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 0, y: 1 }}
                                            style={styles.languageAccent}
                                        />
                                    )}
                                    <View style={[
                                        styles.languageFlagCircle,
                                        isSelected && styles.languageFlagCircleActive
                                    ]}>
                                        <Text style={styles.languageFlagText}>{lang.flag}</Text>
                                    </View>
                                    <View style={styles.languageInfo}>
                                        <Text style={[
                                            styles.languageName,
                                            isSelected && styles.languageNameActive
                                        ]}>
                                            {lang.label}
                                        </Text>
                                        <Text style={styles.languageCode}>{lang.id.toUpperCase()}</Text>
                                    </View>
                                    {isSelected && (
                                        <View style={styles.checkCircleSmall}>
                                            <Ionicons name="checkmark-circle" size={24} color={theme.primaryStart} />
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    <Text style={styles.helperText}>
                        Digest content will be generated in the selected language.
                    </Text>
                </View>

                {/* Notification Sound Selector - Horizontal Scroll */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Notification</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.horizontalScroll}
                    >
                        {SOUNDS.map((sound) => (
                            <TouchableOpacity
                                key={sound.id}
                                style={[
                                    styles.soundChip,
                                    selectedSound === sound.id && styles.soundChipActive,
                                    !enabled && styles.disabledChip,
                                ]}
                                onPress={() => enabled && setSelectedSound(sound.id)}
                                disabled={!enabled}
                                activeOpacity={0.7}
                            >
                                <View style={[
                                    styles.soundIconCircle,
                                    selectedSound === sound.id && styles.soundIconCircleActive
                                ]}>
                                    <Ionicons
                                        name={sound.icon}
                                        size={20}
                                        color={selectedSound === sound.id ? '#FFF' : theme.textSecondary}
                                    />
                                </View>
                                <Text
                                    style={[
                                        styles.soundLabel,
                                        selectedSound === sound.id && styles.soundLabelActive,
                                    ]}
                                >
                                    {sound.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                    <Text style={styles.helperText}>
                        Choose a custom sound for your daily digest notifications.
                    </Text>
                </View>

                {/* Custom Prompt */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Custom Prompt (Optional)</Text>
                    <TextInput
                        style={[styles.textInput, !enabled && styles.disabledInput]}
                        placeholder="Example: Summarize today's AI news in Indonesia"
                        placeholderTextColor={theme.textMuted}
                        value={customPrompt}
                        onChangeText={setCustomPrompt}
                        multiline
                        numberOfLines={3}
                        editable={enabled}
                    />
                    <Text style={styles.helperText}>
                        If filled, the AI will use this prompt to generate the digest.
                    </Text>
                </View>



                {/* Test Button - Bold Gradient (Primary Action) */}
                <TouchableOpacity
                    style={[styles.testButton, testing && styles.buttonDisabled]}
                    onPress={handleTestDigest}
                    disabled={testing}
                    activeOpacity={0.85}
                >
                    <LinearGradient
                        colors={[theme.primaryStart, theme.primaryEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.testGradient}
                    >
                        {testing ? (
                            <>
                                <ActivityIndicator color="#FFF" size="small" />
                                <Text style={[styles.testButtonText, { color: '#FFF' }]}>Fetching latest news...</Text>
                            </>
                        ) : (
                            <>
                                <Ionicons name="flash" size={22} color="#FFF" />
                                <Text style={[styles.testButtonText, { color: '#FFF' }]}>Digest Now</Text>
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>

                {/* Save Button - Subtle Gradient (Secondary Action) */}
                <TouchableOpacity
                    style={[styles.saveButton, saving && styles.buttonDisabled]}
                    onPress={handleSave}
                    disabled={saving}
                    activeOpacity={0.7}
                >
                    <LinearGradient
                        colors={['rgba(167, 139, 250, 0.15)', 'rgba(139, 92, 246, 0.15)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.saveGradient}
                    >
                        {saving ? (
                            <>
                                <ActivityIndicator color={theme.primaryStart} />
                                <Text style={[styles.saveButtonText, { color: theme.primaryStart }]}>Saving...</Text>
                            </>
                        ) : (
                            <>
                                <LinearGradient
                                    colors={[theme.primaryStart, theme.primaryEnd]}
                                    style={styles.saveIconCircle}
                                >
                                    <Ionicons name="checkmark-circle" size={20} color="#FFF" />
                                </LinearGradient>
                                <Text style={[styles.saveButtonText, { color: theme.primaryStart }]}>Save Settings</Text>
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>

                {/* Push Token Info (Dev) */}
                {__DEV__ && (
                    <View style={styles.devInfo}>
                        <Text style={styles.devText}>Device ID: {deviceId}</Text>
                        <Text style={styles.devText}>Push Token: {pushToken ? '✅ Registered' : '❌ Not registered'}</Text>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Premium Notification Modal */}
            {showToast && (
                <View style={styles.fakeNotificationOverlay}>
                    <TouchableOpacity
                        activeOpacity={1}
                        onPress={() => setShowToast(false)}
                        style={{ flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center' }}
                    >
                        <TouchableOpacity
                            style={styles.fakeNotificationCard}
                            activeOpacity={1}
                            onPress={() => {
                                setShowToast(false);
                                navigation.navigate('DigestDetail', { digest: toastDigest });
                            }}
                        >
                            {/* Gradient Header */}
                            <LinearGradient
                                colors={[theme.primaryStart, theme.primaryEnd]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.notifGradientHeader}
                            >
                                <View style={styles.notifSuccessIcon}>
                                    <Ionicons name="checkmark-circle" size={32} color="#FFF" />
                                </View>
                                <TouchableOpacity
                                    style={styles.notifCloseBtn}
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        setShowToast(false);
                                    }}
                                    hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                                >
                                    <Ionicons name="close" size={20} color="rgba(255,255,255,0.8)" />
                                </TouchableOpacity>
                            </LinearGradient>

                            {/* Content */}
                            <View style={styles.notifContent}>
                                <Text style={styles.notifTitle}>Daily Digest Ready!</Text>
                                <Text style={styles.notifBody}>
                                    Your personalized news summary has been generated. Tap below to explore the latest insights curated just for you.
                                </Text>

                                {/* Action Button */}
                                <LinearGradient
                                    colors={[theme.primaryStart, theme.primaryEnd]}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.notifActionBtn}
                                >
                                    <Ionicons name="newspaper-outline" size={18} color="#FFF" />
                                    <Text style={styles.notifActionText}>View Digest</Text>
                                    <Ionicons name="arrow-forward" size={16} color="#FFF" />
                                </LinearGradient>
                            </View>

                            {/* App Branding Footer */}
                            <View style={styles.notifFooter}>
                                <View style={styles.notifBrandRow}>
                                    <View style={styles.notifBrandIcon}>
                                        <Ionicons name="flash" size={12} color={theme.primaryStart} />
                                    </View>
                                    <Text style={styles.notifBrandText}>Thinkra AI</Text>
                                </View>
                                <Text style={styles.notifTimeText}>Just now</Text>
                            </View>
                        </TouchableOpacity>
                    </TouchableOpacity>
                </View>
            )}
        </SafeAreaView>
    );
};

const createStyles = (theme, isDarkMode) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
    },
    backButton: {
        padding: 8,
    },
    historyButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: theme.textPrimary,
    },
    content: {
        flex: 1,
        padding: 16,
    },
    card: {
        backgroundColor: theme.cardBackground,
        borderRadius: 20,
        padding: 18,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: theme.border,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: isDarkMode ? 0.3 : 0.06,
                shadowRadius: 8,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    headerCard: {
        borderWidth: 1.5,
        marginBottom: 20,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconCircle: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: theme.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconCircleActive: {
        backgroundColor: theme.primaryStart,
        ...Platform.select({
            ios: {
                shadowColor: theme.primaryStart,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.4,
                shadowRadius: 8,
            },
        }),
    },
    activeBadge: {
        backgroundColor: '#10b981',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
    },
    activeBadgeText: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    cardHeaderText: {
        flex: 1,
        marginLeft: 12,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.textPrimary,
    },
    cardSubtitle: {
        fontSize: 13,
        color: theme.textSecondary,
        marginTop: 2,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.textPrimary,
        marginBottom: 12,
    },
    timeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.background,
        borderRadius: 16,
        padding: 18,
        borderWidth: 1.5,
        borderColor: theme.border,
    },
    timeIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 16,
        backgroundColor: theme.cardBackground,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.border,
    },
    timeTextContainer: {
        flex: 1,
        marginLeft: 16,
    },
    timeLabel: {
        fontSize: 13,
        color: theme.textSecondary,
        fontWeight: '500',
        marginBottom: 2,
    },
    timeDisplay: {
        fontSize: 24,
        fontWeight: '700',
        color: theme.textPrimary,
        letterSpacing: 0.5,
    },
    disabledCard: {
        opacity: 0.5,
    },
    disabledText: {
        color: theme.textMuted,
    },
    helperText: {
        fontSize: 12,
        color: theme.textMuted,
        marginTop: 8,
    },
    // Horizontal Scroll Styles
    horizontalScroll: {
        paddingRight: 16,
        gap: 10,
    },
    // Language Chip Styles
    languageChip: {
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1.5,
        borderColor: theme.border,
        backgroundColor: theme.background,
        minWidth: 140,
    },
    languageChipActive: {
        borderColor: theme.primaryStart,
    },
    languageGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingVertical: 14,
        gap: 10,
    },
    languageContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingVertical: 14,
        gap: 10,
    },
    languageLabel: {
        fontSize: 14,
        color: theme.textSecondary,
        fontWeight: '500',
    },
    languageLabelActive: {
        color: '#FFF',
        fontWeight: '700',
        fontSize: 14,
    },
    // Sound Chip Styles
    soundChip: {
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 16,
        backgroundColor: theme.background,
        borderWidth: 1.5,
        borderColor: theme.border,
        gap: 8,
        minWidth: 100,
    },
    soundChipActive: {
        borderColor: theme.primaryStart,
        backgroundColor: theme.primaryStart + '10',
    },
    soundIconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: theme.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    soundIconCircleActive: {
        backgroundColor: theme.primaryStart,
    },
    soundLabel: {
        fontSize: 13,
        color: theme.textSecondary,
        fontWeight: '500',
        textAlign: 'center',
    },
    soundLabelActive: {
        color: theme.primaryStart,
        fontWeight: '700',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    counterBadge: {
        backgroundColor: theme.primaryStart,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    counterText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
    },
    topicsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    topicCard: {
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1.5,
        borderColor: theme.border,
        backgroundColor: theme.background,
    },
    topicGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 8,
    },
    topicContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 8,
    },
    disabledChip: {
        opacity: 0.5,
    },
    topicLabel: {
        fontSize: 14,
        color: theme.textSecondary,
        fontWeight: '500',
    },
    topicLabelActive: {
        color: '#FFF',
        fontWeight: '700',
        fontSize: 14,
    },
    // New Topic Carousel Styles
    topicsCarousel: {
        paddingRight: 16,
        gap: 12,
    },
    topicCardNew: {
        width: 140,
        borderRadius: 18,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: theme.border,
        backgroundColor: theme.background,
    },
    topicGradientNew: {
        padding: 16,
        alignItems: 'center',
        gap: 10,
        minHeight: 140,
        justifyContent: 'center',
    },
    topicContentNew: {
        padding: 16,
        alignItems: 'center',
        gap: 10,
        minHeight: 140,
        justifyContent: 'center',
    },
    topicIconCircle: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    topicLabelNew: {
        fontSize: 13,
        fontWeight: '700',
        color: '#FFF',
        textAlign: 'center',
    },
    topicLabelInactive: {
        fontSize: 13,
        fontWeight: '600',
        color: theme.textSecondary,
        textAlign: 'center',
    },
    checkmarkCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    // New Language Card Styles
    languageList: {
        gap: 10,
    },
    languageCardNew: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        backgroundColor: theme.cardBackground,
        borderWidth: 2,
        borderColor: theme.border,
        gap: 14,
        overflow: 'hidden',
    },
    languageCardActive: {
        borderColor: theme.primaryStart,
        backgroundColor: theme.primaryStart + '05',
    },
    languageAccent: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 4,
    },
    languageFlagCircle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: theme.border,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 4,
    },
    languageFlagCircleActive: {
        backgroundColor: theme.primaryStart + '15',
    },
    languageFlagText: {
        fontSize: 28,
    },
    languageInfo: {
        flex: 1,
    },
    languageName: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.textPrimary,
        marginBottom: 2,
    },
    languageNameActive: {
        fontWeight: '700',
        color: theme.primaryStart,
    },
    languageCode: {
        fontSize: 12,
        color: theme.textMuted,
        fontWeight: '500',
    },
    checkCircleSmall: {
        marginRight: 4,
    },
    textInput: {
        backgroundColor: theme.background,
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        color: theme.textPrimary,
        borderWidth: 1,
        borderColor: theme.border,
        minHeight: 80,
        textAlignVertical: 'top',
    },
    disabledInput: {
        opacity: 0.5,
    },
    testButton: {
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 12,
        ...Platform.select({
            ios: {
                shadowColor: theme.primaryStart,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    testGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
        gap: 12,
        borderRadius: 16,
    },
    testIconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
            },
        }),
    },
    testButtonText: {
        fontSize: 16,
        fontWeight: '700',
    },
    testBadge: {
        backgroundColor: theme.primaryStart + '15',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    testBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        color: theme.primaryStart,
        textTransform: 'uppercase',
    },
    saveButton: {
        borderRadius: 16,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: theme.primaryStart,
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.3,
                shadowRadius: 12,
            },
            android: {
                elevation: 6,
            },
        }),
    },
    saveGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
        gap: 12,
        borderWidth: 1.5,
        borderColor: theme.primaryStart + '40',
        borderRadius: 16,
    },
    saveIconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
            },
        }),
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '700',
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    devInfo: {
        marginTop: 16,
        padding: 12,
        backgroundColor: 'rgba(255,255,0,0.1)',
        borderRadius: 8,
    },
    fakeNotificationOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
    },
    fakeNotificationCard: {
        backgroundColor: isDarkMode ? '#1C1C1E' : '#FFFFFF',
        borderRadius: 20,
        width: '85%',
        maxWidth: 340,
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.4,
                shadowRadius: 24,
            },
            android: {
                elevation: 16,
            },
        }),
    },
    notifGradientHeader: {
        paddingVertical: 24,
        paddingHorizontal: 20,
        alignItems: 'center',
        position: 'relative',
    },
    notifSuccessIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    notifCloseBtn: {
        position: 'absolute',
        top: 12,
        right: 12,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    notifContent: {
        padding: 20,
        alignItems: 'center',
    },
    notifTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: theme.textPrimary,
        marginBottom: 8,
        textAlign: 'center',
    },
    notifBody: {
        fontSize: 14,
        lineHeight: 20,
        color: theme.textSecondary,
        textAlign: 'center',
        marginBottom: 20,
    },
    notifActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 12,
        gap: 8,
    },
    notifActionText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#FFF',
    },
    notifFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
        backgroundColor: isDarkMode ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.02)',
    },
    notifBrandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    notifBrandIcon: {
        width: 20,
        height: 20,
        borderRadius: 5,
        backgroundColor: theme.primaryStart + '15',
        justifyContent: 'center',
        alignItems: 'center',
    },
    notifBrandText: {
        fontSize: 12,
        fontWeight: '600',
        color: theme.textMuted,
    },
    notifTimeText: {
        fontSize: 11,
        color: theme.textMuted,
    },
    devText: {
        fontSize: 11,
        color: theme.textMuted,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
});

export default DigestSettingsScreen;
