export const Colors = {
  // Backgrounds
  bg: '#0B0F1A',
  bgCard: 'rgba(255,255,255,0.05)',
  bgCardStrong: 'rgba(255,255,255,0.08)',
  bgInput: 'rgba(255,255,255,0.06)',

  // Brand
  purple: '#7C3AED',
  purpleLight: '#A855F7',
  blue: '#2563EB',
  blueLight: '#60A5FA',
  cyan: '#06B6D4',
  cyanLight: '#67E8F9',

  // Gradients (as arrays for LinearGradient)
  gradientPrimary: ['#7C3AED', '#2563EB'] as const,
  gradientCyan: ['#06B6D4', '#7C3AED'] as const,
  gradientCard: ['rgba(124,58,237,0.15)', 'rgba(37,99,235,0.08)'] as const,
  gradientHero: ['rgba(124,58,237,0.3)', 'rgba(6,182,212,0.15)'] as const,
  gradientBg: ['#0B0F1A', '#0F1628'] as const,

  // Text
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#475569',
  textAccent: '#A855F7',

  // Status
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  pending: '#F59E0B',
  processing: '#60A5FA',
  completed: '#10B981',
  failed: '#EF4444',

  // Borders
  border: 'rgba(255,255,255,0.08)',
  borderAccent: 'rgba(124,58,237,0.4)',

  // Glow
  glowPurple: 'rgba(124,58,237,0.35)',
  glowCyan: 'rgba(6,182,212,0.35)',
  glowBlue: 'rgba(37,99,235,0.35)',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 999,
};

export const Typography = {
  hero: { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.5, color: Colors.textPrimary },
  h1: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.3, color: Colors.textPrimary },
  h2: { fontSize: 22, fontWeight: '600' as const, letterSpacing: -0.2, color: Colors.textPrimary },
  h3: { fontSize: 18, fontWeight: '600' as const, color: Colors.textPrimary },
  h4: { fontSize: 15, fontWeight: '600' as const, color: Colors.textPrimary },
  body: { fontSize: 15, fontWeight: '400' as const, color: Colors.textSecondary, lineHeight: 22 },
  bodySmall: { fontSize: 13, fontWeight: '400' as const, color: Colors.textSecondary, lineHeight: 18 },
  caption: { fontSize: 11, fontWeight: '500' as const, color: Colors.textMuted, letterSpacing: 0.5 },
  label: { fontSize: 12, fontWeight: '600' as const, color: Colors.textMuted, letterSpacing: 0.8, textTransform: 'uppercase' as const },
  button: { fontSize: 15, fontWeight: '600' as const, letterSpacing: 0.2 },
  buttonSm: { fontSize: 13, fontWeight: '600' as const, letterSpacing: 0.2 },
};

export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  glow: {
    shadowColor: Colors.purple,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 12,
  },
  glowCyan: {
    shadowColor: Colors.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
};
