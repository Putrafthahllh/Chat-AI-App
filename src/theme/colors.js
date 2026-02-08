// Theme Palettes - Deep Space (Dark) & Clean Crystal (Light)

const commonColors = {
  primaryStart: '#6366F1',     // Indigo
  primaryEnd: '#8B5CF6',       // Purple
  secondaryStart: '#06B6D4',   // Cyan
  secondaryEnd: '#3B82F6',     // Blue
  accent: '#8B5CF6',
  accentLight: '#A78BFA',
  online: '#10B981',
  offline: '#EF4444',
  // User bubble gradient colors
  userBubbleStart: '#6366F1',  // Indigo
  userBubbleEnd: '#8B5CF6',    // Purple
};

export const darkTheme = {
  ...commonColors,
  background: '#05050A',
  backgroundSecondary: '#0B0B12',
  cardBackground: '#12121A',
  textPrimary: '#FFFFFF',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  aiBubbleBg: '#2A2A35',       // Lighter for better visibility
  aiBubbleBorder: 'rgba(255, 255, 255, 0.15)', // Stronger border
  border: 'rgba(255, 255, 255, 0.08)',
  shadow: '#000000',
  navBackground: '#12121A',
};

export const lightTheme = {
  ...commonColors,
  background: '#F8FAFC',       // Slate 50
  backgroundSecondary: '#F1F5F9', // Slate 100
  cardBackground: '#FFFFFF',
  textPrimary: '#0F172A',      // Slate 900
  textSecondary: '#475569',    // Slate 600
  textMuted: '#94A3B8',        // Slate 400
  aiBubbleBg: '#F1F5F9',
  aiBubbleBorder: 'rgba(0, 0, 0, 0.05)',
  border: 'rgba(0, 0, 0, 0.05)',
  shadow: '#CBD5E1',
  navBackground: '#FFFFFF',
};

// Legacy support for static imports (defaults to dark)
const colors = darkTheme;
export default colors;
