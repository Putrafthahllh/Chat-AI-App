import React, { useEffect, useRef, useContext } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';

const TypingIndicator = () => {
    const { theme } = useContext(ThemeContext);
    const dot1 = useRef(new Animated.Value(0)).current;
    const dot2 = useRef(new Animated.Value(0)).current;
    const dot3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const animate = (dot, delay) => {
            return Animated.loop(
                Animated.sequence([
                    Animated.delay(delay),
                    Animated.timing(dot, {
                        toValue: 1,
                        duration: 400,
                        useNativeDriver: true,
                    }),
                    Animated.timing(dot, {
                        toValue: 0,
                        duration: 400,
                        useNativeDriver: true,
                    }),
                ])
            ).start();
        };

        const animation1 = animate(dot1, 0);
        const animation2 = animate(dot2, 200);
        const animation3 = animate(dot3, 400);

        return () => {
            // Animations are handled by start(), but cleaning up is good practice
        };
    }, []);

    const dotStyle = (dot) => ({
        transform: [
            {
                translateY: dot.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -6],
                }),
            },
        ],
        opacity: dot.interpolate({
            inputRange: [0, 1],
            outputRange: [0.4, 1],
        }),
        backgroundColor: theme.accent,
    });

    return (
        <View style={styles.container}>
            <View style={[styles.bubble, { backgroundColor: theme.aiBubbleBg, borderColor: theme.aiBubbleBorder }]}>
                <Animated.View style={[styles.dot, dotStyle(dot1)]} />
                <Animated.View style={[styles.dot, dotStyle(dot2)]} />
                <Animated.View style={[styles.dot, dotStyle(dot3)]} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 16,
        marginVertical: 8,
        flexDirection: 'row',
    },
    bubble: {
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderRadius: 20,
        borderBottomLeftRadius: 4,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginHorizontal: 2,
    },
});

export default TypingIndicator;
