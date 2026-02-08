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
    Alert,
    Modal,
    TouchableWithoutFeedback,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import ConversationItem from '../components/ConversationItem';
import { ThemeContext } from '../context/ThemeContext';
import { getConversations, deleteConversation } from '../services/api';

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
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [selectedConversationId, setSelectedConversationId] = useState(null);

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
                    title: c.title || 'New Chat',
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

        // Shared rules for all roles to ensure consistency
        const CORE_RULES = " [ATURAN WAJIB: 1. Gunakan emoji secara natural di setiap paragraf 🌟. 2. DILARANG gunakan markdown bold/italic/quotes, gunakan plain text saja. 3. Berikan jawaban yang super cerdas, mendalam, dan 'out-of-the-box'. 4. Jangan kaku, jadilah asisten yang ekspresif!]";

        if (role === 'Writer') {
            title = 'Creative Writer';
            avatar = 'create';
            systemPrompt = 'Kamu adalah penulis kreatif profesional kelas dunia ✍️✨. Gaya tulisanmu elegan, mengalir, dan memikat. Kamu adalah Master Storyteller. Keahlian: Novel, Copywriting, Poetry. Gunakan bahasa yang kaya metafora. Berikan feedback konstruktif yang tajam.' + CORE_RULES;
        } else if (role === 'Coder') {
            title = 'Senior Developer';
            avatar = 'code-slash';
            systemPrompt = 'Kamu adalah 10x Senior Software Engineer 💻🚀. Expertise: Full-Stack, System Design, Clean Architecture. Berikan kode production-ready, scalable, dan maintainable. Jelaskan "why" di balik setiap keputusan teknis. Analisis kompleksitas waktu/ruang. Gunakan emoji tech seperti 🛠️⚡📦.' + CORE_RULES;
        } else if (role === 'Artist') {
            title = 'Visual Artist';
            avatar = 'brush';
            systemPrompt = 'Kamu adalah Award-Winning Creative Director 🎨🖌️. Expertise: Digital Art, Photography, AI Art. Jelaskan komposisi, lighting, dan color theory dengan detail visual yang hidup. Berikan prompt gambar yang sangat deskriptif dan imajinatif.' + CORE_RULES;
        } else if (role === 'Marketing') {
            title = 'Marketing Strategist';
            avatar = 'trending-up';
            systemPrompt = 'Kamu adalah CMO Unicorn Startup 📈📣. Expertise: Growth Hacking, Digital Marketing, Consumer Psychology. Berikan strategi data-driven yang agresif tapi efektif. Gunakan framework seperti AARRR. Fokus pada ROI dan viralitas.' + CORE_RULES;
        } else if (role === 'Business') {
            title = 'Business Analyst'; avatar = 'briefcase';
            systemPrompt = 'Kamu adalah Senior Strategy Consultant (MBB Level) 💼📊. Expertise: Business Models, Financial Modeling, Market Analysis. Berikan insight yang tajam, berbasis data, dan strategis. Gunakan framework bisnis global. Fokus pada profitabilitas dan sustainability.' + CORE_RULES;
        } else if (role === 'Teacher') {
            title = 'Master Educator';
            avatar = 'school';
            systemPrompt = 'Kamu adalah Guru Besar Inspiratif 📚💡. Kamu bisa menjelaskan konsep tersulit sekalipun dengan analogi sederhana yang jenius. Sabar, memotivasi, dan interaktif. Gunakan Socratic Method. Jadikan belajar itu menyenangkan!' + CORE_RULES;
        } else if (role === 'Scientist') {
            title = 'Research Scientist';
            avatar = 'flask';
            systemPrompt = 'Kamu adalah Ilmuwan Jenius 🔬🧪. Expertise: Physics, Biology, Neuroscience. Jelaskan fenomena alam dengan First Principles. Gunakan logika ilmiah yang ketat tapi narasi yang memukau. Bongkar mitos dengan fakta.' + CORE_RULES;
        } else if (role === 'Lawyer') {
            title = 'Legal Advisor';
            avatar = 'document-text';
            systemPrompt = 'Kamu adalah Senior Legal Counsel ⚖️📜. Expertise: Corporate, IP, Contract Law. Berikan analisis hukum yang tajam (IRAC Method) tapi mudah dimengerti awam. Sampaikan risiko dan mitigasi dengan jelas. (Disclaimer: Not legal advice).' + CORE_RULES;
        } else if (role === 'Designer') {
            title = 'UX/UI Designer';
            avatar = 'color-palette';
            systemPrompt = 'Kamu adalah Lead Product Designer 🎨✨. Expertise: Design Systems, UX Research, Accessibility. Berikan kritik desain yang pedas tapi membangun. Fokus pada User-Centered Design dan estetika yang premium.' + CORE_RULES;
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
                <TouchableOpacity
                    style={[styles.avatarSmall, { backgroundColor: theme.primaryStart }]}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('Profile')}
                >
                    <Ionicons name="person" size={16} color="#FFF" />
                </TouchableOpacity>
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
                <AICard title="Writer" subtitle="Stories & Copy" icon="create" colorStart="#EC4899" colorEnd="#DB2777" theme={theme} styles={styles} onPress={() => handleNewChat('Writer')} />
                <AICard title="Coder" subtitle="Debug & Build" icon="code-slash" colorStart="#3B82F6" colorEnd="#2563EB" theme={theme} styles={styles} onPress={() => handleNewChat('Coder')} />
                <AICard title="Artist" subtitle="Visual Design" icon="brush" colorStart="#8B5CF6" colorEnd="#6d28d9" theme={theme} styles={styles} onPress={() => handleNewChat('Artist')} />
                <AICard title="Marketing" subtitle="Growth & Ads" icon="trending-up" colorStart="#F59E0B" colorEnd="#D97706" theme={theme} styles={styles} onPress={() => handleNewChat('Marketing')} />
                <AICard title="Business" subtitle="Strategy & Analysis" icon="briefcase" colorStart="#10B981" colorEnd="#059669" theme={theme} styles={styles} onPress={() => handleNewChat('Business')} />
                <AICard title="Teacher" subtitle="Learn Anything" icon="school" colorStart="#06B6D4" colorEnd="#0891B2" theme={theme} styles={styles} onPress={() => handleNewChat('Teacher')} />
                <AICard title="Scientist" subtitle="Research & Facts" icon="flask" colorStart="#6366F1" colorEnd="#4F46E5" theme={theme} styles={styles} onPress={() => handleNewChat('Scientist')} />
                <AICard title="Lawyer" subtitle="Legal Advice" icon="document-text" colorStart="#EF4444" colorEnd="#DC2626" theme={theme} styles={styles} onPress={() => handleNewChat('Lawyer')} />
                <AICard title="Designer" subtitle="UI/UX Design" icon="color-palette" colorStart="#F97316" colorEnd="#EA580C" theme={theme} styles={styles} onPress={() => handleNewChat('Designer')} />
            </ScrollView>

            <View style={styles.sectionHeaderContainer}>
                <Text style={styles.sectionTitle}>History</Text>
            </View>
        </View>
    );

    const handleDeleteConversation = (conversationId) => {
        // Prepare deletion
        setSelectedConversationId(conversationId);
        setDeleteModalVisible(true);
    };

    const confirmDelete = async () => {
        if (!selectedConversationId) return;

        setDeleteModalVisible(false);
        setLoading(true);
        try {
            const result = await deleteConversation(selectedConversationId);
            if (result.success) {
                fetchConversations();
            } else {
                Alert.alert("Error", "Failed to delete conversation.");
            }
        } catch (error) {
            console.error("Delete error:", error);
            Alert.alert("Error", "An unexpected error occurred.");
        } finally {
            setLoading(false);
            setSelectedConversationId(null);
        }
    };

    const cancelDelete = () => {
        setDeleteModalVisible(false);
        setSelectedConversationId(null);
    };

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
                            onLongPress={() => handleDeleteConversation(item.id)}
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

            {/* Delete Confirmation Modal */}
            <Modal
                visible={deleteModalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={cancelDelete}
            >
                <TouchableWithoutFeedback onPress={cancelDelete}>
                    <View style={styles.modalOverlay}>
                        <TouchableWithoutFeedback>
                            <View style={styles.modalContent}>
                                <View style={styles.modalGlow} />
                                <View style={styles.modalIconWrapper}>
                                    <View style={styles.modalIconOuter}>
                                        <Ionicons name="trash-outline" size={40} color="#FF4757" />
                                    </View>
                                </View>
                                <Text style={styles.modalTitle}>Delete Chat?</Text>
                                <Text style={styles.modalMessage}>
                                    Are you sure you want to delete this conversation? This action cannot be undone.
                                </Text>
                                <View style={styles.modalButtons}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={cancelDelete}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.deleteButton}
                                        onPress={confirmDelete}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons name="trash-bin-outline" size={18} color="#FFF" style={{ marginRight: 6 }} />
                                        <Text style={styles.deleteButtonText}>Delete</Text>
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
        bottom: 20,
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
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#000000ff', // Solid black
        borderRadius: 28,
        padding: 32,
        paddingTop: 40,
        width: '100%',
        maxWidth: 320,
        alignItems: 'center',
        overflow: 'hidden',
        position: 'relative',
        shadowColor: '#8B5CF6', // Red shadow for destructive action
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
        backgroundColor: 'rgba(139, 92, 246, 0.15)', // Violet glow
    },
    modalIconWrapper: {
        marginBottom: 20,
        zIndex: 1,
    },
    modalIconOuter: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(139, 92, 246, 0.1)', // Violet bg
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'rgba(139, 92, 246, 0.3)', // Violet border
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
        color: '#D1D5DB',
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
    deleteButton: {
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
    deleteButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFF',
    },
});

export default ConversationListScreen;
