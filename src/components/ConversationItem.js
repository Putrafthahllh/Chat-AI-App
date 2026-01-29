import React, { useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemeContext } from '../context/ThemeContext';
import { fonts } from '../theme/styles';

const getIconMeta = (avatar, theme) => {
    switch (avatar) {
        case 'brush':
            return { icon: 'brush-outline', gradients: ['#EC4899', '#DB2777'] };
        case 'code':
            return { icon: 'code-slash-outline', gradients: ['#3B82F6', '#2563EB'] };
        case 'create':
            return { icon: 'create-outline', gradients: ['#F59E0B', '#D97706'] };
        case 'calculator':
            return { icon: 'calculator-outline', gradients: ['#10B981', '#059669'] };
        case 'airplane':
            return { icon: 'airplane-outline', gradients: ['#8B5CF6', '#7C3AED'] };
        case 'fitness':
            return { icon: 'fitness-outline', gradients: ['#EF4444', '#DC2626'] };
        case 'sparkles':
            return { icon: 'sparkles', gradients: [theme.secondaryStart, theme.primaryStart] };
        default:
            return { icon: 'person-outline', gradients: ['#64748B', '#475569'] };
    }
};

const ConversationItem = ({ conversation, onPress }) => {
    const { theme } = useContext(ThemeContext);
    const meta = getIconMeta(conversation.avatar, theme);

    return (
        <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
            <View style={styles.avatarContainer}>
                <LinearGradient
                    colors={meta.gradients}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.avatarGradient}
                >
                    <Ionicons name={meta.icon} size={24} color="#FFF" />
                </LinearGradient>
                {conversation.unread && <View style={[styles.unreadDot, { backgroundColor: theme.accent, borderColor: theme.background }]} />}
            </View>

            <View style={[styles.content, { borderBottomColor: theme.border }]}>
                <View style={styles.topRow}>
                    <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
                        {conversation.title}
                    </Text>
                    <Text style={[styles.time, { color: theme.textMuted }]}>{conversation.time}</Text>
                </View>

                <View style={styles.bottomRow}>
                    <Text style={[styles.lastMessage, { color: theme.textSecondary }]} numberOfLines={1}>
                        {conversation.lastMessage || 'No messages yet'}
                    </Text>
                </View>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingVertical: 12,
        alignItems: 'center',
    },
    avatarContainer: {
        width: 56,
        height: 56,
        marginRight: 16,
        position: 'relative',
    },
    avatarGradient: {
        width: '100%',
        height: '100%',
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    unreadDot: {
        position: 'absolute',
        top: -2,
        right: -2,
        width: 14,
        height: 14,
        borderRadius: 7,
        borderWidth: 2,
    },
    content: {
        flex: 1,
        paddingVertical: 4,
        borderBottomWidth: 1,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    title: {
        fontSize: 17,
        fontWeight: '600',
        fontFamily: fonts.semiBold,
    },
    time: {
        fontSize: 12,
    },
    bottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    lastMessage: {
        fontSize: 14,
        fontFamily: fonts.regular,
    },
});

export default ConversationItem;
