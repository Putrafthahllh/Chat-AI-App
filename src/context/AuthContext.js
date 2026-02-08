/**
 * AuthContext - Supabase Authentication State Management
 * 
 * Provides:
 * - user: Current authenticated user
 * - session: Current session
 * - loading: Auth state loading
 * - signUp, signIn, signOut functions
 */

import React, { createContext, useState, useEffect, useContext } from 'react';
import supabase from '../lib/supabase';
import * as Linking from 'expo-linking'; // Added Linking import

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState(null);



    useEffect(() => {
        // Handle deep links (Magic Link)
        const handleDeepLink = async (event) => {
            const url = event.url;
            console.log('🔗 Deep link received:', url);

            // If using PKCE (default), Supabase sends a code
            // But sometimes it sends #access_token=... (Implicit)
            // supabase-js usually handles extracting code if we pass the URL?
            // Actually, we usually need to extract parameters manually or let auth-session handle it.
            // But simplest way for now:

            try {
                // Check for access_token or refresh_token in URL (Implicit flow)
                if (url.includes('access_token') || url.includes('refresh_token')) {
                    // This is older implicit flow, but some templates use it
                    /* 
                       Note: setSession might not take the URL string directly.
                       We often need to parse it. 
                       But for now, usually Supabase v2 uses PKCE and sends a 'code' param.
                    */
                }

                // For PKCE, we get a 'code'.
                // supabase.auth.exchangeCodeForSession(code)
                // Parsing logic:
                const params = Linking.parse(url);
                const code = params.queryParams?.code;

                if (code) {
                    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
                    if (error) throw error;
                    console.log('✅ Session exchanged from code');
                }
            } catch (error) {
                console.error('Deep link handling error:', error);
            }
        };

        // Listen
        const subscription = Linking.addEventListener('url', handleDeepLink);

        // Check initial URL
        Linking.getInitialURL().then((url) => {
            if (url) handleDeepLink({ url });
        });

        return () => {
            subscription.remove();
        };
    }, []);

    useEffect(() => {
        // Get initial session
        const initSession = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                console.log('📱 Initial session:', session ? 'Found' : 'None');

                setSession(session);
                setUser(session?.user ?? null);

                if (session?.user) {
                    await fetchProfile(session.user.id);
                }
            } catch (error) {
                console.error('❌ Session init error:', error);
            } finally {
                setLoading(false);
            }
        };

        initSession();

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                console.log('🔐 Auth event:', event, session?.user?.email);

                setSession(session);
                setUser(session?.user ?? null);

                if (event === 'SIGNED_IN' && session?.user) {
                    // Delay profile fetch slightly to allow trigger to create profile
                    setTimeout(async () => {
                        await fetchProfile(session.user.id);
                        setLoading(false);
                    }, 500);
                } else if (event === 'SIGNED_OUT') {
                    setProfile(null);
                    setLoading(false);
                } else {
                    setLoading(false);
                }
            }
        );

        return () => subscription.unsubscribe();
    }, []);

    const fetchProfile = async (userId) => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) {
                console.log('Profile not found yet (trigger may be slow):', error.message);
                setProfile(null);
            } else {
                setProfile(data);
            }
        } catch (error) {
            console.log('Profile fetch exception:', error.message);
            setProfile(null);
        }
    };

    const signUp = async (email, password, username) => {
        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        username: username || email.split('@')[0],
                    }
                }
            });

            if (error) throw error;

            // Note: User may need email confirmation
            // onAuthStateChange will handle the rest
            return { data, error: null };
        } catch (error) {
            return { data: null, error: error.message };
        }
    };

    const signIn = async (email, password) => {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) throw error;
            return { data, error: null };
        } catch (error) {
            return { data: null, error: error.message };
        }
    };

    const signOut = async () => {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            setUser(null);
            setSession(null);
            setProfile(null);
        } catch (error) {
            console.error('Sign out error:', error.message);
        }
    };

    const updateProfile = async (updates) => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .update(updates)
                .eq('id', user.id)
                .select()
                .single();

            if (error) throw error;
            setProfile(data);
            return { data, error: null };
        } catch (error) {
            return { data: null, error: error.message };
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            session,
            profile,
            loading,
            signUp,
            signIn,
            signOut,
            updateProfile,
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
