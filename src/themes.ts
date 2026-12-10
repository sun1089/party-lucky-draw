import { ThemeId } from './types';

export interface EventTheme {
  id: ThemeId;
  name: string;
  shortName: string;
  emoji: string;
  tagline: string;
  confettiColors: string[];
  vars: {
    '--bg-gradient': string;
    '--surface': string;
    '--surface-elevated': string;
    '--surface-card': string;
    '--text-primary': string;
    '--text-secondary': string;
    '--text-on-accent': string;
    '--accent': string;
    '--accent-hover': string;
    '--accent-secondary': string;
    '--border': string;
    '--border-strong': string;
    '--glow': string;
    '--ball-bg': string;
    '--ball-text': string;
    '--ball-border': string;
    '--badge-bg': string;
    '--badge-text': string;
  };
}

export const EVENT_THEMES: Record<ThemeId, EventTheme> = {
  cny: {
    id: 'cny',
    name: 'Chinese Lunar New Year',
    shortName: 'Lunar New Year',
    emoji: '🏮',
    tagline: '恭喜發財 · Auspicious Fortune Draw',
    confettiColors: ['#FFD700', '#FF2E2E', '#FF8C00', '#FFF3B0', '#D90429'],
    vars: {
      '--bg-gradient': 'radial-gradient(circle at 20% 15%, #7f0a16 0%, #4a040c 52%, #240106 100%)',
      '--surface': 'rgba(66, 6, 14, 0.78)',
      '--surface-elevated': 'rgba(92, 10, 20, 0.92)',
      '--surface-card': 'rgba(115, 14, 26, 0.65)',
      '--text-primary': '#FFF8E7',
      '--text-secondary': '#F5CBA7',
      '--text-on-accent': '#3B0308',
      '--accent': '#F7C948',
      '--accent-hover': '#FFE066',
      '--accent-secondary': '#FF4D4D',
      '--border': 'rgba(247, 201, 72, 0.25)',
      '--border-strong': 'rgba(247, 201, 72, 0.65)',
      '--glow': '0 0 36px rgba(247, 201, 72, 0.38)',
      '--ball-bg': 'linear-gradient(145deg, #FFE066 0%, #E6A800 55%, #B87B00 100%)',
      '--ball-text': '#4A040C',
      '--ball-border': '#FFF3B0',
      '--badge-bg': 'rgba(247, 201, 72, 0.16)',
      '--badge-text': '#FFE066',
    },
  },
  newyear: {
    id: 'newyear',
    name: "New Year's Eve",
    shortName: 'New Year',
    emoji: '🎆',
    tagline: 'Midnight Sparkle · Cheers to New Beginnings',
    confettiColors: ['#F5D061', '#FFFFFF', '#38BDF8', '#C084FC', '#FDE047'],
    vars: {
      '--bg-gradient': 'radial-gradient(circle at 50% 0%, #1e1b4b 0%, #0f172a 55%, #020617 100%)',
      '--surface': 'rgba(15, 23, 42, 0.80)',
      '--surface-elevated': 'rgba(30, 41, 59, 0.94)',
      '--surface-card': 'rgba(30, 41, 59, 0.65)',
      '--text-primary': '#F8FAFC',
      '--text-secondary': '#CBD5E1',
      '--text-on-accent': '#0F172A',
      '--accent': '#FACC15',
      '--accent-hover': '#FDE047',
      '--accent-secondary': '#38BDF8',
      '--border': 'rgba(250, 204, 21, 0.22)',
      '--border-strong': 'rgba(250, 204, 21, 0.65)',
      '--glow': '0 0 36px rgba(56, 189, 248, 0.30)',
      '--ball-bg': 'linear-gradient(145deg, #FEF08A 0%, #EAB308 60%, #CA8A04 100%)',
      '--ball-text': '#0F172A',
      '--ball-border': '#FEF9C3',
      '--badge-bg': 'rgba(56, 189, 248, 0.16)',
      '--badge-text': '#7DD3FC',
    },
  },
  easter: {
    id: 'easter',
    name: 'Easter Spring',
    shortName: 'Easter',
    emoji: '🐣',
    tagline: 'Spring Blossom · Egg-citing Lucky Draw',
    confettiColors: ['#F472B6', '#34D399', '#A78BFA', '#FBBF24', '#60A5FA'],
    vars: {
      '--bg-gradient': 'linear-gradient(135deg, #FFFDF7 0%, #F3E8FF 45%, #DCFCE7 100%)',
      '--surface': 'rgba(255, 255, 255, 0.84)',
      '--surface-elevated': 'rgba(255, 255, 255, 0.96)',
      '--surface-card': 'rgba(255, 255, 255, 0.78)',
      '--text-primary': '#2E1065',
      '--text-secondary': '#5B4B7A',
      '--text-on-accent': '#FFFFFF',
      '--accent': '#EC4899',
      '--accent-hover': '#DB2777',
      '--accent-secondary': '#10B981',
      '--border': 'rgba(139, 92, 246, 0.22)',
      '--border-strong': 'rgba(236, 72, 153, 0.55)',
      '--glow': '0 12px 36px rgba(167, 139, 250, 0.28)',
      '--ball-bg': 'linear-gradient(145deg, #F9A8D4 0%, #EC4899 65%, #BE185D 100%)',
      '--ball-text': '#FFFFFF',
      '--ball-border': '#FCE7F3',
      '--badge-bg': 'rgba(16, 185, 129, 0.14)',
      '--badge-text': '#047857',
    },
  },
  christmas: {
    id: 'christmas',
    name: 'Christmas',
    shortName: 'Christmas',
    emoji: '🎄',
    tagline: 'Merry & Bright · Holiday Gift Draw',
    confettiColors: ['#EF4444', '#22C55E', '#FACC15', '#FFFFFF', '#F87171'],
    vars: {
      '--bg-gradient': 'radial-gradient(circle at 25% 10%, #14532d 0%, #052e16 55%, #02180b 100%)',
      '--surface': 'rgba(6, 44, 24, 0.82)',
      '--surface-elevated': 'rgba(10, 61, 34, 0.94)',
      '--surface-card': 'rgba(14, 74, 42, 0.65)',
      '--text-primary': '#F8FAFC',
      '--text-secondary': '#BBF7D0',
      '--text-on-accent': '#FFFFFF',
      '--accent': '#DC2626',
      '--accent-hover': '#EF4444',
      '--accent-secondary': '#FACC15',
      '--border': 'rgba(250, 204, 21, 0.25)',
      '--border-strong': 'rgba(239, 68, 68, 0.70)',
      '--glow': '0 0 36px rgba(220, 38, 38, 0.36)',
      '--ball-bg': 'linear-gradient(145deg, #F87171 0%, #DC2626 60%, #991B1B 100%)',
      '--ball-text': '#FFFFFF',
      '--ball-border': '#FEE2E2',
      '--badge-bg': 'rgba(250, 204, 21, 0.16)',
      '--badge-text': '#FDE047',
    },
  },
  light: {
    id: 'light',
    name: 'White Classic',
    shortName: 'White',
    emoji: '☀️',
    tagline: 'Clean & Bright · Classic Party Draw',
    confettiColors: ['#2563EB', '#7C3AED', '#EC4899', '#F59E0B', '#10B981'],
    vars: {
      '--bg-gradient': 'linear-gradient(135deg, #FFFFFF 0%, #F1F5F9 55%, #E2E8F0 100%)',
      '--surface': 'rgba(255, 255, 255, 0.92)',
      '--surface-elevated': '#FFFFFF',
      '--surface-card': 'rgba(248, 250, 252, 0.95)',
      '--text-primary': '#0F172A',
      '--text-secondary': '#475569',
      '--text-on-accent': '#FFFFFF',
      '--accent': '#2563EB',
      '--accent-hover': '#1D4ED8',
      '--accent-secondary': '#7C3AED',
      '--border': 'rgba(15, 23, 42, 0.12)',
      '--border-strong': 'rgba(37, 99, 235, 0.45)',
      '--glow': '0 12px 32px rgba(37, 99, 235, 0.16)',
      '--ball-bg': 'linear-gradient(145deg, #3B82F6 0%, #2563EB 60%, #1D4ED8 100%)',
      '--ball-text': '#FFFFFF',
      '--ball-border': '#DBEAFE',
      '--badge-bg': 'rgba(37, 99, 235, 0.10)',
      '--badge-text': '#1D4ED8',
    },
  },
  dark: {
    id: 'dark',
    name: 'Dark Mode',
    shortName: 'Dark',
    emoji: '🌙',
    tagline: 'Sleek & Modern · Midnight Lucky Draw',
    confettiColors: ['#38BDF8', '#A855F7', '#22D3EE', '#F472B6', '#FACC15'],
    vars: {
      '--bg-gradient': 'radial-gradient(circle at 30% 10%, #18181B 0%, #09090B 65%, #000000 100%)',
      '--surface': 'rgba(24, 24, 27, 0.86)',
      '--surface-elevated': 'rgba(39, 39, 42, 0.95)',
      '--surface-card': 'rgba(39, 39, 42, 0.65)',
      '--text-primary': '#FAFAFA',
      '--text-secondary': '#A1A1AA',
      '--text-on-accent': '#09090B',
      '--accent': '#38BDF8',
      '--accent-hover': '#7DD3FC',
      '--accent-secondary': '#A855F7',
      '--border': 'rgba(255, 255, 255, 0.12)',
      '--border-strong': 'rgba(56, 189, 248, 0.55)',
      '--glow': '0 0 34px rgba(56, 189, 248, 0.25)',
      '--ball-bg': 'linear-gradient(145deg, #38BDF8 0%, #0284C7 60%, #0369A1 100%)',
      '--ball-text': '#FFFFFF',
      '--ball-border': '#BAE6FD',
      '--badge-bg': 'rgba(56, 189, 248, 0.14)',
      '--badge-text': '#7DD3FC',
    },
  },
};

export const THEME_LIST: EventTheme[] = [
  EVENT_THEMES.cny,
  EVENT_THEMES.newyear,
  EVENT_THEMES.easter,
  EVENT_THEMES.christmas,
  EVENT_THEMES.light,
  EVENT_THEMES.dark,
];
