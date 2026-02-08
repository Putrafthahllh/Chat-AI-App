import React, { createContext, useState, useContext } from 'react';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
    const [notification, setNotification] = useState({
        visible: false,
        title: '',
        message: '',
        data: null, // For navigation or other actions
        onPress: null,
    });

    const showNotification = ({ title, message, data, onPress }) => {
        setNotification({
            visible: true,
            title,
            message,
            data,
            onPress,
        });

        // Auto hide after 5 seconds if not interactive
        setTimeout(() => {
            setNotification(prev => ({ ...prev, visible: false }));
        }, 5000);
    };

    const hideNotification = () => {
        setNotification(prev => ({ ...prev, visible: false }));
    };

    return (
        <NotificationContext.Provider value={{ notification, showNotification, hideNotification }}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotification = () => {
    const context = useContext(NotificationContext);
    // Provide fallback if used outside provider
    if (!context) {
        return {
            notification: { visible: false, title: '', message: '', data: null, onPress: null },
            showNotification: () => console.warn('NotificationProvider not found'),
            hideNotification: () => { },
        };
    }
    return context;
};
