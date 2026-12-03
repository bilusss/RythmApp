export const lightColors = {
  // Screen background: light soft lilac-gray from mockup
  background: '#F4F5F9',
  // Card background: clean white
  card: '#FFFFFF',
  // Primary purple/indigo from mockup (logo & action buttons)
  primary: '#3E39C3',
  primaryHover: '#332EA6',
  primaryText: '#FFFFFF',

  // Text colors
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  textLink: '#3E39C3',

  // Inputs
  inputBackground: '#FFFFFF',
  inputBorder: '#E5E7EB',
  inputBorderFocus: '#3E39C3',
  iconColor: '#6B7280',

  // Segmented Control (Tabs)
  segmentBackground: '#E6E6F0',
  segmentActive: '#FFFFFF',
  segmentActiveText: '#111827',
  segmentInactiveText: '#6B7280',

  // Status
  error: '#DC2626',

  // Surfaces & accents shared by the app screens
  ink: '#1B1F33',
  lilac: '#ECE8FF',
  divider: '#F0F1F5',
  track: '#E3E5EC',
  amberBg: '#FFF1C9',
  amberText: '#8A5A00',
  amberAccent: '#F2B400',
  sky: '#087CF2',
  heatLow: '#C8E67A',
  heatMid: '#F5B800',
  heatHigh: '#EF4444',
  textStrong: '#2B2F45',
  iconMuted: '#7B8091',
  shadow: '#1B1F33',
  shadowNeutral: '#000000',
  backdrop: 'rgba(27, 31, 51, 0.45)',
  onInk: '#FFFFFF',
  onPrimaryWash: 'rgba(255,255,255,0.16)',
  onPrimaryMuted: 'rgba(255,255,255,0.78)',
  inputSoft: '#FAFAFD',
  ringEmpty: '#ECEDF3',
  chartSleep: '#ECEBF8',
  chartGrid: '#E6E7EF',
  chartAverage: '#C9C7EE',
  chartNow: '#8F8CD9',
  dashed: '#AEB3C1',
  toggleOff: '#D9DDE7',
  thumb: '#FFFFFF',
  warmBg: '#FFF4DD',
  warmText: '#76561D',
  coolBg: '#EAE8FF',
  green: '#2CA26F',
  greenBg: '#DDF4E7',
  greenText: '#14653F',
  orange: '#EF8528',
  orangeBg: '#FFE9D0',
  orangeText: '#8A4A0C',
  purple: '#7954E8',
  purpleBg: '#E8DEFF',
  purpleText: '#4B2BB0',
  moodInk: '#2B2F45',
  mood1: '#FFD2CF',
  mood2: '#FFE2D2',
  mood4: '#FFE48A',
  mood5: '#FFD84D',
};

// Same tokens as lightColors; every key must exist in both palettes.
export const darkColors = {
  background: '#0F1117',
  card: '#1A1D27',
  primary: '#6C66E8',
  primaryHover: '#5C56D6',
  primaryText: '#FFFFFF',

  textPrimary: '#F3F4F8',
  textSecondary: '#A7AEC0',
  textMuted: '#737B8F',
  textLink: '#A5A1FF',

  inputBackground: '#161922',
  inputBorder: '#2C3140',
  inputBorderFocus: '#8580F5',
  iconColor: '#A7AEC0',

  segmentBackground: '#242836',
  segmentActive: '#3A4054',
  segmentActiveText: '#F3F4F8',
  segmentInactiveText: '#A7AEC0',

  error: '#F87171',

  ink: '#E7E9F2',
  lilac: '#2A2750',
  divider: '#272B38',
  track: '#343A4A',
  amberBg: '#3A2F10',
  amberText: '#FFD66B',
  amberAccent: '#F2B400',
  sky: '#3B9CFF',
  heatLow: '#C8E67A',
  heatMid: '#F5B800',
  heatHigh: '#EF4444',
  textStrong: '#E4E6F0',
  iconMuted: '#8D94A8',
  shadow: '#000000',
  shadowNeutral: '#000000',
  backdrop: 'rgba(0, 0, 0, 0.65)',
  onInk: '#111827',
  onPrimaryWash: 'rgba(255,255,255,0.16)',
  onPrimaryMuted: 'rgba(255,255,255,0.82)',
  inputSoft: '#161922',
  ringEmpty: '#2C3140',
  chartSleep: '#26263F',
  chartGrid: '#2C3140',
  chartAverage: '#4B4890',
  chartNow: '#8F8CD9',
  dashed: '#4A5166',
  toggleOff: '#3A4054',
  thumb: '#FFFFFF',
  warmBg: '#33290F',
  warmText: '#E8C77E',
  coolBg: '#26244A',
  green: '#3FBF87',
  greenBg: '#153326',
  greenText: '#8CE0B5',
  orange: '#F59A45',
  orangeBg: '#3A2813',
  orangeText: '#FFC58A',
  purple: '#9B7DF2',
  purpleBg: '#2D2352',
  purpleText: '#C9B6FF',
  moodInk: '#2B2F45',
  mood1: '#FFD2CF',
  mood2: '#FFE2D2',
  mood4: '#FFE48A',
  mood5: '#FFD84D',
};

export const theme = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
  },
  borderRadius: {
    sm: 8,
    md: 12,
    input: 16,
    card: 24,
    pill: 9999,
  },
  typography: {
    title: {
      fontSize: 26,
      fontWeight: '700', // Crisp bold, not overly heavy
      letterSpacing: -0.4,
    },
    subtitle: {
      fontSize: 14,
      fontWeight: '400', // Clean regular for clear visual hierarchy
      lineHeight: 20,
    },
    label: {
      fontSize: 14,
      fontWeight: '600', // Semi-bold for sharp, legible labels
    },
    input: {
      fontSize: 15,
      fontWeight: '400', // Regular text for comfortable typing
    },
    button: {
      fontSize: 16,
      fontWeight: '600', // Professional semi-bold action button
    },
    link: {
      fontSize: 13,
      fontWeight: '600', // Semi-bold link
    },
  },
};
