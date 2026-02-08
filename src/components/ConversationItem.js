import React, { useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { fonts } from '../theme/styles';

const ConversationItem = ({ conversation, onPress, onLongPress }) => {
    const { theme } = useContext(ThemeContext);

    return (
        <TouchableOpacity
            style={styles.container}
            onPress={onPress}
            onLongPress={onLongPress}
            delayLongPress={500}
            activeOpacity={0.7}
        >
            <View style={styles.content}>
                <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
                    {conversation.title}
                </Text>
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
    content: {
        flex: 1,
        justifyContent: 'center',
    },
    title: {
        fontSize: 15,
        fontWeight: '400',
        fontFamily: fonts.regular,
    },
});

export default ConversationItem;
