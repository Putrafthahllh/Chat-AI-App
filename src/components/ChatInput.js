import React, { useState, useContext, useRef } from 'react';
import {
    View,
    TextInput,
    StyleSheet,
    TouchableOpacity,
    Platform,
    Animated,
    Image,
    useWindowDimensions,
    Modal,
    Text,
    ScrollView,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';

// Quick suggestions for Ellipsis menu (General Purpose)
const QUICK_SUGGESTIONS = [
    { id: 'explain', label: 'Explain this', icon: 'help-circle', prompt: 'Explain this in simple terms:\n' },
    { id: 'summarize', label: 'Summarize', icon: 'document-text', prompt: 'Summarize the following:\n' },
    { id: 'rewrite', label: 'Rewrite better', icon: 'create', prompt: 'Rewrite this to be clearer and more professional:\n' },
    { id: 'translate', label: 'Translate', icon: 'language', prompt: 'Translate the following to English:\n' },
    { id: 'brainstorm', label: 'Brainstorm ideas', icon: 'bulb', prompt: 'Give me creative ideas for:\n' },
    { id: 'pros_cons', label: 'Pros & Cons', icon: 'git-compare', prompt: 'List the pros and cons of:\n' },
    { id: 'steps', label: 'Step-by-step guide', icon: 'list', prompt: 'Give me a step-by-step guide on how to:\n' },
    { id: 'compare', label: 'Compare options', icon: 'swap-horizontal', prompt: 'Compare these options and recommend the best:\n' },
];

const ChatInput = ({ onSend, onSendWithImage }) => {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { width } = useWindowDimensions();
    const isMobile = width < 480;

    const [message, setMessage] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);
    const [isListening, setIsListening] = useState(false);
    const [isDeepThink, setIsDeepThink] = useState(false); // NEW: Deep Think mode
    const [showSuggestions, setShowSuggestions] = useState(false); // NEW: Suggestions modal
    const inputRef = useRef(null);
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const glowAnim = useRef(new Animated.Value(0)).current; // NEW: Glow animation for DeepThink

    // Responsive sizes
    const buttonSize = isMobile ? 30 : 34;
    const iconSize = isMobile ? 15 : 17;
    const sendBtnSize = isMobile ? 34 : 38;

    const pickImage = async (type) => {
        let result;
        const options = {
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.8,
            base64: true,
        };

        if (type === 'camera') {
            const permission = await ImagePicker.requestCameraPermissionsAsync();
            if (!permission.granted) return;
            result = await ImagePicker.launchCameraAsync(options);
        } else {
            result = await ImagePicker.launchImageLibraryAsync(options);
        }

        if (!result.canceled && result.assets?.[0]) {
            setSelectedImage(result.assets[0]);
        }
    };

    const handleSend = () => {
        if (message.trim() || selectedImage) {
            // Prepend Deep Think instruction if active
            let finalMessage = message.trim();
            if (isDeepThink && finalMessage) {
                finalMessage = `[DEEP THINK MODE: Analyze step-by-step, consider multiple angles, and provide a thorough, well-reasoned answer]\n\n${finalMessage}`;
            }

            if (selectedImage && onSendWithImage) {
                onSendWithImage(finalMessage, selectedImage);
            } else {
                onSend(finalMessage);
            }
            setMessage('');
            setSelectedImage(null);
            // Optionally reset Deep Think after send
            // setIsDeepThink(false);
        }
    };

    // Toggle Deep Think mode with animation
    const handleDeepThinkToggle = () => {
        setIsDeepThink(!isDeepThink);
        Animated.timing(glowAnim, {
            toValue: isDeepThink ? 0 : 1,
            duration: 300,
            useNativeDriver: false,
        }).start();
    };

    // Handle suggestion selection
    const handleSuggestionSelect = (suggestion) => {
        setMessage(suggestion.prompt);
        setShowSuggestions(false);
        inputRef.current?.focus();
    };

    // Handle Mic press - placeholder
    const handleVoiceInput = () => {
        Alert.alert(
            '🎤 Voice Input',
            'Voice recording feature is coming soon! For now, you can use your device\'s keyboard dictation.',
            [{ text: 'OK', onPress: () => inputRef.current?.focus() }]
        );
    };

    const canSend = message.trim() || selectedImage;

    // Deep Think glow color interpolation
    const glowColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [theme.border, theme.accent],
    });

    const ActionButton = ({ name, onPress, isActive, isGlow }) => (
        <TouchableOpacity
            style={[styles.actionBtn, {
                width: buttonSize,
                height: buttonSize,
                borderRadius: buttonSize / 2,
                borderColor: isGlow ? theme.accent : theme.border,
                backgroundColor: isGlow ? theme.accent + '20' : 'transparent',
            }]}
            onPress={onPress}
        >
            {isActive ? (
                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                    <Ionicons name={name} size={iconSize} color={theme.accent} />
                </Animated.View>
            ) : (
                <Ionicons name={name} size={iconSize} color={isGlow ? theme.accent : theme.textMuted} />
            )}
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, {
            backgroundColor: theme.background,
            borderTopColor: theme.border,
            paddingHorizontal: isMobile ? 12 : 16,
            paddingBottom: Platform.OS === 'ios' ? 20 : (isMobile ? 12 : 16),
        }]}>
            {/* Image Preview */}
            {selectedImage && (
                <View style={styles.imagePreviewRow}>
                    <Image source={{ uri: selectedImage.uri }} style={[styles.imagePreview, {
                        width: isMobile ? 50 : 60,
                        height: isMobile ? 50 : 60,
                    }]} />
                    <TouchableOpacity onPress={() => setSelectedImage(null)} style={styles.removeBtn}>
                        <Ionicons name="close-circle" size={20} color="#FF3B30" />
                    </TouchableOpacity>
                </View>
            )}

            {/* Deep Think Mode Indicator */}
            {isDeepThink && (
                <View style={[styles.deepThinkBadge, { backgroundColor: theme.accent + '20' }]}>
                    <Ionicons name="bulb" size={14} color={theme.accent} />
                    <Text style={[styles.deepThinkText, { color: theme.accent }]}>Deep Think Mode Active</Text>
                </View>
            )}

            {/* Input Box with Send Button Inside */}
            <View style={[styles.inputBox, {
                backgroundColor: isDarkMode ? '#2C2C2E' : '#F2F2F7',
            }]}>
                {/* Top Row: Text Input */}
                <View style={styles.topRow}>
                    <TextInput
                        ref={inputRef}
                        style={[styles.input, {
                            color: theme.textPrimary,
                            fontSize: isMobile ? 15 : 16,
                        }]}
                        placeholder={isDeepThink ? "🧠 Ask for deep analysis..." : "Ask anything"}
                        placeholderTextColor={theme.textMuted}
                        value={message}
                        onChangeText={setMessage}
                        multiline
                    />
                </View>

                {/* Bottom Row: Quick Actions + Send Button */}
                <View style={styles.bottomRow}>
                    <View style={[styles.actionsRow, { gap: isMobile ? 6 : 10 }]}>
                        <ActionButton name="attach-outline" onPress={() => pickImage('image')} />
                        <ActionButton name="camera-outline" onPress={() => pickImage('camera')} />
                        <ActionButton
                            name={isDeepThink ? "bulb" : "bulb-outline"}
                            onPress={handleDeepThinkToggle}
                            isGlow={isDeepThink}
                        />
                        <ActionButton name="mic-outline" onPress={handleVoiceInput} />
                        <ActionButton name="ellipsis-horizontal" onPress={() => setShowSuggestions(true)} />
                    </View>

                    {/* Send Button Inside */}
                    <TouchableOpacity
                        style={[styles.sendBtn, {
                            width: sendBtnSize,
                            height: sendBtnSize,
                            borderRadius: sendBtnSize / 2,
                            backgroundColor: canSend ? theme.accent : (isDarkMode ? '#3A3A3C' : '#E5E5EA'),
                        }]}
                        onPress={handleSend}
                        disabled={!canSend}
                    >
                        <Ionicons name="arrow-up" size={isMobile ? 18 : 20} color={canSend ? "#FFF" : theme.textMuted} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Suggestions Modal */}
            <Modal
                visible={showSuggestions}
                transparent
                animationType="fade"
                onRequestClose={() => setShowSuggestions(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowSuggestions(false)}
                >
                    <View style={[styles.suggestionsCard, { backgroundColor: isDarkMode ? '#1C1C1E' : '#FFFFFF' }]}>
                        <Text style={[styles.suggestionsTitle, { color: theme.textPrimary }]}>Quick Prompts</Text>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {QUICK_SUGGESTIONS.map((suggestion) => (
                                <TouchableOpacity
                                    key={suggestion.id}
                                    style={[styles.suggestionItem, { borderBottomColor: theme.border }]}
                                    onPress={() => handleSuggestionSelect(suggestion)}
                                >
                                    <View style={[styles.suggestionIcon, { backgroundColor: theme.accent + '20' }]}>
                                        <Ionicons name={suggestion.icon} size={18} color={theme.accent} />
                                    </View>
                                    <Text style={[styles.suggestionLabel, { color: theme.textPrimary }]}>
                                        {suggestion.label}
                                    </Text>
                                    <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingTop: 12,
        borderTopWidth: 1,
    },
    imagePreviewRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    imagePreview: {
        borderRadius: 8,
    },
    removeBtn: {
        marginLeft: -10,
        marginTop: -40,
    },
    deepThinkBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        marginBottom: 8,
        gap: 6,
    },
    deepThinkText: {
        fontSize: 12,
        fontWeight: '600',
    },
    inputBox: {
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 12,
    },
    topRow: {
        marginBottom: 10,
    },
    input: {
        minHeight: 24,
        maxHeight: 100,
    },
    bottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    actionsRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    actionBtn: {
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendBtn: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    suggestionsCard: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        maxHeight: '50%',
    },
    suggestionsTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 16,
        textAlign: 'center',
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        gap: 12,
    },
    suggestionIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    suggestionLabel: {
        flex: 1,
        fontSize: 15,
        fontWeight: '500',
    },
});

export default ChatInput;

