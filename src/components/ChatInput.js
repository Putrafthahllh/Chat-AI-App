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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';

const ChatInput = ({ onSend, onSendWithImage }) => {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { width } = useWindowDimensions();
    const isMobile = width < 480;

    const [message, setMessage] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);
    const [isListening, setIsListening] = useState(false);
    const inputRef = useRef(null);
    const pulseAnim = useRef(new Animated.Value(1)).current;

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
            if (selectedImage && onSendWithImage) {
                onSendWithImage(message.trim(), selectedImage);
            } else {
                onSend(message.trim());
            }
            setMessage('');
            setSelectedImage(null);
        }
    };

    const handleVoiceInput = () => {
        setIsListening(true);
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.2, duration: 500, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
            ])
        ).start();
        inputRef.current?.focus();
        setTimeout(() => {
            setIsListening(false);
            pulseAnim.stopAnimation();
            pulseAnim.setValue(1);
        }, 5000);
    };

    const canSend = message.trim() || selectedImage;

    const ActionButton = ({ name, onPress, isActive }) => (
        <TouchableOpacity
            style={[styles.actionBtn, {
                width: buttonSize,
                height: buttonSize,
                borderRadius: buttonSize / 2,
                borderColor: theme.border,
            }]}
            onPress={onPress}
        >
            {isActive ? (
                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                    <Ionicons name={name} size={iconSize} color={theme.accent} />
                </Animated.View>
            ) : (
                <Ionicons name={name} size={iconSize} color={theme.textMuted} />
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
                        placeholder={isListening ? "🎤 Listening..." : "Ask anything"}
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
                        <ActionButton name="bulb-outline" onPress={() => { }} />
                        <ActionButton name={isListening ? "mic" : "mic-outline"} onPress={handleVoiceInput} isActive={isListening} />
                        <ActionButton name="ellipsis-horizontal" onPress={() => { }} />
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
});

export default ChatInput;
