import React, { useState, useRef, useEffect, useContext, useMemo } from 'react';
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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import MessageBubble from '../components/MessageBubble';
import ChatInput from '../components/ChatInput';
import TypingIndicator from '../components/TypingIndicator';
import { messages as allMessages, aiResponses } from '../data/messages';
import { ThemeContext } from '../context/ThemeContext';

const ChatDetailScreen = ({ route, navigation }) => {
    const { conversation } = route.params;
    const { isDarkMode, theme } = useContext(ThemeContext);
    const [messages, setMessages] = useState(allMessages[conversation.id] || []);
    const [isTyping, setIsTyping] = useState(false);
    const [newMessageId, setNewMessageId] = useState(null);
    const flatListRef = useRef(null);

    const screenWidth = Dimensions.get('window').width;
    const isLargeScreen = screenWidth > 768;
    const styles = useMemo(() => createStyles(theme, isLargeScreen), [theme, isLargeScreen]);

    useEffect(() => {
        if (flatListRef.current && messages.length > 0) {
            setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
        }
    }, [messages, isTyping]);

    const getCurrentTime = () => {
        const now = new Date();
        return now.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    };

    const handleSend = (text) => {
        const userMessage = {
            id: String(Date.now()),
            text,
            isUser: true,
            time: getCurrentTime(),
        };
        setMessages((prev) => [...prev, userMessage]);
        setNewMessageId(userMessage.id);
        setIsTyping(true);

        setTimeout(() => {
            setIsTyping(false);
            const randomResponse = aiResponses[Math.floor(Math.random() * aiResponses.length)];
            const aiMessage = {
                id: String(Date.now() + 1),
                text: randomResponse,
                isUser: false,
                time: getCurrentTime(),
            };
            setMessages((prev) => [...prev, aiMessage]);
            setNewMessageId(aiMessage.id);
        }, 2000 + Math.random() * 1000);
    };

    const renderMessage = ({ item }) => {
        const isNew = item.id === newMessageId;
        return <MessageBubble message={item} isNew={isNew} />;
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} backgroundColor={theme.background} />

            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                    activeOpacity={0.7}
                >
                    <View style={styles.iconButton}>
                        <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
                    </View>
                </TouchableOpacity>

                <View style={styles.headerInfo}>
                    <Text style={styles.headerTitle}>{conversation.title}</Text>
                </View>

                <TouchableOpacity activeOpacity={0.8}>
                    <LinearGradient
                        colors={[theme.secondaryStart, theme.secondaryEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.headerAvatar}
                    >
                        <Ionicons name="sparkles" size={20} color="#FFF" />
                    </LinearGradient>
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={[styles.chatContainer, isLargeScreen ? styles.webContainer : styles.mobileContainer]}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={(item) => item.id}
                    renderItem={renderMessage}
                    contentContainerStyle={styles.messagesContent}
                    showsVerticalScrollIndicator={false}
                    ListFooterComponent={isTyping ? <TypingIndicator /> : <View style={{ height: 10 }} />}
                />

                <ChatInput onSend={handleSend} />
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const createStyles = (theme, isLargeScreen) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        paddingBottom: 20,
        zIndex: 10,
        justifyContent: 'space-between',
        backgroundColor: theme.background,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
    },
    backButton: {
        padding: 4,
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.cardBackground,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.border,
    },
    headerInfo: {
        flex: 1,
        marginLeft: 16,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: theme.textPrimary,
    },
    statusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: theme.online,
        marginRight: 6,
    },
    statusText: {
        fontSize: 12,
        color: theme.textSecondary,
        fontWeight: '500',
    },
    headerAvatar: {
        width: 44,
        height: 44,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    chatContainer: {
        flex: 1,
    },
    mobileContainer: {
        width: '100%',
    },
    webContainer: {
        width: '100%',
        maxWidth: 800,
        alignSelf: 'center',
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: theme.border,
    },
    messagesContent: {
        paddingHorizontal: 0,
        paddingTop: 10,
        paddingBottom: 20,
    },
});

export default ChatDetailScreen;
