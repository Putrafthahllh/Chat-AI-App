export const messages = {
    '1': [
        {
            id: '1',
            text: 'Hello! I need help with my app design.',
            isUser: true,
            time: '10:30 AM',
        },
        {
            id: '2',
            text: 'Hi! I\'d be happy to help you with your app design. What kind of app are you working on? Tell me about your vision and target audience.',
            isUser: false,
            time: '10:31 AM',
        },
        {
            id: '3',
            text: 'I\'m building a chat application with a modern dark theme.',
            isUser: true,
            time: '10:32 AM',
        },
        {
            id: '4',
            text: 'Great choice! Dark themes are very popular and easier on the eyes. Here are some UI design tips for your project:\n\n1. Use soft gradients (purple/blue tones work great)\n2. Round corners (16-24px) for a modern feel\n3. Add subtle shadows for depth\n4. Keep spacing consistent (12-16px)',
            isUser: false,
            time: '10:33 AM',
        },
    ],
    '2': [
        {
            id: '1',
            text: 'Can you help me optimize this React Native code?',
            isUser: true,
            time: '09:15 AM',
        },
        {
            id: '2',
            text: 'Of course! Please share the code snippet you\'d like me to review, and I\'ll provide optimization suggestions.',
            isUser: false,
            time: '09:16 AM',
        },
        {
            id: '3',
            text: 'I have a FlatList that renders 1000 items and it\'s slow.',
            isUser: true,
            time: '09:17 AM',
        },
        {
            id: '4',
            text: 'The function can be optimized by using:\n\n1. `getItemLayout` for fixed-height items\n2. `maxToRenderPerBatch` to limit items\n3. `windowSize` to control render window\n4. `React.memo` for list items\n5. `keyExtractor` properly defined',
            isUser: false,
            time: '09:18 AM',
        },
    ],
    '3': [
        {
            id: '1',
            text: 'I need help improving my essay.',
            isUser: true,
            time: '08:00 AM',
        },
        {
            id: '2',
            text: 'I\'d love to help! Please share your essay and let me know what aspects you\'d like to improve - structure, grammar, flow, or overall argumentation.',
            isUser: false,
            time: '08:01 AM',
        },
    ],
    '4': [
        {
            id: '1',
            text: 'How do I solve 2x + 5 = 15?',
            isUser: true,
            time: '07:00 AM',
        },
        {
            id: '2',
            text: 'To solve this equation, first isolate x:\n\n1. Subtract 5 from both sides: 2x = 10\n2. Divide both sides by 2: x = 5\n\nSo x = 5! You can verify by plugging it back: 2(5) + 5 = 15 ✓',
            isUser: false,
            time: '07:01 AM',
        },
    ],
    '5': [
        {
            id: '1',
            text: 'I\'m planning a trip to Bali.',
            isUser: true,
            time: 'Yesterday',
        },
        {
            id: '2',
            text: 'For your trip to Bali, I recommend visiting:\n\n🏖️ Beaches: Kuta, Seminyak, Nusa Dua\n🌋 Nature: Ubud Rice Terraces, Mount Batur\n🛕 Temples: Tanah Lot, Uluwatu\n🍽️ Food: Warung local restaurants\n\nWhen are you planning to go?',
            isUser: false,
            time: 'Yesterday',
        },
    ],
    '6': [
        {
            id: '1',
            text: 'I want to start working out.',
            isUser: true,
            time: '2 days ago',
        },
        {
            id: '2',
            text: 'Here is your personalized workout plan:\n\n💪 Day 1: Upper body\n🦵 Day 2: Lower body\n🏃 Day 3: Cardio\n😴 Day 4: Rest\n🔄 Repeat!\n\nStart with 3 sets of 10-12 reps. Would you like specific exercises?',
            isUser: false,
            time: '2 days ago',
        },
    ],
};

export const aiResponses = [
    "I understand! Let me help you with that. Here are some suggestions...",
    "Great question! Based on my analysis, I would recommend...",
    "That's an interesting point. Let me think about it... I believe the best approach would be...",
    "I'd be happy to assist! Here's what you can do...",
    "Thanks for sharing! Here are my thoughts on this matter...",
    "Let me break this down for you step by step...",
    "Excellent choice! Here's some additional information that might help...",
];

export default messages;
