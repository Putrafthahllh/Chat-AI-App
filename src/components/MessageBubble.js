import React, { useContext, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TouchableWithoutFeedback, Alert, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { ThemeContext } from '../context/ThemeContext';
import { fonts } from '../theme/styles';

const MessageContextMenu = ({ visible, onClose, theme, isDarkMode }) => {
    const menuItems = [
        { icon: 'git-branch-outline', label: 'Start new branch' },
        { icon: 'volume-high-outline', label: 'Read aloud' },
        { icon: 'flag-outline', label: 'Report message' },
    ];

    const handleMenuPress = (label) => {
        Alert.alert(label, `${label} feature coming soon!`);
        onClose();
    };

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.modalOverlay}>
                    <TouchableWithoutFeedback>
                        <View style={[styles.contextMenu, { backgroundColor: isDarkMode ? '#2A2A35' : '#FFF', borderColor: theme.border }]}>
                            {menuItems.map((item, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={[styles.contextMenuItem, { borderBottomColor: theme.border }]}
                                    activeOpacity={0.7}
                                    onPress={() => handleMenuPress(item.label)}
                                >
                                    <Ionicons name={item.icon} size={18} color={theme.textPrimary} style={styles.contextMenuIcon} />
                                    <Text style={[styles.contextMenuLabel, { color: theme.textPrimary }]}>{item.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

// Animated Like/Dislike Button Component
const AnimatedFeedbackButton = ({ iconName, color, onPress }) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const [isActive, setIsActive] = useState(false);

    const handlePress = () => {
        setIsActive(!isActive);
        Animated.sequence([
            Animated.spring(scaleAnim, {
                toValue: 1.4,
                useNativeDriver: true,
                friction: 3,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                useNativeDriver: true,
                friction: 3,
            }),
        ]).start();
        if (onPress) onPress();
    };

    return (
        <TouchableOpacity onPress={handlePress} style={styles.aiActionIcon}>
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <Ionicons
                    name={isActive ? iconName.replace('-outline', '') : iconName}
                    size={18}
                    color={isActive ? '#6366F1' : color}
                />
            </Animated.View>
        </TouchableOpacity>
    );
};

const MessageBubble = ({ message, isNew }) => {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const [copied, setCopied] = useState(false);
    const [menuVisible, setMenuVisible] = useState(false);
    const isUser = message.isUser;

    // Slide-in animation
    const slideAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(slideAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    const slideStyle = {
        opacity: fadeAnim,
        transform: [
            {
                translateY: slideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                }),
            },
        ],
    };

    const copyToClipboard = async () => {
        await Clipboard.setStringAsync(message.text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <Animated.View style={[styles.container, isUser ? styles.userContainer : styles.aiContainer, slideStyle]}>
            {isUser ? (
                <View style={styles.bubbleWrapper}>
                    <LinearGradient
                        colors={[theme.userBubbleStart, theme.userBubbleEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.userBubble}
                    >
                        <Text style={styles.userText}>{message.text}</Text>
                        <View style={styles.userFooter}>
                            <Text style={styles.userTime}>{message.time}</Text>
                            <TouchableOpacity onPress={copyToClipboard} style={styles.actionIcon}>
                                <Ionicons
                                    name={copied ? "checkmark-circle" : "copy-outline"}
                                    size={14}
                                    color="rgba(255,255,255,0.7)"
                                />
                            </TouchableOpacity>
                        </View>
                    </LinearGradient>
                </View>
            ) : (
                <View style={styles.aiBubbleWrapper}>
                    <MessageContextMenu
                        visible={menuVisible}
                        onClose={() => setMenuVisible(false)}
                        theme={theme}
                        isDarkMode={isDarkMode}
                    />
                    <View style={[styles.aiBubble, { backgroundColor: theme.aiBubbleBg, borderColor: theme.aiBubbleBorder }]}>
                        <Text style={[styles.aiText, { color: theme.textPrimary }]}>{message.text}</Text>

                        {/* Optional: Placeholder for the "White Box" feature if it was meant to be suggestions/actions */}
                        {message.actions && (
                            <View style={[styles.actionCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                                <Text style={[styles.actionCardText, { color: theme.textPrimary }]}>{message.actions.label}</Text>
                                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
                            </View>
                        )}

                        {/* AI Message Footer - Icons on left with animated feedback */}
                        <View style={styles.aiFooter}>
                            <TouchableOpacity onPress={copyToClipboard} style={styles.aiActionIcon}>
                                <Ionicons
                                    name={copied ? "checkmark-circle" : "copy-outline"}
                                    size={18}
                                    color={copied ? '#10B981' : theme.textMuted}
                                />
                            </TouchableOpacity>
                            <AnimatedFeedbackButton iconName="thumbs-up-outline" color={theme.textMuted} />
                            <AnimatedFeedbackButton iconName="thumbs-down-outline" color={theme.textMuted} />
                            <TouchableOpacity style={styles.aiActionIcon}>
                                <Ionicons name="refresh-outline" size={18} color={theme.textMuted} />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.aiActionIcon} onPress={() => setMenuVisible(true)}>
                                <Ionicons name="ellipsis-horizontal" size={18} color={theme.textMuted} />
                            </TouchableOpacity>
                        </View>

                    </View>
                </View>
            )}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 16,
        marginVertical: 6,
        flexDirection: 'row',
    },
    userContainer: {
        justifyContent: 'flex-end',
    },
    aiContainer: {
        justifyContent: 'flex-start',
    },
    bubbleWrapper: {
        maxWidth: '85%',
        shadowColor: '#6366F1',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    userBubble: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 22,
        borderBottomRightRadius: 4,
    },
    userText: {
        color: '#FFF',
        fontSize: 16,
        lineHeight: 22,
        fontFamily: fonts.regular,
    },
    userFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginTop: 4,
    },
    userTime: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 10,
        marginRight: 8,
    },
    actionIcon: {
        padding: 2,
    },
    aiBubbleWrapper: {
        maxWidth: '85%',
    },
    aiBubble: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 22,
        borderBottomLeftRadius: 4,
        borderWidth: 1,
    },
    aiText: {
        fontSize: 16,
        lineHeight: 22,
        fontFamily: fonts.regular,
    },
    aiFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        marginTop: 12,
        paddingTop: 0,
    },
    aiActionIcon: {
        marginRight: 16,
        padding: 4,
    },
    actionCard: {
        marginTop: 12,
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    actionCardText: {
        fontSize: 14,
        fontWeight: '500',
    },
    // Context Menu Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    contextMenu: {
        minWidth: 220,
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 10,
    },
    contextMenuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 0.5,
    },
    contextMenuIcon: {
        marginRight: 12,
    },
    contextMenuLabel: {
        fontSize: 15,
        fontFamily: fonts.medium,
    },
});

export default MessageBubble;
