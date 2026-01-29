import React, { useState, useCallback, useContext, useMemo, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    RefreshControl,
    StatusBar,
    ScrollView,
    TextInput,
    Platform,
    TouchableOpacity,
    Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import ConversationItem from '../components/ConversationItem';
import { conversations as initialConversations } from '../data/conversations';
import { ThemeContext } from '../context/ThemeContext';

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
    const [conversations, setConversations] = useState(initialConversations);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const styles = useMemo(() => createStyles(theme, isDarkMode), [theme, isDarkMode]);

    // FAB Pulse Animation
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        const pulse = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.1,
                    duration: 800,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 800,
                    useNativeDriver: true,
                }),
            ])
        );
        pulse.start();
        return () => pulse.stop();
    }, []);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        setTimeout(() => {
            setRefreshing(false);
        }, 1500);
    }, []);

    const handleNewChat = () => {
        const newConversation = {
            id: String(Date.now()),
            title: 'New Chat',
            avatar: 'chatbubble',
            lastMessage: '',
            time: 'Now',
            unread: false,
        };
        navigation.navigate('ChatDetail', { conversation: newConversation });
    };

    const renderHeader = () => (
        <View style={styles.headerContainer}>
            <View style={styles.topHeader}>
                <TouchableOpacity
                    style={styles.menuButton}
                    activeOpacity={0.7}
                >
                    <Ionicons name="menu" size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <View style={styles.topActions}>
                    <TouchableOpacity style={styles.premiumButton}>
                        <Text style={styles.premiumText}>Try premium</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.heroSection}>
                <LinearGradient
                    colors={[theme.secondaryStart, theme.primaryStart]}
                    style={styles.heroGradientOrb}
                />
                <Text style={styles.heroTitle}>Welcome to</Text>
                <Text style={styles.heroTitle}>Thinkra AI</Text>
            </View>

            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={theme.textMuted} style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search..."
                    placeholderTextColor={theme.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cardsScrollContent}
                style={styles.cardsScroll}
            >
                <AICard title="AI text" subtitle="writer" icon="create" colorStart="#EC4899" colorEnd="#DB2777" theme={theme} styles={styles} />
                <AICard title="AI image" subtitle="generator" icon="image" colorStart="#8B5CF6" colorEnd="#6d28d9" theme={theme} styles={styles} />
                <AICard title="AI code" subtitle="helper" icon="code-slash" colorStart="#3B82F6" colorEnd="#2563EB" theme={theme} styles={styles} />
            </ScrollView>

            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>History</Text>
                <TouchableOpacity>
                    <Text style={styles.seeAllText}>See all</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} backgroundColor={theme.background} />

            <FlatList
                data={conversations}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <ConversationItem
                        conversation={item}
                        onPress={() => navigation.navigate('ChatDetail', { conversation: item })}
                    />
                )}
                ListHeaderComponent={renderHeader}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={theme.accent}
                        colors={[theme.accent]}
                        progressBackgroundColor={theme.cardBackground}
                    />
                }
            />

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
    topActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    premiumButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: isDarkMode ? '#1E1E28' : '#FFF',
        borderWidth: 1,
        borderColor: theme.border,
    },
    premiumText: {
        color: theme.textPrimary,
        fontWeight: '600',
        fontSize: 13,
    },
    heroSection: {
        paddingHorizontal: 20,
        marginBottom: 24,
        position: 'relative',
    },
    heroGradientOrb: {
        position: 'absolute',
        top: -40,
        left: 10,
        width: 150,
        height: 150,
        borderRadius: 75,
        opacity: isDarkMode ? 0.4 : 0.1,
    },
    heroTitle: {
        fontSize: 32,
        fontWeight: '800',
        color: theme.textPrimary,
        lineHeight: 38,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
        marginHorizontal: 20,
        borderRadius: 25,
        paddingHorizontal: 16,
        height: 50,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: theme.border,
    },
    searchIcon: {
        marginRight: 10,
    },
    searchInput: {
        flex: 1,
        color: theme.textPrimary,
        fontSize: 16,
    },
    cardsScroll: {
        marginBottom: 24,
    },
    cardsScrollContent: {
        paddingHorizontal: 20,
    },
    cardWrapper: {
        width: 160,
        height: 160,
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
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#FFF',
        lineHeight: 22,
    },
    cardSubtitle: {
        fontSize: 18,
        fontWeight: '400',
        color: 'rgba(255,255,255,0.9)',
        lineHeight: 22,
    },
    arrowIcon: {
        alignSelf: 'flex-end',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: theme.textPrimary,
    },
    seeAllText: {
        fontSize: 14,
        color: theme.textSecondary,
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
    }
});

export default ConversationListScreen;
