/**
 * LoginScreen - Email/Password Authentication
 */

import React, { useState, useContext } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Alert,
    useWindowDimensions,
    ScrollView, // Added import
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import supabase from '../lib/supabase';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';

const LoginScreen = ({ navigation }) => {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { signIn, loading } = useAuth();
    const { height } = useWindowDimensions();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');

    // Logo size calculation
    const logoSize = Math.min(height * 0.15, 120);

    const handleGoogleLogin = async () => {
        try {
            setError('');
            const redirectUrl = Linking.createURL('/auth/callback');

            const { data, error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: redirectUrl,
                    skipBrowserRedirect: true,
                }
            });

            if (error) throw error;

            if (data?.url) {
                await WebBrowser.openBrowserAsync(data.url);
            }
        } catch (error) {
            console.error('Google login error:', error);
            setError(error.message);
        }
    };

    const handleLogin = async () => {
        if (!email || !password) {
            setError('Please fill in all fields');
            return;
        }

        setError('');
        const { error: authError } = await signIn(email, password);

        if (authError) {
            setError(authError);
        }
    };

    const handleMagicLink = async () => {
        if (!email) {
            setError('Please enter your email for Magic Link');
            return;
        }

        try {
            setError('');
            Alert.alert('Sending Magic Link', 'Please wait...');
            const { error } = await supabase.auth.signInWithOtp({
                email: email,
                options: {
                    shouldCreateUser: true,
                }
            });

            if (error) throw error;

            Alert.alert('Check your email', 'We sent you a magic link to sign in!');
        } catch (error) {
            console.error('Magic link error:', error);
            setError(error.message);
        }
    };

    const styles = createStyles(theme, isDarkMode);

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Header */}
                    <View style={[styles.header, { marginTop: height * 0.05 }]}>
                        <LinearGradient
                            colors={[theme.primaryStart, theme.primaryEnd]}
                            style={[styles.iconContainer, { width: logoSize, height: logoSize, borderRadius: logoSize / 2 }]}
                        >
                            <Ionicons name="sparkles" size={logoSize * 0.5} color="#FFF" />
                        </LinearGradient>
                        <Text style={styles.title}>Welcome to Thinkra AI</Text>
                        <Text style={styles.subtitle}>Your personal AI workspace is waiting</Text>
                    </View>

                    {/* Form */}
                    <View style={styles.form}>
                        {error ? (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle" size={20} color="#ef4444" />
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        ) : null}

                        <View style={styles.inputContainer}>
                            <Ionicons name="mail-outline" size={20} color={theme.textMuted} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Email"
                                placeholderTextColor={theme.textMuted}
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>

                        <View style={styles.inputContainer}>
                            <Ionicons name="lock-closed-outline" size={20} color={theme.textMuted} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                placeholder="Password"
                                placeholderTextColor={theme.textMuted}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                            />
                            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                <Ionicons
                                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                                    size={20}
                                    color={theme.textMuted}
                                />
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            style={styles.loginButton}
                            onPress={handleLogin}
                            disabled={loading}
                        >
                            <LinearGradient
                                colors={[theme.primaryStart, theme.primaryEnd]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.loginGradient}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#FFF" />
                                ) : (
                                    <>
                                        <Text style={styles.loginButtonText}>Sign In</Text>
                                        <Ionicons name="arrow-forward" size={20} color="#FFF" />
                                    </>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* Magic Link / Divider */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 10 }}>
                            <View style={{ flex: 1, height: 1, backgroundColor: theme.border }} />
                            <Text style={{ marginHorizontal: 10, color: theme.textSecondary }}>OR</Text>
                            <View style={{ flex: 1, height: 1, backgroundColor: theme.border }} />
                        </View>

                        <TouchableOpacity
                            style={[styles.loginButton, { marginTop: 0, backgroundColor: theme.cardBackground, borderWidth: 1, borderColor: theme.primaryStart }]}
                            onPress={handleMagicLink}
                            disabled={loading}
                        >
                            <View style={styles.loginGradient}>
                                <Ionicons name="flash-outline" size={20} color={theme.primaryStart} />
                                <Text style={[styles.loginButtonText, { color: theme.primaryStart }]}>Send Magic Link</Text>
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.loginButton, { marginTop: 12, backgroundColor: '#DB4437', borderWidth: 0 }]}
                            onPress={handleGoogleLogin}
                            disabled={loading}
                        >
                            <View style={styles.loginGradient}>
                                <Ionicons name="logo-google" size={20} color="white" />
                                <Text style={styles.loginButtonText}>Sign in with Google</Text>
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Don't have an account?</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                            <Text style={styles.footerLink}>Sign Up</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const createStyles = (theme, isDarkMode) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    keyboardView: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 24,
        paddingBottom: 40, // Add padding at bottom
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    iconContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: '700',
        color: theme.textPrimary,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: theme.textSecondary,
    },
    form: {
        gap: 16,
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fef2f2',
        padding: 12,
        borderRadius: 12,
        gap: 8,
    },
    errorText: {
        color: '#ef4444',
        fontSize: 14,
        flex: 1,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.cardBackground,
        borderRadius: 16,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: theme.border,
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        paddingVertical: 16,
        fontSize: 16,
        color: theme.textPrimary,
    },
    loginButton: {
        marginTop: 8,
        borderRadius: 16,
        overflow: 'hidden',
    },
    loginGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        gap: 8,
    },
    loginButtonText: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '600',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 32,
        gap: 4,
    },
    footerText: {
        color: theme.textSecondary,
        fontSize: 14,
    },
    footerLink: {
        color: theme.primaryStart,
        fontSize: 14,
        fontWeight: '600',
    },
});

export default LoginScreen;
