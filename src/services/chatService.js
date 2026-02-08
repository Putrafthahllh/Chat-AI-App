/**
 * Chat Service - Supabase Realtime Chat Operations
 * 
 * Handles:
 * - Room creation and management
 * - Message sending and fetching
 * - Realtime subscriptions
 * - Typing indicators
 * - Presence (online status)
 */

import supabase from '../lib/supabase';

// ==================
// ROOM OPERATIONS
// ==================

/**
 * Create a new chat room
 */
export const createRoom = async (name, type = 'direct', memberIds = []) => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        // Create room
        const { data: room, error: roomError } = await supabase
            .from('rooms')
            .insert({
                name,
                type,
                created_by: user.id,
            })
            .select()
            .single();

        if (roomError) throw roomError;

        // Add creator as member
        const members = [user.id, ...memberIds];
        const memberInserts = members.map((userId, index) => ({
            room_id: room.id,
            user_id: userId,
            is_admin: index === 0, // Creator is admin
        }));

        const { error: memberError } = await supabase
            .from('room_members')
            .insert(memberInserts);

        if (memberError) throw memberError;

        return { data: room, error: null };
    } catch (error) {
        console.error('Create room error:', error);
        return { data: null, error: error.message };
    }
};

/**
 * Delete a room
 */
export const deleteRoom = async (roomId) => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        // Verify ownership (optional but recommended RLS should handle this too)
        // For now relying on RLS policies to ensure only creator can delete

        const { data, error } = await supabase
            .from('rooms')
            .delete()
            .eq('id', roomId)
            .select();

        if (error) throw error;

        // Check if a row was actually deleted
        if (!data || data.length === 0) {
            throw new Error('Could not delete room. You might not be the owner.');
        }

        return { data: true, error: null };
    } catch (error) {
        console.error('Delete room error:', error);
        return { data: null, error: error.message };
    }
};

/**
 * Get all rooms for current user
 */
export const getUserRooms = async () => {
    try {
        const { data, error } = await supabase
            .from('room_members')
            .select(`
                room_id,
                rooms (
                    id,
                    name,
                    type,
                    created_at
                )
            `)
            .order('joined_at', { ascending: false });

        if (error) throw error;

        // Extract rooms from response
        const rooms = data.map(item => item.rooms).filter(Boolean);
        return { data: rooms, error: null };
    } catch (error) {
        console.error('Get rooms error:', error);
        return { data: [], error: error.message };
    }
};

/**
 * Get all public rooms (groups) that user is NOT a member of
 */
export const getPublicRooms = async () => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        // Get IDs of rooms user is already in
        const { data: joinedRooms } = await supabase
            .from('room_members')
            .select('room_id')
            .eq('user_id', user.id);

        const joinedRoomIds = joinedRooms?.map(r => r.room_id) || [];

        // Fetch public groups not in joined list
        let query = supabase
            .from('rooms')
            .select('*')
            .eq('type', 'group')
            .order('created_at', { ascending: false });

        if (joinedRoomIds.length > 0) {
            query = query.not('id', 'in', `(${joinedRoomIds.join(',')})`);
        }

        const { data, error } = await query;

        if (error) throw error;
        return { data, error: null };
    } catch (error) {
        console.error('Get public rooms error:', error);
        return { data: [], error: error.message };
    }
};

/**
 * Join an existing room
 */
export const joinRoom = async (roomId) => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const { error } = await supabase
            .from('room_members')
            .insert({
                room_id: roomId,
                user_id: user.id,
                is_admin: false
            });

        if (error) {
            // Ignore unique constraint violation (already member)
            if (error.code === '23505') return { data: true, error: null };
            throw error;
        }

        return { data: true, error: null };
    } catch (error) {
        console.error('Join room error:', error);
        return { data: null, error: error.message };
    }
};

/**
 * Get room members with profiles
 */
export const getRoomMembers = async (roomId) => {
    try {
        const { data, error } = await supabase
            .from('room_members')
            .select(`
                user_id,
                is_admin,
                joined_at,
                profiles (
                    id,
                    username,
                    avatar_url,
                    status
                )
            `)
            .eq('room_id', roomId);

        if (error) throw error;
        return { data, error: null };
    } catch (error) {
        console.error('Get members error:', error);
        return { data: [], error: error.message };
    }
};


// ==================
// MESSAGE OPERATIONS
// ==================

/**
 * Send a message to a room
 */
export const sendMessage = async (roomId, content, type = 'text', metadata = {}) => {
    try {
        console.log('📤 Sending message to room:', roomId);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        console.log('📤 User:', user.id);
        const { data, error } = await supabase
            .from('messages')
            .insert({
                room_id: roomId,
                user_id: user.id,
                content,
                type,
                metadata,
            })
            .select('*')
            .single();

        if (error) {
            console.error('📤 Insert error:', error);
            throw error;
        }

        console.log('📤 Message sent:', data);
        return { data, error: null };
    } catch (error) {
        console.error('📤 Send message error:', error);
        return { data: null, error: error.message };
    }
};

/**
 * Get messages for a room
 */
export const getRoomMessages = async (roomId, limit = 50) => {
    try {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('room_id', roomId)
            .order('created_at', { ascending: true })
            .limit(limit);

        if (error) throw error;
        return { data, error: null };
    } catch (error) {
        console.error('Get messages error:', error);
        return { data: [], error: error.message };
    }
};


// ==================
// REALTIME SUBSCRIPTIONS
// ==================

/**
 * Subscribe to new messages in a room
 */
export const subscribeToMessages = (roomId, onMessage) => {
    console.log('🔔 Subscribing to messages for room:', roomId);

    const channel = supabase
        .channel(`room:${roomId}`)
        .on(
            'postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `room_id=eq.${roomId}`,
            },
            async (payload) => {
                console.log('🔔 New message received via realtime:', payload.new);

                // Try to fetch profile, but don't fail if it doesn't work
                let profile = null;
                try {
                    const { data } = await supabase
                        .from('profiles')
                        .select('username, avatar_url')
                        .eq('id', payload.new.user_id)
                        .single();
                    profile = data;
                } catch (e) {
                    console.log('Profile fetch failed, continuing without profile');
                }

                onMessage({
                    ...payload.new,
                    profiles: profile,
                });
            }
        )
        .subscribe((status) => {
            console.log('🔔 Subscription status:', status);
        });

    return channel;
};

/**
 * Subscribe to typing indicator
 */
export const subscribeToTyping = (roomId, onTyping) => {
    const channel = supabase.channel(`typing:${roomId}`);

    channel
        .on('broadcast', { event: 'typing' }, (payload) => {
            onTyping(payload.payload);
        })
        .subscribe();

    return channel;
};

/**
 * Send typing indicator
 */
export const sendTypingIndicator = async (channel, userId, username, isTyping) => {
    await channel.send({
        type: 'broadcast',
        event: 'typing',
        payload: { userId, username, isTyping },
    });
};

/**
 * Subscribe to presence (online status)
 */
export const subscribeToPresence = (roomId, userId, username, onPresenceChange) => {
    const channel = supabase.channel(`presence:${roomId}`);

    channel
        .on('presence', { event: 'sync' }, () => {
            const state = channel.presenceState();
            const onlineUsers = Object.values(state).flat();
            onPresenceChange(onlineUsers);
        })
        .on('presence', { event: 'join' }, ({ newPresences }) => {
            console.log('User joined:', newPresences);
        })
        .on('presence', { event: 'leave' }, ({ leftPresences }) => {
            console.log('User left:', leftPresences);
        })
        .subscribe(async (status) => {
            if (status === 'SUBSCRIBED') {
                await channel.track({
                    odor: userId,
                    username,
                    onlineAt: new Date().toISOString(),
                });
            }
        });

    return channel;
};

/**
 * Cleanup channel subscription - IMPORTANT!
 */
export const unsubscribeChannel = (channel) => {
    if (channel) {
        supabase.removeChannel(channel);
    }
};


// ==================
// HELPER FUNCTIONS
// ==================

/**
 * Get or create a direct chat room between two users
 */
export const getOrCreateDirectRoom = async (otherUserId) => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        // Check if direct room already exists between these users
        const { data: existingRooms } = await supabase
            .from('room_members')
            .select('room_id')
            .eq('user_id', user.id);

        if (existingRooms && existingRooms.length > 0) {
            const roomIds = existingRooms.map(r => r.room_id);

            const { data: sharedRoom } = await supabase
                .from('room_members')
                .select(`
                    room_id,
                    rooms!inner (
                        id,
                        name,
                        type
                    )
                `)
                .eq('user_id', otherUserId)
                .in('room_id', roomIds)
                .eq('rooms.type', 'direct')
                .limit(1)
                .single();

            if (sharedRoom) {
                return { data: sharedRoom.rooms, error: null };
            }
        }

        // Create new direct room
        const { data: otherProfile } = await supabase
            .from('profiles')
            .select('username')
            .eq('id', otherUserId)
            .single();

        return createRoom(
            otherProfile?.username || 'Direct Chat',
            'direct',
            [otherUserId]
        );
    } catch (error) {
        console.error('Get or create direct room error:', error);
        return { data: null, error: error.message };
    }
};
