import React, { useState, useCallback, useContext, useMemo, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SectionList,
    RefreshControl,
    StatusBar,
    ScrollView,
    TextInput,
    Platform,
    TouchableOpacity,
    Animated,
    ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import ConversationItem from '../components/ConversationItem';
import { ThemeContext } from '../context/ThemeContext';
import { getConversations } from '../services/api';

const AICard = ({ title, subtitle, icon, colorStart, colorEnd, onPress, theme, styles }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={styles.cardWrapper}>
        <View style={styles.cardContainer}>
            <LinearGradient
                colors={[colorStart, colorEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            <View style={styles.cardOverlay} />

            <View style={styles.cardContent}>
                <View style={[styles.iconCircle, { backgroundColor: 'rgba(255, 255, 255, 0.2)' }]}>
                    <Ionicons name={icon} size={22} color="#FFF" />
                </View>
                <View>
                    <Text style={styles.cardTitle}>{title}</Text>
                    <Text style={styles.cardSubtitle}>{subtitle}</Text>
                </View>
                <View style={styles.arrowIcon}>
                    <Ionicons name="arrow-forward" size={16} color="#FFF" />
                </View>
            </View>
        </View>
    </TouchableOpacity>
);

const ConversationListScreen = ({ navigation }) => {
    const { isDarkMode, theme } = useContext(ThemeContext);
    const [sections, setSections] = useState([]);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);

    const styles = useMemo(() => createStyles(theme, isDarkMode), [theme, isDarkMode]);
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        const pulse = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.1, duration: 800, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            ])
        );
        pulse.start();
        return () => pulse.stop();
    }, []);

    const groupConversations = (conversations) => {
        const groups = {
            'Today': [],
            'Yesterday': [],
            'Previous 7 Days': [],
            'Older': []
        };

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const lastWeek = new Date(today);
        lastWeek.setDate(lastWeek.getDate() - 7);

        conversations.forEach(c => {
            const date = c.rawDate ? new Date(c.rawDate) : new Date();
            const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());

            if (dateOnly.getTime() === today.getTime()) {
                groups['Today'].push(c);
            } else if (dateOnly.getTime() === yesterday.getTime()) {
                groups['Yesterday'].push(c);
            } else if (dateOnly > lastWeek) {
                groups['Previous 7 Days'].push(c);
            } else {
                groups['Older'].push(c);
            }
        });

        // Use custom order for keys
        const orderedKeys = ['Today', 'Yesterday', 'Previous 7 Days', 'Older'];
        return orderedKeys
            .filter(key => groups[key].length > 0)
            .map(key => ({
                title: key,
                data: groups[key]
            }));
    };

    const fetchConversations = useCallback(async () => {
        try {
            const result = await getConversations();
            if (result.success) {
                const formatted = result.conversations.map(c => ({
                    id: c.id,
                    title: c.messageCount > 0 ? c.lastMessage : 'New Chat',
                    avatar: c.hasCustomPrompt ? 'sparkles' : 'chatbubble',
                    lastMessage: c.lastMessage || 'Start a new conversation',
                    time: c.createdAt ? new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
                    rawDate: c.createdAt,
                    unread: false
                }));
                // Sort by rawDate desc first
                formatted.sort((a, b) => new Date(b.rawDate) - new Date(a.rawDate));
                setSections(groupConversations(formatted));
            }
        } catch (error) {
            console.error('Failed to fetch conversations:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            fetchConversations();
        });
        return unsubscribe;
    }, [navigation, fetchConversations]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchConversations();
    }, [fetchConversations]);

    const handleNewChat = (role = null) => {
        let title = 'New Chat';
        let avatar = 'chatbubble';
        let systemPrompt = '';

        if (role === 'Writer') {
            title = 'Writer Chat';
            avatar = 'create';
            systemPrompt = 'Kamu adalah penulis kreatif profesional kelas dunia. Gaya tulisanmu elegan, mengalir, dan memikat. Kamu ahli dalam storytelling, copywriting, dan puisi. Gunakan bahasa Indonesia yang kaya dan ekspresif. Hindari bahasa kaku seperti robot.';
        } else if (role === 'Coder') {
            title = 'Coder Chat';
            avatar = 'code-slash';
            systemPrompt = 'Kamu adalah Senior Software Engineer 10x developer. Bersikaplah to-the-point, berikan solusi kode yang bersih, efisien, dan modern. Selalu jelaskan "mengapa" di balik kodemu. Fokus pada best practices dan clean architecture. Hindari basa-basi berlebihan.';
        } else if (role === 'Artist') {
            title = 'Artist Chat';
            avatar = 'image';
            systemPrompt = 'Kamu adalah Direktur Seni Visual yang visioner. Kamu membantu pengguna memvisualisasikan ide mereka menjadi prompt gambar yang detail dan estetik. Jelaskan komposisi, pencahayaan, dan gaya seni (seperti Cyberpunk, Surrealism, Realistic) untuk menghasilkan gambar terbaik.';
        }

        const newConversation = {
            id: String(Date.now()),
            title,
            avatar,
            lastMessage: '',
            time: 'Now',
            unread: false,
            systemPrompt: systemPrompt
        };
        navigation.navigate('ChatDetail', { conversation: newConversation });
    };

    const renderHeader = () => (
        <View style={styles.headerContainer}>
            <View style={styles.topHeader}>
                <TouchableOpacity style={styles.menuButton} activeOpacity={0.7}>
                    <Ionicons name="menu" size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <View style={[styles.avatarSmall, { backgroundColor: theme.primaryStart }]}>
                    <Ionicons name="person" size={16} color="#FFF" />
                </View>
            </View>

            <View style={styles.heroSection}>
                <Text style={styles.heroTitle}>Thinkra AI</Text>
                <Text style={styles.heroSubtitle}>Your intelligent creative partner</Text>
            </View>

            <TouchableOpacity style={styles.searchButton}>
                <Ionicons name="search" size={20} color={theme.textMuted} />
                <Text style={styles.searchPlaceholder}>Search conversations...</Text>
            </TouchableOpacity>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cardsScrollContent}
                style={styles.cardsScroll}
            >
                <AICard title="Writer" subtitle="Blog & Copy" icon="create" colorStart="#EC4899" colorEnd="#DB2777" theme={theme} styles={styles} onPress={() => handleNewChat('Writer')} />
                <AICard title="Coder" subtitle="Debug & Fix" icon="code-slash" colorStart="#3B82F6" colorEnd="#2563EB" theme={theme} styles={styles} onPress={() => handleNewChat('Coder')} />
                <AICard title="Artist" subtitle="Image Gen" icon="image" colorStart="#8B5CF6" colorEnd="#6d28d9" theme={theme} styles={styles} onPress={() => handleNewChat('Artist')} />
            </ScrollView>

            <View style={styles.sectionHeaderContainer}>
                <Text style={styles.sectionTitle}>History</Text>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} backgroundColor={theme.background} />

            {loading ? (
                <View style={{ padding: 20, flex: 1, justifyContent: 'center' }}>
                    <ActivityIndicator size="large" color={theme.accent} />
                </View>
            ) : (
                <SectionList
                    sections={sections}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <ConversationItem
                            conversation={item}
                            onPress={() => navigation.navigate('ChatDetail', { conversation: item })}
                        />
                    )}
                    renderSectionHeader={({ section: { title } }) => (
                        <View style={styles.dateHeader}>
                            <Text style={styles.dateHeaderText}>{title}</Text>
                        </View>
                    )}
                    ListHeaderComponent={renderHeader}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    stickySectionHeadersEnabled={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={theme.accent}
                            colors={[theme.accent]}
                            progressBackgroundColor={theme.cardBackground}
                        />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Ionicons name="chatbubbles-outline" size={48} color={theme.textMuted} />
                            <Text style={styles.emptyText}>No conversations yet</Text>
                        </View>
                    }
                />
            )}

            <TouchableOpacity onPress={handleNewChat} activeOpacity={0.8} style={styles.floatingButton}>
                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                    <LinearGradient
                        colors={[theme.primaryStart, theme.primaryEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.floatingGradient}
                    >
                        <Ionicons name="add" size={32} color="#FFF" />
                    </LinearGradient>
                </Animated.View>
            </TouchableOpacity>
        </SafeAreaView>
    );
};

const createStyles = (theme, isDarkMode) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    listContent: {
        paddingBottom: 100,
    },
    headerContainer: {
        paddingBottom: 10,
    },
    topHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginTop: 10,
        marginBottom: 20,
    },
    menuButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.cardBackground,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.border,
    },
    avatarSmall: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    heroSection: {
        paddingHorizontal: 20,
        marginBottom: 24,
    },
    heroTitle: {
        fontSize: 32,
        fontWeight: '800',
        color: theme.textPrimary,
        lineHeight: 38,
    },
    heroSubtitle: {
        fontSize: 16,
        color: theme.textSecondary,
        marginTop: 4,
    },
    searchButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.cardBackground,
        marginHorizontal: 20,
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 50,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: theme.border,
    },
    searchPlaceholder: {
        marginLeft: 10,
        color: theme.textMuted,
        fontSize: 16,
    },
    cardsScroll: {
        marginBottom: 24,
    },
    cardsScrollContent: {
        paddingHorizontal: 20,
    },
    cardWrapper: {
        width: 140,
        height: 140,
        marginRight: 12,
    },
    cardContainer: {
        flex: 1,
        borderRadius: 24,
        overflow: 'hidden',
        position: 'relative',
    },
    cardOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.1)',
    },
    cardContent: {
        flex: 1,
        padding: 16,
        justifyContent: 'space-between',
    },
    iconCircle: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFF',
    },
    cardSubtitle: {
        fontSize: 12,
        fontWeight: '400',
        color: 'rgba(255,255,255,0.9)',
    },
    arrowIcon: {
        alignSelf: 'flex-end',
    },
    sectionHeaderContainer: {
        paddingHorizontal: 20,
        marginBottom: 10,
    },
    dateHeader: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        backgroundColor: theme.background,
    },
    dateHeaderText: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.textMuted,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: theme.textPrimary,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
    },
    emptyText: {
        marginTop: 12,
        fontSize: 16,
        color: theme.textMuted,
    },
    floatingButton: {
        position: 'absolute',
        bottom: Platform.OS === 'ios' ? 100 : 90,
        right: 20,
        zIndex: 100,
    },
    floatingGradient: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: theme.primaryStart,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 12,
        elevation: 8,
    },
});

export default ConversationListScreen;
