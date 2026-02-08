/**
 * useRealtimeChat Hook
 * 
 * Custom hook for managing realtime chat functionality:
 * - Fetches and subscribes to messages
 * - Manages typing indicator
 * - Tracks online users (presence)
 * - Handles cleanup on unmount
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import {
    getRoomMessages,
    sendMessage as sendMessageService,
    subscribeToMessages,
    subscribeToTyping,
    sendTypingIndicator,
    subscribeToPresence,
    unsubscribeChannel,
} from '../services/chatService';
import { useAuth } from '../context/AuthContext';

const useRealtimeChat = (roomId) => {
    const { user, profile } = useAuth();

    // State
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState(null);
    const [typingUsers, setTypingUsers] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);

    // Refs for channels
    const messageChannelRef = useRef(null);
    const typingChannelRef = useRef(null);
    const presenceChannelRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const hasInitialized = useRef(false);

    // Fetch initial messages - only once!
    const fetchMessages = useCallback(async () => {
        if (!roomId || !user) return;

        console.log('📨 Fetching messages for room:', roomId);
        setLoading(true);
        setError(null);

        const { data, error: fetchError } = await getRoomMessages(roomId);

        if (fetchError) {
            console.error('❌ Fetch messages error:', fetchError);
            setError(fetchError);
        } else {
            console.log('✅ Fetched', data?.length || 0, 'messages');
            setMessages(data || []);
        }

        setLoading(false);
    }, [roomId, user]);

    // Send a message
    const sendMessage = useCallback(async (content, type = 'text') => {
        if (!roomId || !content.trim()) return { error: 'Invalid message' };

        setSending(true);
        const { data, error: sendError } = await sendMessageService(roomId, content, type);
        setSending(false);

        if (sendError) {
            setError(sendError);
            return { error: sendError };
        }

        // Message will be added via realtime subscription
        return { data };
    }, [roomId]);

    // Handle typing indicator
    const startTyping = useCallback(() => {
        if (!typingChannelRef.current || !user) return;

        // Send typing = true
        sendTypingIndicator(
            typingChannelRef.current,
            user.id,
            profile?.username || user.email?.split('@')[0],
            true
        );

        // Clear previous timeout
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        // Auto stop typing after 3 seconds
        typingTimeoutRef.current = setTimeout(() => {
            stopTyping();
        }, 3000);
    }, [user, profile]);

    const stopTyping = useCallback(() => {
        if (!typingChannelRef.current || !user) return;

        sendTypingIndicator(
            typingChannelRef.current,
            user.id,
            profile?.username || user.email?.split('@')[0],
            false
        );

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }
    }, [user, profile]);

    // Handle AppState changes (Background -> Foreground)
    useEffect(() => {
        const subscription = AppState.addEventListener('change', nextAppState => {
            if (nextAppState === 'active') {
                console.log('📱 App returned to foreground, refetching messages...');
                fetchMessages();
            }
        });

        return () => {
            subscription.remove();
        };
    }, [fetchMessages]);

    // Setup subscriptions - ONLY ONCE
    useEffect(() => {
        if (!roomId || !user || hasInitialized.current) return;
        // ... existing subscription code ...

        hasInitialized.current = true;
        console.log('🔌 Setting up realtime for room:', roomId);

        // Fetch initial messages
        fetchMessages();

        // Subscribe to new messages
        messageChannelRef.current = subscribeToMessages(roomId, (newMessage) => {
            setMessages(prev => {
                // Prevent duplicates
                if (prev.some(m => m.id === newMessage.id)) {
                    return prev;
                }
                return [...prev, newMessage];
            });
        });

        // Subscribe to typing indicator
        typingChannelRef.current = subscribeToTyping(roomId, (payload) => {
            if (payload.userId === user.id) return; // Ignore own typing

            setTypingUsers(prev => {
                if (payload.isTyping) {
                    if (!prev.some(u => u.userId === payload.userId)) {
                        return [...prev, { userId: payload.userId, username: payload.username }];
                    }
                } else {
                    return prev.filter(u => u.userId !== payload.userId);
                }
                return prev;
            });
        });

        // Subscribe to presence
        presenceChannelRef.current = subscribeToPresence(
            roomId,
            user.id,
            profile?.username || user.email?.split('@')[0],
            (onlineList) => {
                setOnlineUsers(onlineList);
            }
        );

        // Cleanup on unmount
        return () => {
            console.log('🔌 Cleaning up realtime for room:', roomId);
            hasInitialized.current = false;
            unsubscribeChannel(messageChannelRef.current);
            unsubscribeChannel(typingChannelRef.current);
            unsubscribeChannel(presenceChannelRef.current);

            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
        };
    }, [roomId, user?.id]); // Only depend on roomId and user.id, not the whole user object

    return {
        messages,
        loading,
        sending,
        error,
        typingUsers,
        onlineUsers,
        sendMessage,
        startTyping,
        stopTyping,
        refetch: fetchMessages,
    };
};

export default useRealtimeChat;
