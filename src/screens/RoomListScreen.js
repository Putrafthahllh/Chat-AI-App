/**
 * RoomListScreen - Browse and Create Chat Rooms
 * 
 * Displays list of user's chat rooms with option to create new ones
 */

import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    TextInput,
    Modal,
    Alert,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { getUserRooms, createRoom, getPublicRooms, joinRoom, deleteRoom } from '../services/chatService';

const RoomListScreen = ({ navigation }) => {
    const { theme, isDarkMode } = useContext(ThemeContext);
    const { user } = useAuth();

    const [activeTab, setActiveTab] = useState('my_rooms'); // 'my_rooms' or 'public_rooms'
    const [rooms, setRooms] = useState([]);
    const [publicRooms, setPublicRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newRoomName, setNewRoomName] = useState('');
    const [creating, setCreating] = useState(false);
    const [joining, setJoining] = useState(false);

    const fetchRooms = useCallback(async () => {
        setLoading(true);
        // Fetch My Rooms
        const { data: myRoomsData, error: myRoomsError } = await getUserRooms();
        if (!myRoomsError) {
            setRooms(myRoomsData);
        }

        // Fetch Public Rooms
        const { data: publicRoomsData, error: publicRoomsError } = await getPublicRooms();
        if (!publicRoomsError) {
            setPublicRooms(publicRoomsData);
        }

        setLoading(false);
        setRefreshing(false);
    }, []);

    useEffect(() => {
        fetchRooms();
    }, [fetchRooms]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchRooms();
    };

    const handleJoinRoom = async (room) => {
        if (joining) return;

        console.log('🔗 Joining room:', room.name);
        setJoining(true);

        const { error } = await joinRoom(room.id);

        if (error) {
            Alert.alert('Error', 'Failed to join room: ' + error);
            setJoining(false);
            return;
        }

        console.log('✅ Joined room:', room.name);
        // Refresh lists and navigate
        await fetchRooms();
        setJoining(false);
        setActiveTab('my_rooms');
        navigation.navigate('RealtimeChat', {
            roomId: room.id,
            roomName: room.name
        });
    };

    const handleDeleteRoom = async (room) => {
        Alert.alert(
            'Delete Room',
            `Are you sure you want to delete "${room.name}"? This action cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        setLoading(true);
                        const { error } = await deleteRoom(room.id);
                        if (error) {
                            Alert.alert('Error', 'Failed to delete room: ' + error);
                        } else {
                            fetchRooms();
                        }
                        setLoading(false);
                    }
                }
            ]
        );
    };

    const handleCreateRoom = async () => {
        if (!newRoomName.trim()) {
            // Use window.alert for web, Alert for native
            if (typeof window !== 'undefined' && window.alert) {
                window.alert('Please enter a room name');
            } else {
                Alert.alert('Error', 'Please enter a room name');
            }
            return;
        }

        console.log('📝 Creating room:', newRoomName.trim());
        setCreating(true);
        const { data, error } = await createRoom(newRoomName.trim(), 'group');
        console.log('📝 Create result:', { data, error });
        setCreating(false);

        if (error) {
            console.error('❌ Create room error:', error);
            if (typeof window !== 'undefined' && window.alert) {
                window.alert('Error: ' + error);
            } else {
                Alert.alert('Error', error);
            }
        } else if (data) {
            console.log('✅ Room created:', data.id);
            setShowCreateModal(false);
            setNewRoomName('');
            fetchRooms();
            // Navigate to the new room
            navigation.navigate('RealtimeChat', {
                roomId: data.id,
                roomName: data.name
            });
        }
    };

    const renderRoom = ({ item }) => {
        const createdAt = new Date(item.created_at).toLocaleDateString();
        const isPublicTab = activeTab === 'public_rooms';

        return (
            <TouchableOpacity
                style={[styles.roomCard, { backgroundColor: theme.cardBackground }]}
                onPress={() => isPublicTab ? handleJoinRoom(item) : navigation.navigate('RealtimeChat', {
                    roomId: item.id,
                    roomName: item.name
                })}
                onLongPress={() => !isPublicTab && handleDeleteRoom(item)}
                delayLongPress={500}
            >
                <LinearGradient
                    colors={isPublicTab ? ['#8B5CF6', '#6366F1'] : [theme.primaryStart, theme.primaryEnd]}
                    style={styles.roomIcon}
                >
                    <Ionicons
                        name={isPublicTab ? 'enter-outline' : (item.type === 'group' ? 'people' : 'person')}
                        size={24}
                        color="#FFF"
                    />
                </LinearGradient>
                <View style={styles.roomInfo}>
                    <Text style={[styles.roomName, { color: theme.textPrimary }]}>
                        {item.name || 'Unnamed Room'}
                    </Text>
                    <Text style={[styles.roomMeta, { color: theme.textMuted }]}>
                        {isPublicTab ? 'Tap to Join' : (item.type === 'group' ? 'Group Chat' : 'Direct Message')} • {createdAt}
                    </Text>
                </View>
                <Ionicons
                    name={isPublicTab ? "add-circle-outline" : "chevron-forward"}
                    size={24}
                    color={isPublicTab ? theme.primaryStart : theme.textMuted}
                />
            </TouchableOpacity>
        );
    };

    const styles = createStyles(theme, isDarkMode);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                {navigation.canGoBack() && (
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.backButton}
                    >
                        <Ionicons name="arrow-back" size={24} color={theme.textPrimary} />
                    </TouchableOpacity>
                )}
                <Text style={[styles.headerTitle, !navigation.canGoBack() && { marginLeft: 0 }]}>Chat Rooms</Text>
                <TouchableOpacity
                    onPress={() => setShowCreateModal(true)}
                    style={styles.addButton}
                >
                    <Ionicons name="add-circle" size={28} color={theme.primaryStart} />
                </TouchableOpacity>
            </View>

            {/* Tabs */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'my_rooms' && styles.activeTab, { borderBottomColor: theme.primaryStart }]}
                    onPress={() => setActiveTab('my_rooms')}
                >
                    <Text style={[styles.tabText, activeTab === 'my_rooms' && { color: theme.primaryStart, fontWeight: '700' }, { color: theme.textSecondary }]}>My Rooms</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'public_rooms' && styles.activeTab, { borderBottomColor: theme.primaryStart }]}
                    onPress={() => setActiveTab('public_rooms')}
                >
                    <Text style={[styles.tabText, activeTab === 'public_rooms' && { color: theme.primaryStart, fontWeight: '700' }, { color: theme.textSecondary }]}>Public Rooms</Text>
                </TouchableOpacity>
            </View>

            {/* Room List */}
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.primaryStart} />
                </View>
            ) : (
                <FlatList
                    data={activeTab === 'my_rooms' ? rooms : publicRooms}
                    renderItem={renderRoom}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={handleRefresh}
                            tintColor={theme.primaryStart}
                        />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons
                                name={activeTab === 'my_rooms' ? "chatbubbles-outline" : "earth-outline"}
                                size={64}
                                color={theme.textMuted}
                            />
                            <Text style={styles.emptyText}>
                                {activeTab === 'my_rooms'
                                    ? "No chat rooms yet"
                                    : "No public rooms available"}
                            </Text>
                            <Text style={styles.emptySubtext}>
                                {activeTab === 'my_rooms'
                                    ? "Create your first room to start chatting!"
                                    : "Be the first to create a public group!"}
                            </Text>
                            {activeTab === 'my_rooms' && (
                                <TouchableOpacity
                                    style={styles.createButton}
                                    onPress={() => setShowCreateModal(true)}
                                >
                                    <LinearGradient
                                        colors={[theme.primaryStart, theme.primaryEnd]}
                                        style={styles.createGradient}
                                    >
                                        <Ionicons name="add" size={20} color="#FFF" />
                                        <Text style={styles.createButtonText}>Create Room</Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            )}
                        </View>
                    }
                />
            )}

            {/* Create Room Modal */}
            <Modal
                visible={showCreateModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowCreateModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: theme.cardBackground }]}>
                        <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                            Create New Room
                        </Text>
                        <TextInput
                            style={[styles.modalInput, {
                                backgroundColor: theme.background,
                                color: theme.textPrimary,
                                borderColor: theme.border,
                            }]}
                            placeholder="Room name"
                            placeholderTextColor={theme.textMuted}
                            value={newRoomName}
                            onChangeText={setNewRoomName}
                            autoFocus
                        />
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => {
                                    setShowCreateModal(false);
                                    setNewRoomName('');
                                }}
                            >
                                <Text style={{ color: theme.textSecondary }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.modalButton}
                                onPress={handleCreateRoom}
                                disabled={creating}
                            >
                                <LinearGradient
                                    colors={[theme.primaryStart, theme.primaryEnd]}
                                    style={styles.modalButtonGradient}
                                >
                                    {creating ? (
                                        <ActivityIndicator size="small" color="#FFF" />
                                    ) : (
                                        <Text style={styles.modalButtonText}>Create</Text>
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const createStyles = (theme, isDarkMode) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        flex: 1,
        fontSize: 20,
        fontWeight: '700',
        color: theme.textPrimary,
        marginLeft: 8,
    },
    addButton: {
        padding: 8,
    },
    // Tab styles
    tabContainer: {
        flexDirection: 'row',
        paddingHorizontal: 24,
        marginBottom: 16,
    },
    tab: {
        marginRight: 24,
        paddingBottom: 8,
        borderBottomWidth: 3,
        borderBottomColor: 'transparent',
    },
    activeTab: {
        // Border color set dynamically
    },
    tabText: {
        fontSize: 16,
        fontWeight: '600',
    },

    addButton: {
        padding: 8,
    },

    // Tab styles
    tabContainer: {
        flexDirection: 'row',
        paddingHorizontal: 24,
        marginBottom: 16,
    },
    tab: {
        marginRight: 24,
        paddingBottom: 8,
        borderBottomWidth: 3,
        borderBottomColor: 'transparent',
    },
    activeTab: {
        // Border color set dynamically
    },
    tabText: {
        fontSize: 16,
        fontWeight: '600',
    },

    // List styles
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
    },
    roomCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
    },
    roomIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    roomInfo: {
        flex: 1,
        marginLeft: 12,
    },
    roomName: {
        fontSize: 16,
        fontWeight: '600',
    },
    roomMeta: {
        fontSize: 12,
        marginTop: 2,
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
        color: theme.textSecondary,
        marginTop: 16,
    },
    emptySubtext: {
        fontSize: 14,
        color: theme.textMuted,
        marginTop: 4,
        textAlign: 'center',
    },
    createButton: {
        marginTop: 24,
        borderRadius: 12,
        overflow: 'hidden',
    },
    createGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 12,
        gap: 8,
    },
    createButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modalContent: {
        width: '100%',
        borderRadius: 20,
        padding: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 16,
    },
    modalInput: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        marginBottom: 20,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    modalButton: {
        flex: 1,
        borderRadius: 12,
        overflow: 'hidden',
    },
    cancelButton: {
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 12,
    },
    modalButtonGradient: {
        paddingVertical: 12,
        alignItems: 'center',
    },
    modalButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default RoomListScreen;
