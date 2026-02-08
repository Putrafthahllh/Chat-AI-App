import React, { useState, useRef, useEffect, useContext, useMemo, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    TouchableOpacity,
    StatusBar,
    Dimensions,
    Modal,
    TextInput,
    Alert,
    ScrollView,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import ChatInput from '../components/ChatInput';
import TypingIndicator from '../components/TypingIndicator';
import { ThemeContext } from '../context/ThemeContext';
import { sendMessageToAI, sendMessageWithStreaming, getConversationHistory, updateSystemPrompt, getSystemPrompt, sendMessageWithImage } from '../services/api';

// Suggestion chips for empty state
const SUGGESTIONS = [
    "Let's break down a complex idea",
    "Give me clarity on this topic",
    "Help me design a better solution",
    "Think through this problem with me"
];

// Message Bubble Component with actions
const MessageBubble = ({ message, isNew, theme, onCopy, onLike, onDislike, feedback, copied }) => {
    const isUser = message.isUser;

    return (
        <View style={[
            styles.messageBubbleContainer,
            isUser ? styles.userBubbleContainer : styles.aiBubbleContainer
        ]}>
            {!isUser && (
                <View style={[styles.avatarSmall, { backgroundColor: theme.accent }]}>
                    <Ionicons name="sparkles" size={14} color="#FFF" />
                </View>
            )}
            <View style={{ flex: 1 }}>
                {isUser ? (
                    <LinearGradient
                        colors={[theme.primaryStart || '#A97BF8', theme.primaryEnd || '#7C5CF8']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={[styles.messageBubble, styles.userBubble]}
                    >
                        <Text style={[styles.messageText, { color: '#FFF' }]}>
                            {message.text}
                        </Text>
                    </LinearGradient>
                ) : (
                    <View style={[
                        styles.messageBubble,
                        styles.aiBubble,
                        { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: 0 }
                    ]}>
                        <Text style={[styles.messageText, { color: theme.textPrimary }, styles.aiMessageText]}>
                            {message.text}
                        </Text>
                    </View>
                )}
                {/* Action buttons below AI messages */}
                {!isUser && (
                    <View style={styles.messageActions}>
                        <TouchableOpacity style={styles.actionBtn} onPress={onCopy}>
                            <Ionicons
                                name={copied ? "checkmark" : "copy-outline"}
                                size={18}
                                color={copied ? '#34C759' : theme.textMuted}
                            />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtn} onPress={onLike}>
                            <Ionicons
                                name={feedback === 'like' ? "thumbs-up" : "thumbs-up-outline"}
                                size={18}
                                color={feedback === 'like' ? theme.accent : theme.textMuted}
                            />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtn} onPress={onDislike}>
                            <Ionicons
                                name={feedback === 'dislike' ? "thumbs-down" : "thumbs-down-outline"}
                                size={18}
                                color={feedback === 'dislike' ? '#FF3B30' : theme.textMuted}
                            />
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </View>
    );
};

// Welcome Screen Component
const WelcomeScreen = ({ theme, onSelectSuggestion, isMobile }) => (
    <View style={[styles.welcomeContainer, { paddingHorizontal: isMobile ? 16 : 24 }]}>
        <View style={[styles.welcomeIcon, {
            backgroundColor: theme.accent + '20',
            width: isMobile ? 60 : 80,
            height: isMobile ? 60 : 80,
            borderRadius: isMobile ? 30 : 40,
        }]}>
            <Ionicons name="sparkles" size={isMobile ? 28 : 40} color={theme.accent} />
        </View>
        <Text style={[styles.welcomeTitle, {
            color: theme.textPrimary,
            fontSize: isMobile ? 22 : 28,
        }]}>
            What can I help with?
        </Text>
        <Text style={[styles.welcomeSubtitle, {
            color: theme.textMuted,
            fontSize: isMobile ? 14 : 16,
        }]}>
            Ask me anything or choose a suggestion below
        </Text>
        <View style={[styles.suggestionsContainer, { gap: isMobile ? 8 : 12 }]}>
            {SUGGESTIONS.map((suggestion, index) => (
                <TouchableOpacity
                    key={index}
                    style={[styles.suggestionChip, {
                        backgroundColor: theme.cardBackground,
                        borderColor: theme.border,
                        paddingHorizontal: isMobile ? 14 : 18,
                        paddingVertical: isMobile ? 14 : 16,
                        width: isMobile ? '48%' : '48%',
                    }]}
                    onPress={() => onSelectSuggestion(suggestion)}
                >
                    <Text style={[styles.suggestionText, {
                        color: theme.textPrimary,
                        fontSize: isMobile ? 13 : 14,
                    }]}>
                        {suggestion}
                    </Text>
                </TouchableOpacity>
            ))}
        </View>
    </View>
);

const ChatDetailScreen = ({ route, navigation }) => {
    const { conversation } = route.params;
    const { isDarkMode, theme } = useContext(ThemeContext);
    const [messages, setMessages] = useState([]);
    const [isTyping, setIsTyping] = useState(false);
    const [newMessageId, setNewMessageId] = useState(null);
    const [streamingText, setStreamingText] = useState('');
    const [useStreaming, setUseStreaming] = useState(true);
    const [promptModalVisible, setPromptModalVisible] = useState(false);
    const [customPrompt, setCustomPrompt] = useState(conversation.systemPrompt || '');
    const [feedbackState, setFeedbackState] = useState({}); // { messageId: 'like' | 'dislike' }
    const [copiedState, setCopiedState] = useState({}); // { messageId: true }
    const flatListRef = useRef(null);
    const streamingMessageIdRef = useRef(null);

    const screenWidth = Dimensions.get('window').width;
    const isLargeScreen = screenWidth > 768;
    const isMobile = screenWidth < 480;

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const result = await getConversationHistory(conversation.id);
                if (result.success && result.history) {
                    const historyMessages = result.history.map((msg, index) => ({
                        id: `hist_${index}_${Date.now()}`,
                        text: msg.text,
                        isUser: msg.role === 'user',
                        time: '',
                    }));
                    setMessages(historyMessages);
                }
            } catch (error) {
                console.log('New chat or fetch error', error);
            }
        };
        fetchHistory();
    }, [conversation.id]);

    useEffect(() => {
        if (flatListRef.current && messages.length > 0) {
            setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
        }
    }, [messages, isTyping, streamingText]);

    const getCurrentTime = () => {
        const now = new Date();
        return now.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    };

    const handleSend = async (text) => {
        const userMessage = {
            id: String(Date.now()),
            text,
            isUser: true,
            time: getCurrentTime(),
        };
        setMessages((prev) => [...prev, userMessage]);
        setNewMessageId(userMessage.id);
        setIsTyping(true);

        if (useStreaming && Platform.OS === 'web') {
            const streamingId = String(Date.now() + 1);
            streamingMessageIdRef.current = streamingId;
            setStreamingText('');

            try {
                await sendMessageWithStreaming(
                    text,
                    conversation.id,
                    (chunk) => {
                        setStreamingText((prev) => prev + chunk);
                    },
                    (fullText, convId) => {
                        setIsTyping(false);
                        setStreamingText('');
                        const aiMessage = {
                            id: streamingId,
                            text: fullText,
                            isUser: false,
                            time: getCurrentTime(),
                        };
                        setMessages((prev) => [...prev, aiMessage]);
                        setNewMessageId(aiMessage.id);
                    },
                    customPrompt
                );
            } catch (error) {
                setIsTyping(false);
                setStreamingText('');
                const errorMessage = {
                    id: String(Date.now() + 1),
                    text: '⚠️ Gagal menghubungi server.',
                    isUser: false,
                    time: getCurrentTime(),
                };
                setMessages((prev) => [...prev, errorMessage]);
            }
        } else {
            try {
                const result = await sendMessageToAI(text, conversation.id, customPrompt);
                setIsTyping(false);
                if (result.success) {
                    const aiMessage = {
                        id: String(Date.now() + 1),
                        text: result.response,
                        isUser: false,
                        time: getCurrentTime(),
                    };
                    setMessages((prev) => [...prev, aiMessage]);
                    setNewMessageId(aiMessage.id);
                } else {
                    const errorMessage = {
                        id: String(Date.now() + 1),
                        text: `⚠️ ${result.error || 'Terjadi kesalahan.'}`,
                        isUser: false,
                        time: getCurrentTime(),
                    };
                    setMessages((prev) => [...prev, errorMessage]);
                }
            } catch (error) {
                setIsTyping(false);
                const errorMessage = {
                    id: String(Date.now() + 1),
                    text: '⚠️ Gagal menghubungi server.',
                    isUser: false,
                    time: getCurrentTime(),
                };
                setMessages((prev) => [...prev, errorMessage]);
            }
        }
    };

    const handleSendWithImage = async (text, image) => {
        const userMessage = {
            id: String(Date.now()),
            text: text || '📷 [Image sent]',
            isUser: true,
            time: getCurrentTime(),
            image: image.uri,
        };
        setMessages((prev) => [...prev, userMessage]);
        setNewMessageId(userMessage.id);
        setIsTyping(true);

        try {
            const result = await sendMessageWithImage(text, image, conversation.id);
            setIsTyping(false);
            if (result.success) {
                const aiMessage = {
                    id: String(Date.now() + 1),
                    text: result.response,
                    isUser: false,
                    time: getCurrentTime(),
                };
                setMessages((prev) => [...prev, aiMessage]);
                setNewMessageId(aiMessage.id);
            } else {
                const errorMessage = {
                    id: String(Date.now() + 1),
                    text: `⚠️ ${result.error || 'Gagal menganalisis gambar.'}`,
                    isUser: false,
                    time: getCurrentTime(),
                };
                setMessages((prev) => [...prev, errorMessage]);
            }
        } catch (error) {
            setIsTyping(false);
            setMessages((prev) => [...prev, {
                id: String(Date.now() + 1),
                text: '⚠️ Gagal menghubungi server.',
                isUser: false,
                time: getCurrentTime(),
            }]);
        }
    };

    const handleCopy = async (messageId, text) => {
        try {
            await Clipboard.setStringAsync(text);
            setCopiedState(prev => ({ ...prev, [messageId]: true }));
            // Reset copied state after 2 seconds
            setTimeout(() => {
                setCopiedState(prev => ({ ...prev, [messageId]: false }));
            }, 2000);
        } catch (error) {
            Alert.alert('Error', 'Failed to copy text');
        }
    };

    const handleLike = (messageId) => {
        setFeedbackState(prev => ({
            ...prev,
            [messageId]: prev[messageId] === 'like' ? null : 'like'
        }));
    };

    const handleDislike = (messageId) => {
        setFeedbackState(prev => ({
            ...prev,
            [messageId]: prev[messageId] === 'dislike' ? null : 'dislike'
        }));
    };

    const renderMessage = ({ item }) => {
        const isNew = item.id === newMessageId;
        return (
            <MessageBubble
                message={item}
                isNew={isNew}
                theme={theme}
                onCopy={() => handleCopy(item.id, item.text)}
                onLike={() => handleLike(item.id)}
                onDislike={() => handleDislike(item.id)}
                feedback={feedbackState[item.id]}
                copied={copiedState[item.id]}
            />
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
            <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} backgroundColor={theme.background} />

            {/* Minimal Header */}
            <View style={[styles.header, { borderBottomColor: theme.border, backgroundColor: theme.background, zIndex: 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
                </TouchableOpacity>

                <Text style={[styles.headerTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                    {messages.length === 0 ? 'New Chat' : conversation.title || 'Chat'}
                </Text>

                <TouchableOpacity
                    style={styles.headerBtn}
                    onPress={() => {
                        getSystemPrompt(conversation.id).then(res => {
                            if (res.success) setCustomPrompt(res.systemPrompt);
                        });
                        setPromptModalVisible(true);
                    }}
                >
                    <Ionicons name="settings-outline" size={22} color={theme.textPrimary} />
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={[styles.chatContainer, isLargeScreen && styles.webContainer]}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
                {/* Welcome Screen or Message List */}
                {messages.length === 0 && !isTyping ? (
                    <WelcomeScreen theme={theme} onSelectSuggestion={handleSend} isMobile={isMobile} />
                ) : (
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={(item) => item.id}
                        renderItem={renderMessage}
                        contentContainerStyle={styles.messagesContent}
                        showsVerticalScrollIndicator={false}
                        ListFooterComponent={
                            <>
                                {streamingText ? (
                                    <View style={styles.messageBubbleContainer}>
                                        <View style={[styles.avatarSmall, { backgroundColor: theme.accent }]}>
                                            <Ionicons name="sparkles" size={14} color="#FFF" />
                                        </View>
                                        <View style={styles.aiBubble}>
                                            <Text style={[styles.messageText, { color: theme.textPrimary }]}>
                                                {streamingText}
                                            </Text>
                                            <View style={[styles.cursor, { backgroundColor: theme.accent }]} />
                                        </View>
                                    </View>
                                ) : isTyping ? (
                                    <TypingIndicator />
                                ) : null}
                            </>
                        }
                    />
                )}

                <ChatInput onSend={handleSend} onSendWithImage={handleSendWithImage} />
            </KeyboardAvoidingView>

            {/* System Prompt Modal */}
            <Modal
                visible={promptModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setPromptModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
                        <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>System Prompt</Text>
                        <TextInput
                            style={[styles.promptInput, { color: theme.textPrimary, borderColor: theme.border }]}
                            placeholder="Custom system prompt..."
                            placeholderTextColor={theme.textMuted}
                            value={customPrompt}
                            onChangeText={setCustomPrompt}
                            multiline
                            numberOfLines={6}
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalBtn, { backgroundColor: theme.border }]}
                                onPress={() => setPromptModalVisible(false)}
                            >
                                <Text style={{ color: theme.textPrimary }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalBtn, { backgroundColor: theme.accent }]}
                                onPress={async () => {
                                    const result = await updateSystemPrompt(conversation.id, customPrompt);
                                    if (result.success) {
                                        Alert.alert('Success', 'System prompt saved!');
                                    }
                                    setPromptModalVisible(false);
                                }}
                            >
                                <Text style={{ color: '#FFF' }}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    headerBtn: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        flex: 1,
        textAlign: 'center',
        marginHorizontal: 16,
    },
    chatContainer: {
        flex: 1,
    },
    webContainer: {
        maxWidth: 800,
        alignSelf: 'center',
        width: '100%',
    },
    messagesContent: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 20,
    },
    // Welcome Screen
    welcomeContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingBottom: 100,
    },
    welcomeIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    welcomeTitle: {
        fontSize: 28,
        fontWeight: '700',
        marginBottom: 8,
        textAlign: 'center',
    },
    welcomeSubtitle: {
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 32,
    },
    suggestionsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 12,
        width: '100%',
        maxWidth: 500,
    },
    suggestionChip: {
        paddingHorizontal: 18,
        paddingVertical: 16,
        borderRadius: 16,
        borderWidth: 1,
        minHeight: 70,
        justifyContent: 'center',
    },
    suggestionText: {
        fontSize: 14,
        lineHeight: 20,
    },
    // Message Bubbles
    messageBubbleContainer: {
        flexDirection: 'row',
        marginBottom: 16,
        alignItems: 'flex-start',
    },
    userBubbleContainer: {
        justifyContent: 'flex-end',
    },
    aiBubbleContainer: {
        justifyContent: 'flex-start',
    },
    avatarSmall: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
        marginTop: 4,
    },
    messageBubble: {
        maxWidth: '85%',
        paddingHorizontal: 0,
        paddingVertical: 4,
        borderRadius: 20,
    },
    userBubble: {
        marginLeft: 'auto',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomRightRadius: 4,
    },
    aiBubble: {
        borderBottomLeftRadius: 4,
    },
    messageText: {
        fontSize: 16,
        lineHeight: 24,
    },
    aiMessageText: {
        fontSize: 17,
        lineHeight: 26,
    },
    messageActions: {
        flexDirection: 'row',
        marginTop: 8,
        gap: 16,
    },
    actionBtn: {
        padding: 8,
        marginRight: 4,
    },
    cursor: {
        width: 8,
        height: 16,
        marginTop: 4,
        borderRadius: 2,
    },
    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 20,
        padding: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 16,
        textAlign: 'center',
    },
    promptInput: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        minHeight: 120,
        textAlignVertical: 'top',
        fontSize: 14,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 16,
        gap: 12,
    },
    modalBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
});

export default ChatDetailScreen;
