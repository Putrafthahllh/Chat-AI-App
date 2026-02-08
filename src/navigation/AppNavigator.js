import React, { useContext } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import ConversationListScreen from '../screens/ConversationListScreen';
import RoomListScreen from '../screens/RoomListScreen';
import DigestSettingsScreen from '../screens/DigestSettingsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { ThemeContext } from '../context/ThemeContext';
import { NotificationProvider } from '../context/NotificationContext';
import GlobalNotification from '../components/GlobalNotification';

const Tab = createBottomTabNavigator();

const AnimatedIcon = ({ focused, name, color, size }) => {
    const scaleValue = React.useRef(new Animated.Value(focused ? 1.2 : 1)).current;

    React.useEffect(() => {
        Animated.spring(scaleValue, {
            toValue: focused ? 1.2 : 1,
            friction: 4,
            tension: 100, // Softer spring for subtle bounce
            useNativeDriver: true,
        }).start();
    }, [focused]);

    return (
        <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
            <Ionicons name={name} size={size} color={color} />
        </Animated.View>
    );
};

const AppNavigator = () => {
    const { theme } = useContext(ThemeContext);

    return (
        <NotificationProvider>
            <View style={{ flex: 1 }}>
                <Tab.Navigator
                    screenOptions={({ route }) => ({
                        headerShown: false,
                        tabBarShowLabel: false,
                        tabBarActiveTintColor: '#e012cfff', // Custom purple
                        tabBarInactiveTintColor: '#888',
                        tabBarStyle: styles.tabBar,
                        tabBarIcon: ({ focused, color, size }) => {
                            let iconName;

                            if (route.name === 'Home') {
                                iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
                            } else if (route.name === 'Rooms') {
                                iconName = focused ? 'people' : 'people-outline';
                            } else if (route.name === 'Digest') {
                                iconName = focused ? 'file-tray-full' : 'file-tray-full-outline';
                            } else if (route.name === 'Profile') {
                                iconName = focused ? 'person' : 'person-outline';
                            }

                            return <AnimatedIcon focused={focused} name={iconName} color={color} size={28} />;
                        },
                    })}
                >
                    <Tab.Screen name="Home" component={ConversationListScreen} />
                    <Tab.Screen name="Rooms" component={RoomListScreen} />
                    <Tab.Screen name="Digest" component={DigestSettingsScreen} />
                    <Tab.Screen name="Profile" component={ProfileScreen} />
                </Tab.Navigator>
                <GlobalNotification />
            </View>
        </NotificationProvider>
    );
};

const styles = StyleSheet.create({
    tabBar: {
        backgroundColor: '#151515',
        borderTopWidth: 0,
        elevation: 0,
        height: 65,
        paddingTop: 10,
        paddingBottom: 10,
    },
});

export default AppNavigator;
