/**
 * DigestDetailScreen - Detail view untuk satu digest
 */

import React, { useContext, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Linking,
    Share,
    Alert,
    Platform,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemeContext } from '../context/ThemeContext';
import { getTopicColors, getTopicIcon } from '../constants/digestTopics';
import { deleteDigest } from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DigestDetailScreen = ({ navigation, route }) => {
    const { theme } = useContext(ThemeContext);
    const { digest } = route.params || {};
    const [deleting, setDeleting] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const handleDeletePress = () => {
        console.log('🗑️ Delete button tapped');
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        console.log('✅ Delete confirmed');
        setShowDeleteModal(false);
        setDeleting(true);
        try {
            const deviceId = await AsyncStorage.getItem('@deviceId');
            console.log('📱 Device ID:', deviceId);
            console.log('📰 Digest ID:', digest.id);
            console.log('🔗 Calling deleteDigest API...');

            const result = await deleteDigest(deviceId, digest.id);

            console.log('📊 Delete result:', result);

            if (result.success) {
                console.log('✅ Delete successful!');
                // Show success feedback then navigate
                setTimeout(() => navigation.goBack(), 500);
            } else {
                console.log('❌ Delete failed:', result.error);
                Alert.alert('Error', result.error || 'Failed to delete digest');
                setDeleting(false);
            }
        } catch (error) {
            console.log('💥 Delete exception:', error);
            Alert.alert('Error', error.message);
            setDeleting(false);
        }
    };



    const handleShare = async () => {
        try {
            const languageFlag = {
                'id': '🇮🇩',
                'en': '🇺🇸',
                'es': '🇪🇸',
                'fr': '🇫🇷',
                'de': '🇩🇪',
                'ja': '🇯🇵',
                'ko': '🇰🇷',
            }[digest?.language || 'en'] || '📰';

            //Format digest for sharing
            let shareMessage = `${languageFlag} Daily AI Digest - ${digest.topic}\n`;
            shareMessage += `📅 ${formatDate(digest.createdAt)}\n\n`;
            shareMessage += `${digest.content}\n\n`;

            // Add sources if available
            if (digest.sources && digest.sources.length > 0) {
                shareMessage += `🔗 Sources:\n`;
                digest.sources.forEach((source, index) => {
                    shareMessage += `${index + 1}. ${source.title ? source.title : source.uri}\n`;
                    if (source.uri) shareMessage += `   ${source.uri}\n`;
                });
                shareMessage += `\n`;
            }

            shareMessage += `\n✨ Shared from Thinkra AI Chat App`;

            const result = await Share.share({
                message: shareMessage,
                title: `Daily Digest: ${digest.topic}`,
            });

            if (result.action === Share.sharedAction) {
                console.log('Digest shared successfully');
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to share digest: ' + error.message);
        }
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
        },
        backButton: {
            padding: 8,
            marginRight: 8,
        },
        headerTitle: {
            fontSize: 18,
            fontWeight: '700',
            color: theme.textPrimary,
            flex: 1,
        },
        content: {
            flex: 1,
            padding: 16,
        },
        heroCard: {
            borderRadius: 24,
            overflow: 'hidden',
            marginBottom: 20,
            ...Platform.select({
                ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.15,
                    shadowRadius: 12,
                },
                android: {
                    elevation: 4,
                },
            }),
        },
        heroGradient: {
            padding: 28,
            alignItems: 'center',
            minHeight: 200,
            justifyContent: 'center',
        },
        heroIconContainer: {
            marginBottom: 16,
        },
        heroIcon: {
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: 'rgba(255,255,255,0.25)',
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 3,
            borderColor: 'rgba(255,255,255,0.3)',
        },
        topicBadgesContainer: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 8,
            marginBottom: 16,
            paddingHorizontal: 20,
        },
        topicBadge: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: 'rgba(255,255,255,0.25)',
            paddingHorizontal: 14,
            paddingVertical: 8,
            borderRadius: 20,
            gap: 6,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.3)',
        },
        topicBadgeText: {
            fontSize: 13,
            fontWeight: '700',
            color: '#FFF',
            textTransform: 'capitalize',
        },
        heroDateContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: 'rgba(255,255,255,0.2)',
            paddingHorizontal: 14,
            paddingVertical: 7,
            borderRadius: 16,
        },
        heroDate: {
            fontSize: 13,
            color: 'rgba(255,255,255,0.95)',
            fontWeight: '600',
        },
        contentCard: {
            backgroundColor: theme.cardBackground,
            borderRadius: 16,
            padding: 20,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: theme.border,
        },
        contentTitle: {
            fontSize: 16,
            fontWeight: '600',
            color: theme.textPrimary,
            marginBottom: 12,
        },
        contentText: {
            fontSize: 15,
            lineHeight: 24,
            color: theme.textSecondary,
        },
        sourcesTitle: {
            fontSize: 16,
            fontWeight: '600',
            color: theme.textPrimary,
            marginBottom: 12,
        },
        sourceItem: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
        },
        sourceText: {
            flex: 1,
            fontSize: 14,
            color: theme.accent,
            marginLeft: 8,
        },
        noSources: {
            fontSize: 14,
            color: theme.textMuted,
            fontStyle: 'italic',
        },
        // Custom Modal Styles
        modalOverlay: {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
            padding: 20,
        },
        modalCard: {
            backgroundColor: theme.cardBackground,
            borderRadius: 24,
            padding: 24,
            width: '100%',
            maxWidth: 340,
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
        modalIconContainer: {
            alignItems: 'center',
            marginBottom: 16,
        },
        modalIcon: {
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: 'rgba(255, 68, 68, 0.1)',
            justifyContent: 'center',
            alignItems: 'center',
        },
        modalTitle: {
            fontSize: 20,
            fontWeight: '700',
            textAlign: 'center',
            marginBottom: 8,
        },
        modalMessage: {
            fontSize: 14,
            lineHeight: 20,
            textAlign: 'center',
            marginBottom: 24,
        },
        modalButtons: {
            flexDirection: 'row',
            gap: 12,
        },
        modalButton: {
            flex: 1,
            paddingVertical: 14,
            borderRadius: 12,
            alignItems: 'center',
        },
        cancelButton: {
            borderWidth: 1.5,
            borderColor: theme.border,
        },
        cancelButtonText: {
            fontSize: 16,
            fontWeight: '600',
        },
        deleteButton: {
            backgroundColor: '#ff4444',
        },
        deleteButtonText: {
            fontSize: 16,
            fontWeight: '700',
            color: '#FFF',
        },
    });

    if (!digest) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Digest Detail</Text>
                </View>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: theme.textMuted }}>Digest not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Digest Detail</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity onPress={handleShare} style={styles.backButton} disabled={deleting}>
                        <Ionicons name="share-social-outline" size={24} color={deleting ? theme.textMuted : theme.accent} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleDeletePress} style={styles.backButton} disabled={deleting}>
                        {deleting ? (
                            <ActivityIndicator size="small" color={theme.accent} />
                        ) : (
                            <Ionicons name="trash-outline" size={24} color="#ff4444" />
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Hero Card with Topic Badges */}
                <View style={styles.heroCard}>
                    <LinearGradient
                        colors={getTopicColors(Array.isArray(digest.topic) ? digest.topic[0] : digest.topic)}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.heroGradient}
                    >
                        <View style={styles.heroIconContainer}>
                            <View style={styles.heroIcon}>
                                <Ionicons
                                    name={getTopicIcon(Array.isArray(digest.topic) ? digest.topic[0] : digest.topic)}
                                    size={36}
                                    color="#FFF"
                                />
                            </View>
                        </View>

                        {/* Topic Badges */}
                        <View style={styles.topicBadgesContainer}>
                            {(Array.isArray(digest.topic) ? digest.topic : [digest.topic]).map((topic, index) => (
                                <View key={index} style={styles.topicBadge}>
                                    <Ionicons name={getTopicIcon(topic)} size={14} color="#FFF" />
                                    <Text style={styles.topicBadgeText}>
                                        {topic.charAt(0).toUpperCase() + topic.slice(1)}
                                    </Text>
                                </View>
                            ))}
                        </View>

                        <View style={styles.heroDateContainer}>
                            <Ionicons name="calendar-outline" size={14} color="rgba(255,255,255,0.9)" />
                            <Text style={styles.heroDate}>{formatDate(digest.createdAt)}</Text>
                        </View>
                    </LinearGradient>
                </View>

                {/* Content */}
                <View style={styles.contentCard}>
                    <Text style={styles.contentTitle}>📰 News Summary</Text>
                    <Text style={styles.contentText}>{digest.content}</Text>
                </View>

                {/* Sources */}
                {digest.sources && digest.sources.length > 0 && (
                    <View style={styles.contentCard}>
                        <Text style={styles.sourcesTitle}>🔗 Sources</Text>
                        {digest.sources.map((source, index) => (
                            <TouchableOpacity
                                key={index}
                                style={styles.sourceItem}
                                onPress={() => source.uri && Linking.openURL(source.uri)}
                            >
                                <Ionicons name="link" size={16} color={theme.accent} />
                                <Text style={styles.sourceText} numberOfLines={1}>
                                    {source.title || source.uri}
                                </Text>
                                <Ionicons name="open-outline" size={16} color={theme.textMuted} />
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {(!digest.sources || digest.sources.length === 0) && (
                    <View style={styles.contentCard}>
                        <Text style={styles.sourcesTitle}>🔗 Sources</Text>
                        <Text style={styles.noSources}>No sources recorded</Text>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Custom Delete Confirmation Modal */}
            {showDeleteModal && (
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        {/* Icon */}
                        <View style={styles.modalIconContainer}>
                            <View style={styles.modalIcon}>
                                <Ionicons name="trash-bin" size={32} color="#ff4444" />
                            </View>
                        </View>

                        {/* Title */}
                        <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                            Delete Digest?
                        </Text>

                        {/* Message */}
                        <Text style={[styles.modalMessage, { color: theme.textSecondary }]}>
                            This digest will be permanently deleted. This action cannot be undone.
                        </Text>

                        {/* Buttons */}
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.cardBackground }]}
                                onPress={() => {
                                    console.log('❌ Delete cancelled');
                                    setShowDeleteModal(false);
                                }}
                            >
                                <Text style={[styles.cancelButtonText, { color: theme.textPrimary }]}>
                                    Cancel
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalButton, styles.deleteButton]}
                                onPress={confirmDelete}
                            >
                                <Text style={styles.deleteButtonText}>Delete</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
};

export default DigestDetailScreen;
