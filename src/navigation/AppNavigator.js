import React, { useContext } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import ConversationListScreen from '../screens/ConversationListScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { ThemeContext } from '../context/ThemeContext';

const Tab = createBottomTabNavigator();

const TabIcon = ({ focused, iconName, theme }) => {
    if (focused) {
        return (
            <View style={[styles.activeIconContainer, { shadowColor: theme.primaryStart }]}>
                {/* Glow behind icon */}
                <LinearGradient
                    colors={[theme.primaryStart, theme.primaryEnd]}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                />
                <Ionicons name={iconName} size={24} color="#FFF" />
            </View>
        );
    }
    return <Ionicons name={iconName} size={24} color={theme.textMuted} style={{ opacity: 0.8 }} />;
};

const AppNavigator = () => {
    const { theme } = useContext(ThemeContext);

    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarStyle: [styles.tabBar, { borderTopColor: theme.border }],
                tabBarBackground: () => (
                    <LinearGradient
                        colors={[theme.cardBackground, theme.background]}
                        style={StyleSheet.absoluteFill}
                        start={{ x: 0, y: 1 }}
                        end={{ x: 0, y: 0 }}
                    />
                ),
            }}
        >
            <Tab.Screen
                name="Home"
                component={ConversationListScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} iconName={focused ? 'chatbubbles' : 'chatbubbles-outline'} theme={theme} />
                    ),
                }}
            />
            <Tab.Screen
                name="Profile"
                component={ProfileScreen}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} iconName={focused ? 'person' : 'person-outline'} theme={theme} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

const styles = StyleSheet.create({
    tabBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: Platform.OS === 'ios' ? 85 : 70,
        backgroundColor: 'transparent',
        borderTopWidth: 0,
        elevation: 0,
        paddingTop: 10,
    },
    activeIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 5,
        overflow: 'hidden',
    },
});

export default AppNavigator;
