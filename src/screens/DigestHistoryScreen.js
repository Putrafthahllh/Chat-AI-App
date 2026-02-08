/**
 * DigestHistoryScreen - History dari semua digest yang sudah diterima
 */

import React, { useState, useEffect, useContext, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    ActivityIndicator,
    Share,
    Alert,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemeContext } from '../context/ThemeContext';
import { getDigestHistory } from '../services/api';
import { getTopicColors, getTopicIcon } from '../constants/digestTopics';

const DigestHistoryScreen = ({ navigation, route }) => {
    const { theme } = useContext(ThemeContext);
    const { deviceId } = route.params || {};
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchHistory = useCallback(async () => {
        try {
            const result = await getDigestHistory(deviceId);
            if (result.success) {
                setHistory(result.history || []);
            }
        } catch (error) {
            console.error('Error fetching history:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [deviceId]);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    // Auto-reload when screen comes into focus (after delete, etc)
    useFocusEffect(
        useCallback(() => {
            fetchHistory();
        }, [fetchHistory])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchHistory();
    };

    const formatDate = (dateString) => {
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



    const handleShare = async (digest) => {
        try {
            const formatDate = (dateString) => {
                const date = new Date(dateString);
                return date.toLocaleDateString('en-US', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                });
            };

            const languageFlag = {
                'id': '🇮🇩',
                'en': '🇺🇸',
                'es': '🇪🇸',
                'fr': '🇫🇷',
                'de': '🇩🇪',
                'ja': '🇯🇵',
                'ko': '🇰🇷',
            }[digest?.language || 'en'] || '📰';

            let shareMessage = `${languageFlag} Daily AI Digest - ${digest.topic}\n`;
            shareMessage += `📅 ${formatDate(digest.createdAt)}\n\n`;
            shareMessage += `${digest.content}\n\n`;
            shareMessage += `\n✨ Shared from Thinkra AI Chat App`;

            await Share.share({
                message: shareMessage,
                title: `Daily Digest: ${digest.topic}`,
            });
        } catch (error) {
            Alert.alert('Error', 'Failed to share: ' + error.message);
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={[styles.card, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
            onPress={() => navigation.navigate('DigestDetail', { digest: item })}
        >
            <View style={[styles.iconCircle, { backgroundColor: theme.primaryStart }]}>
                <Ionicons name={getTopicIcon(item.topic)} size={24} color="#FFF" />
            </View>
            <View style={styles.cardContent}>
                <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                    {item.topic?.charAt(0).toUpperCase() + item.topic?.slice(1)}
                </Text>
                <Text style={[styles.cardPreview, { color: theme.textSecondary }]} numberOfLines={2}>
                    {item.content?.substring(0, 100)}...
                </Text>
                <Text style={[styles.cardDate, { color: theme.textMuted }]}>
                    {formatDate(item.createdAt)}
                </Text>
            </View>
            <TouchableOpacity
                onPress={(e) => {
                    e.stopPropagation();
                    handleShare(item);
                }}
                style={{ padding: 8 }}
            >
                <Ionicons name="share-outline" size={20} color={theme.accent} />
            </TouchableOpacity>
            <Ionicons name="chevron-forward" size={20} color={theme.textMuted} />
        </TouchableOpacity>
    );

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
        },
        listContent: {
            padding: 16,
        },
        card: {
            flexDirection: 'row',
            alignItems: 'center',
            padding: 16,
            borderRadius: 18,
            marginBottom: 12,
            borderWidth: 1,
            overflow: 'hidden',
            ...Platform.select({
                ios: {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.06,
                    shadowRadius: 8,
                },
                android: {
                    elevation: 2,
                },
            }),
        },
        accentBar: {
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 4,
        },
        iconCircle: {
            width: 48,
            height: 48,
            borderRadius: 24,
            justifyContent: 'center',
            alignItems: 'center',
            marginLeft: 8,
        },
        iconGradient: {
            width: 48,
            height: 48,
            borderRadius: 24,
            justifyContent: 'center',
            alignItems: 'center',
        },
        cardContent: {
            flex: 1,
            marginLeft: 12,
        },
        topicRow: {
            flexDirection: 'row',
            alignItems: 'center',
            flexWrap: 'wrap',
        },
        moreTopics: {
            fontSize: 13,
            fontWeight: '700',
        },
        cardTitle: {
            fontSize: 16,
            fontWeight: '700',
        },
        cardPreview: {
            fontSize: 13,
            marginTop: 4,
        },
        cardDate: {
            fontSize: 12,
            marginTop: 6,
        },
        loadingContainer: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
        },
        emptyContainer: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 32,
        },
        emptyText: {
            fontSize: 16,
            color: theme.textMuted,
            textAlign: 'center',
            marginTop: 12,
        },
    });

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
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Digest History</Text>
            </View>

            <FlatList
                data={history}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={history.length === 0 ? { flex: 1 } : styles.listContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={theme.accent}
                        colors={[theme.accent]}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="newspaper-outline" size={64} color={theme.textMuted} />
                        <Text style={styles.emptyText}>
                            No digests found. Try generating your first digest!
                        </Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
};

export default DigestHistoryScreen;
