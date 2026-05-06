export const COLORS = {
  // Backgrounds
  background: '#0F172A',
  surface: '#1E293B',
  surface2: '#334155',
  surface3: '#475569',

  // Primary (green)
  primary: '#22C55E',
  primaryDark: '#16A34A',
  primaryLight: '#BBF7D0',
  primaryBg: 'rgba(34, 197, 94, 0.12)',

  // Danger (red)
  danger: '#EF4444',
  dangerDark: '#DC2626',
  dangerLight: '#FCA5A5',
  dangerBg: 'rgba(239, 68, 68, 0.12)',

  // Warning (amber)
  warning: '#F59E0B',
  warningDark: '#D97706',
  warningLight: '#FCD34D',
  warningBg: 'rgba(245, 158, 11, 0.12)',

  // Info (blue)
  info: '#3B82F6',
  infoDark: '#2563EB',
  infoLight: '#93C5FD',
  infoBg: 'rgba(59, 130, 246, 0.12)',

  // Text
  text: '#F1F5F9',
  textMuted: '#94A3B8',
  textDim: '#64748B',

  // UI
  border: '#334155',
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
} as const;

export const ACTIVITY_COLORS = {
  standing: '#3B82F6',    // blue
  lyingDown: '#22C55E',   // green
  feeding: '#F59E0B',     // amber
  drinking: '#8B5CF6',    // purple
  rumination: '#EF4444',  // red
} as const;
