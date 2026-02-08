// Shared constants for Digest screens

export const TOPIC_COLORS = {
    technology: ['#667eea', '#764ba2'],
    business: ['#f093fb', '#f5576c'],
    sports: ['#4facfe', '#00f2fe'],
    entertainment: ['#fa709a', '#fee140'],
    science: ['#a8edea', '#fed6e3'],
    politics: ['#d299c2', '#fef9d7'],
    health: ['#89f7fe', '#66a6ff'],
    finance: ['#fdcbf1', '#e6dee9'],
    education: ['#ffecd2', '#fcb69f'],
    environment: ['#a1c4fd', '#c2e9fb'],
    ai: ['#f093fb', '#f5576c'],
    crypto: ['#30cfd0', '#330867'],
    automotive: ['#fee140', '#fa709a'],
    space: ['#4facfe', '#00f2fe'],
    gaming: ['#667eea', '#764ba2'],
    food: ['#fa709a', '#fee140'],
    travel: ['#89f7fe', '#66a6ff'],
    fashion: ['#ffecd2', '#fcb69f'],
};

export const TOPIC_ICONS = {
    technology: 'hardware-chip',
    business: 'briefcase',
    sports: 'football',
    entertainment: 'film',
    science: 'flask',
    politics: 'podium',
    health: 'medical',
    finance: 'cash',
    education: 'school',
    environment: 'leaf',
    ai: 'bulb',
    crypto: 'logo-bitcoin',
    automotive: 'car',
    space: 'planet',
    gaming: 'game-controller',
    food: 'restaurant',
    travel: 'airplane',
    fashion: 'shirt',
};

// Get topic gradient colors with fallback
export const getTopicColors = (topic) => {
    return TOPIC_COLORS[topic?.toLowerCase()] || ['#667eea', '#764ba2'];
};

// Get topic icon with fallback
export const getTopicIcon = (topic) => {
    return TOPIC_ICONS[topic?.toLowerCase()] || 'newspaper';
};
