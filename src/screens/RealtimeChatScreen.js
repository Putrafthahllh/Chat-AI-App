/**
 * RealtimeChatScreen - Multi-user realtime chat room
 * 
 * Features:
 * - Live message updates (no refresh needed)
 * - Typing indicator ("User is typing...")
 * - Online status indicators
 * - Message input with send button
 */

import React, { useState, useRef, useContext, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import useRealtimeChat from '../hooks/useRealtimeChat';

const RealtimeChatScreen = ({ route, navigation }) => {
    const { roomId, roomName } = route.params || {};
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { user, profile } = useAuth();

    const [inputText, setInputText] = useState('');
    const flatListRef = useRef(null);

    const {
        messages,
        loading,
        sending,
        typingUsers,
        onlineUsers,
        sendMessage,
        startTyping,
        stopTyping,
    } = useRealtimeChat(roomId);

    // Scroll to bottom when new message arrives
    useEffect(() => {
        if (messages.length > 0) {
            setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
        }
    }, [messages.length]);

    const handleSend = async () => {
        if (!inputText.trim() || sending) return;

        const content = inputText.trim();
        setInputText('');
        stopTyping();

        await sendMessage(content);
    };

    const handleTextChange = (text) => {
        setInputText(text);
        if (text.trim()) {
            startTyping();
        } else {
            stopTyping();
        }
    };

    const renderMessage = ({ item }) => {
        const isOwnMessage = item.user_id === user?.id;
        const username = item.profiles?.username || 'Unknown';
        const time = new Date(item.created_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        });

        return (
            <View style={[
                styles.messageContainer,
                isOwnMessage ? styles.ownMessage : styles.otherMessage
            ]}>
                {!isOwnMessage && (
                    <Text style={[styles.username, { color: theme.primaryStart }]}>
                        {username}
                    </Text>
                )}
                <View style={[
                    styles.messageBubble,
                    isOwnMessage
                        ? { backgroundColor: theme.primaryStart }
                        : { backgroundColor: theme.cardBackground }
                ]}>
                    <Text style={[
                        styles.messageText,
                        { color: isOwnMessage ? '#FFF' : theme.textPrimary }
                    ]}>
                        {item.content}
                    </Text>
                </View>
                <Text style={[styles.messageTime, { color: theme.textMuted }]}>
                    {time}
                </Text>
            </View>
        );
    };

    const styles = createStyles(theme, isDarkMode);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
                </TouchableOpacity>

                <View style={styles.headerInfo}>
                    <Text style={styles.headerTitle}>{roomName || 'Chat Room'}</Text>
                    <View style={styles.onlineStatus}>
                        <View style={styles.onlineDot} />
                        <Text style={styles.onlineText}>
                            {onlineUsers.length} online
                        </Text>
                    </View>
                </View>
            </View>

            {/* Messages */}
            <KeyboardAvoidingView
                style={styles.chatContainer}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={theme.primaryStart} />
                        <Text style={styles.loadingText}>Loading messages...</Text>
                    </View>
                ) : (
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        renderItem={renderMessage}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={styles.messagesList}
                        showsVerticalScrollIndicator={false}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Ionicons name="chatbubbles-outline" size={48} color={theme.textMuted} />
                                <Text style={styles.emptyText}>No messages yet</Text>
                                <Text style={styles.emptySubtext}>Send the first message!</Text>
                            </View>
                        }
                    />
                )}

                {/* Typing Indicator */}
                {typingUsers.length > 0 && (
                    <View style={styles.typingContainer}>
                        <Text style={styles.typingText}>
                            {typingUsers.map(u => u.username).join(', ')} is typing...
                        </Text>
                    </View>
                )}

                {/* Input Area */}
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Type a message..."
                        placeholderTextColor={theme.textMuted}
                        value={inputText}
                        onChangeText={handleTextChange}
                        multiline
                        maxLength={1000}
                    />
                    <TouchableOpacity
                        onPress={handleSend}
                        disabled={!inputText.trim() || sending}
                        style={styles.sendButton}
                    >
                        <LinearGradient
                            colors={inputText.trim()
                                ? [theme.primaryStart, theme.primaryEnd]
                                : [theme.textMuted, theme.textMuted]
                            }
                            style={styles.sendGradient}
                        >
                            {sending ? (
                                <ActivityIndicator size="small" color="#FFF" />
                            ) : (
                                <Ionicons name="send" size={20} color="#FFF" />
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const createStyles = (theme, isDarkMode) => StyleSheet.create({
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
    headerInfo: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: theme.textPrimary,
    },
    onlineStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    onlineDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#22c55e',
        marginRight: 6,
    },
    onlineText: {
        fontSize: 12,
        color: theme.textSecondary,
    },
    chatContainer: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: theme.textSecondary,
    },
    messagesList: {
        padding: 16,
        paddingBottom: 8,
    },
    messageContainer: {
        marginBottom: 16,
        maxWidth: '80%',
    },
    ownMessage: {
        alignSelf: 'flex-end',
        alignItems: 'flex-end',
    },
    otherMessage: {
        alignSelf: 'flex-start',
        alignItems: 'flex-start',
    },
    username: {
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 4,
    },
    messageBubble: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
    },
    messageText: {
        fontSize: 15,
        lineHeight: 20,
    },
    messageTime: {
        fontSize: 10,
        marginTop: 4,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
        color: theme.textSecondary,
        marginTop: 16,
    },
    emptySubtext: {
        fontSize: 14,
        color: theme.textMuted,
        marginTop: 4,
    },
    typingContainer: {
        paddingHorizontal: 16,
        paddingBottom: 8,
    },
    typingText: {
        fontSize: 12,
        color: theme.textSecondary,
        fontStyle: 'italic',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: theme.border,
        backgroundColor: theme.background,
    },
    textInput: {
        flex: 1,
        minHeight: 40,
        maxHeight: 100,
        backgroundColor: theme.cardBackground,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 16,
        color: theme.textPrimary,
        marginRight: 12,
    },
    sendButton: {
        width: 44,
        height: 44,
    },
    sendGradient: {
        width: '100%',
        height: '100%',
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default RealtimeChatScreen;
