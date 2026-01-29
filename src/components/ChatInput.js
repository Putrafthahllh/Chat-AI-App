import React, { useState, useContext, useRef } from 'react';
import {
    View,
    TextInput,
    StyleSheet,
    TouchableOpacity,
    Platform,
    Text,
    Modal,
    TouchableWithoutFeedback,
    Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { fonts } from '../theme/styles';

const AttachmentMenu = ({ visible, onClose, theme, isDarkMode }) => {
    const menuItems = [
        { icon: 'attach', label: 'Smart Upload' },
        { icon: 'color-palette-outline', label: 'AI Image Studio' },
        { icon: 'bulb-outline', label: 'Think Mode' },
        { icon: 'search-outline', label: 'Deep Research' },
        { icon: 'ellipsis-horizontal', label: 'More Tools', hasArrow: true },
    ];

    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.modalOverlay}>
                    <View style={[styles.menuContainer, { backgroundColor: isDarkMode ? '#2A2A35' : '#FFF', borderColor: theme.border }]}>
                        {menuItems.map((item, index) => (
                            <TouchableOpacity key={index} style={[styles.menuItem, { borderBottomColor: theme.border }]} activeOpacity={0.7}>
                                <View style={styles.menuItemLeft}>
                                    <Ionicons name={item.icon} size={20} color={theme.textPrimary} style={styles.menuIcon} />
                                    <Text style={[styles.menuLabel, { color: theme.textPrimary }]}>{item.label}</Text>
                                </View>
                                {item.hasArrow && <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />}
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

const ChatInput = ({ onSend }) => {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const [message, setMessage] = useState('');
    const [inputHeight, setInputHeight] = useState(50);
    const [menuVisible, setMenuVisible] = useState(false);

    // Animation values
    const sendScale = useRef(new Animated.Value(1)).current;
    const sendRotation = useRef(new Animated.Value(0)).current;

    const animateSend = () => {
        // Scale down and rotate, then back
        Animated.sequence([
            Animated.parallel([
                Animated.spring(sendScale, {
                    toValue: 0.7,
                    useNativeDriver: true,
                    friction: 3,
                }),
                Animated.timing(sendRotation, {
                    toValue: 1,
                    duration: 150,
                    useNativeDriver: true,
                }),
            ]),
            Animated.parallel([
                Animated.spring(sendScale, {
                    toValue: 1,
                    useNativeDriver: true,
                    friction: 3,
                }),
                Animated.timing(sendRotation, {
                    toValue: 0,
                    duration: 150,
                    useNativeDriver: true,
                }),
            ]),
        ]).start();
    };

    const handleSend = () => {
        if (message.trim()) {
            animateSend();
            onSend(message.trim());
            setMessage('');
            setInputHeight(50);
        }
    };

    const rotateInterpolate = sendRotation.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '45deg'],
    });

    return (
        <View style={[styles.wrapper, { backgroundColor: theme.background }]}>
            <AttachmentMenu visible={menuVisible} onClose={() => setMenuVisible(false)} theme={theme} isDarkMode={isDarkMode} />

            <View style={[styles.container, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}>
                {/* Plus Button */}
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => setMenuVisible(true)}
                    activeOpacity={0.7}
                >
                    <Ionicons name="add" size={24} color={theme.textMuted} />
                </TouchableOpacity>

                {/* TextInput Area */}
                <View style={styles.inputWrapper}>
                    <TextInput
                        style={[styles.input, { height: Math.max(50, inputHeight), color: theme.textPrimary }]}
                        placeholder="You can ask anything"
                        placeholderTextColor={theme.textMuted}
                        value={message}
                        onChangeText={setMessage}
                        multiline
                        onContentSizeChange={(e) =>
                            setInputHeight(Math.min(120, e.nativeEvent.contentSize.height))
                        }
                    />
                </View>

                {/* Right Actions */}
                <View style={styles.rightActions}>
                    <TouchableOpacity style={styles.actionIconButton}>
                        <Ionicons name="mic-outline" size={24} color={theme.textMuted} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={handleSend}
                        disabled={!message.trim()}
                        activeOpacity={0.8}
                    >
                        <Animated.View
                            style={[
                                styles.voiceButton,
                                {
                                    backgroundColor: isDarkMode ? '#FFF' : theme.textPrimary,
                                    transform: [
                                        { scale: sendScale },
                                        { rotate: rotateInterpolate }
                                    ]
                                }
                            ]}
                        >
                            <Ionicons
                                name={message.trim() ? "paper-plane" : "stats-chart-outline"}
                                size={20}
                                color={isDarkMode ? "#000" : "#FFF"}
                            />
                        </Animated.View>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    },
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 30,
        paddingHorizontal: 8,
        paddingVertical: 6,
        borderWidth: 1,
    },
    addButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    inputWrapper: {
        flex: 1,
        marginHorizontal: 4,
    },
    input: {
        fontSize: 16,
        fontFamily: fonts.regular,
        paddingTop: Platform.OS === 'ios' ? 12 : 10,
        paddingBottom: Platform.OS === 'ios' ? 12 : 10,
    },
    rightActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    actionIconButton: {
        padding: 8,
        marginRight: 4,
    },
    voiceButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
        paddingBottom: 100,
        paddingHorizontal: 20,
    },
    menuContainer: {
        borderRadius: 20,
        padding: 8,
        width: 260,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 20,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
    },
    menuItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    menuIcon: {
        marginRight: 12,
    },
    menuLabel: {
        fontSize: 15,
        fontWeight: '500',
        fontFamily: fonts.medium,
    },
});

export default ChatInput;
