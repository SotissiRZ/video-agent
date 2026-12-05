/**
 * Visual styles: palette + typography + motion personality.
 * A style is resolved into a Theme that is embedded in the storyboard. Browser-safe.
 */
import type { Background, Entrance, Theme, TransitionType } from './storyboard';

export const HEADING_FONT = 'Montserrat';
export const BODY_FONT = 'Inter';
/** Latin Extended (African languages) and Arabic faces, used glyph by glyph after the main font. */
export const HEADING_FONT_EXT = 'Montserrat Ext';
export const BODY_FONT_EXT = 'Inter Ext';
export const ARABIC_FONT = 'Noto Sans Arabic';
const FALLBACK = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

export interface StyleDefinition {
  id: string;
  label: string;
  description: string;
  theme: Theme;
  backgrounds: Background['variant'][];
  entrances: Entrance[];
  transitions: TransitionType[];
  /** Default transition length in seconds. */
  transitionSeconds: number;
  subtitleStyle: 'boxed' | 'outline' | 'karaoke';
  /** Art direction appended to AI image prompts so pictures match the style. */
  imageDirection?: string;
  /** Background of the closing call-to-action scene (default: gradient). */
  ctaBackground?: Background['variant'];
  /** Media sources for this style (default: VIDEO_AGENT_MEDIA_SOURCES). */
  mediaSources?: Array<'assets' | 'stock' | 'ai'>;
  /** Which scenes get a photo or a clip with this style (default: VIDEO_AGENT_MEDIA_COVERAGE). */
  mediaCoverage?: 'all' | 'visual' | 'none';
  /** The style keeps its own calm cuts: the AI director's whips and zooms are not used. */
  ownCuts?: boolean;
  /** How the AI director should write scenes for this style's layouts. */
  directorGuide?: string;
}

const theme = (id: string, partial: Omit<Theme, 'id' | 'headingFont' | 'bodyFont' | 'glow' | 'look'> & Partial<Theme>): Theme => ({
  id,
  glow: false,
  look: 'default',
  headingFont: `'${HEADING_FONT}', '${HEADING_FONT_EXT}', '${ARABIC_FONT}', ${FALLBACK}`,
  bodyFont: `'${BODY_FONT}', '${BODY_FONT_EXT}', '${ARABIC_FONT}', ${FALLBACK}`,
  ...partial,
});

export const STYLES: Record<string, StyleDefinition> = {
  modern: {
    id: 'modern',
    label: 'Modern',
    description: 'Deep blue gradients, bold type and smooth motion. A safe default for most videos.',
    theme: theme('modern', {
      palette: {
        background: '#0B1026',
        backgroundAlt: '#1B2559',
        surface: 'rgba(255,255,255,0.08)',
        primary: '#4F7CFF',
        secondary: '#22D3EE',
        accent: '#FFC53D',
        text: '#FFFFFF',
        mutedText: 'rgba(255,255,255,0.72)',
        onPrimary: '#FFFFFF',
      },
      headingWeight: 800,
      radius: 28,
      motion: 'normal',
      uppercaseHeadlines: false,
    }),
    backgrounds: ['gradient', 'shapes', 'spotlight'],
    entrances: ['rise', 'blur', 'pop'],
    transitions: ['zoom', 'whip', 'push', 'iris'],
    transitionSeconds: 0.5,
    subtitleStyle: 'boxed',
  },
  vibrant: {
    id: 'vibrant',
    label: 'Vibrant',
    description: 'Saturated warm colours, punchy pops and fast cuts. Great for social media and ads.',
    theme: theme('vibrant', {
      palette: {
        background: '#FF4D2E',
        backgroundAlt: '#FF9F1C',
        surface: 'rgba(0,0,0,0.18)',
        primary: '#1A1A2E',
        secondary: '#FFD23F',
        accent: '#FFE066',
        text: '#FFFFFF',
        mutedText: 'rgba(255,255,255,0.85)',
        onPrimary: '#FFFFFF',
      },
      headingWeight: 900,
      radius: 20,
      motion: 'energetic',
      uppercaseHeadlines: true,
    }),
    backgrounds: ['shapes', 'gradient', 'waves'],
    entrances: ['pop', 'slide', 'rise'],
    transitions: ['whip', 'push', 'zoom', 'clock'],
    transitionSeconds: 0.4,
    subtitleStyle: 'karaoke',
  },
  minimal: {
    id: 'minimal',
    label: 'Minimal',
    description: 'Light background, generous whitespace, calm motion.',
    theme: theme('minimal', {
      palette: {
        background: '#F7F7F5',
        backgroundAlt: '#ECECE8',
        surface: '#FFFFFF',
        primary: '#111111',
        secondary: '#6B7280',
        accent: '#E11D48',
        text: '#111111',
        mutedText: '#4B5563',
        onPrimary: '#FFFFFF',
      },
      headingWeight: 700,
      radius: 12,
      motion: 'calm',
      uppercaseHeadlines: false,
    }),
    backgrounds: ['grid', 'gradient'],
    entrances: ['rise', 'typewriter', 'blur'],
    transitions: ['fade', 'zoom'],
    transitionSeconds: 0.6,
    subtitleStyle: 'outline',
  },
  corporate: {
    id: 'corporate',
    label: 'Corporate',
    description: 'Navy and teal, structured layouts, professional and reassuring.',
    theme: theme('corporate', {
      palette: {
        background: '#0F2741',
        backgroundAlt: '#163A5F',
        surface: 'rgba(255,255,255,0.07)',
        primary: '#14B8A6',
        secondary: '#60A5FA',
        accent: '#F59E0B',
        text: '#FFFFFF',
        mutedText: 'rgba(255,255,255,0.75)',
        onPrimary: '#06201C',
      },
      headingWeight: 700,
      radius: 14,
      motion: 'calm',
      uppercaseHeadlines: false,
    }),
    backgrounds: ['grid', 'gradient', 'spotlight'],
    entrances: ['rise', 'slide'],
    transitions: ['push', 'whip', 'fade'],
    transitionSeconds: 0.5,
    subtitleStyle: 'boxed',
  },
  institutional: {
    id: 'institutional',
    label: 'Institutional',
    description:
      'Flat institutional design in the brand colours: white page, diagonal colour band, small logo on top, labels, headings and information cards that appear with the voice, no photos. For associations, institutions, schools, unions, official announcements, calls for applications, elections, events and notices.',
    theme: theme('institutional', {
      palette: {
        background: '#FFFFFF',
        // Statement scenes: a deep shade of the primary colour.
        backgroundAlt: '#0E2A5C',
        surface: '#FFFFFF',
        primary: '#1D4ED8',
        secondary: '#FACC15',
        accent: '#DC2626',
        text: '#1F2937',
        mutedText: '#6B7280',
        onPrimary: '#FFFFFF',
      },
      headingWeight: 900,
      radius: 14,
      motion: 'calm',
      uppercaseHeadlines: false,
      look: 'flat',
    }),
    backgrounds: ['gradient'],
    entrances: ['rise'],
    transitions: ['fade'],
    transitionSeconds: 0.35,
    subtitleStyle: 'boxed',
    mediaSources: ['assets'],
    mediaCoverage: 'none',
    ownCuts: true,
    directorGuide: [
      'Opening scene: kind "title" with headline = the organisation name (or its acronym), body = its full name or a short description, subheadline = its motto or slogan (shown in a pill), items = one short line such as "Depuis 1994" (or none).',
      'Information scenes, one topic each, about 6 to 12 seconds: subheadline = a short category label in capitals (e.g. "ORGANE DE SUIVI", "À RETENIR"), headline = the topic (2 to 5 words).',
      '"text": body = a short highlighted tag such as "MANDAT 2026 / 2027" (under 30 characters) or one sentence.',
      '"bullets": body = a one-line tagline under the heading; items = the list shown in a card (the first item may end with ":" to title the card, e.g. "5 membres :").',
      '"steps": one card per item; write "Label : value" for dates and key facts (e.g. "Dépôt des candidatures : 05 → 24 déc. 2026") or a short name per item.',
      'Closing statement: kind "cta" on a dark background: headline = the strong message with 1 to 3 key words in *asterisks*, body = a short line, subheadline = the main button (e.g. "Portez-vous candidat(e)"), items = an optional second button (e.g. "Mobilisons-nous !").',
      'Last scene (when the request gives contacts): kind "title" with subheadline = the motto, body = a small label such as "Informations", headline = the phone number, website or e-mail given in the request.',
      'The narration names every list item and card in order: each one appears when the voice says it.',
    ].join(' '),
  },
  elegant: {
    id: 'elegant',
    label: 'Elegant',
    description: 'Dark, gold accents, slow reveals. For premium brands and storytelling.',
    theme: theme('elegant', {
      palette: {
        background: '#0A0A0A',
        backgroundAlt: '#1C1917',
        surface: 'rgba(255,255,255,0.06)',
        primary: '#D4AF37',
        secondary: '#A8A29E',
        accent: '#F5E6B8',
        text: '#FAFAF9',
        mutedText: 'rgba(250,250,249,0.7)',
        onPrimary: '#0A0A0A',
      },
      headingWeight: 600,
      radius: 4,
      motion: 'calm',
      uppercaseHeadlines: true,
    }),
    backgrounds: ['spotlight', 'gradient'],
    entrances: ['blur', 'rise'],
    transitions: ['fade', 'iris', 'zoom'],
    transitionSeconds: 0.8,
    subtitleStyle: 'outline',
  },
  playful: {
    id: 'playful',
    label: 'Playful',
    description: 'Candy colours, bouncy springs and rounded shapes.',
    theme: theme('playful', {
      palette: {
        background: '#7C3AED',
        backgroundAlt: '#EC4899',
        surface: 'rgba(255,255,255,0.16)',
        primary: '#FDE047',
        secondary: '#34D399',
        accent: '#FDE047',
        text: '#FFFFFF',
        mutedText: 'rgba(255,255,255,0.88)',
        onPrimary: '#3B0764',
      },
      headingWeight: 900,
      radius: 40,
      motion: 'energetic',
      uppercaseHeadlines: false,
    }),
    backgrounds: ['shapes', 'waves'],
    entrances: ['pop', 'rise'],
    transitions: ['iris', 'whip', 'clock', 'push'],
    transitionSeconds: 0.45,
    subtitleStyle: 'karaoke',
  },
  tech: {
    id: 'tech',
    label: 'Tech',
    description: 'Near-black with neon green/cyan, grids and crisp motion. For apps and software.',
    theme: theme('tech', {
      palette: {
        background: '#05070D',
        backgroundAlt: '#0B1A24',
        surface: 'rgba(34,211,238,0.08)',
        primary: '#22D3EE',
        secondary: '#A3E635',
        accent: '#A3E635',
        text: '#E6F6FF',
        mutedText: 'rgba(230,246,255,0.7)',
        onPrimary: '#03131A',
      },
      headingWeight: 800,
      radius: 16,
      motion: 'normal',
      uppercaseHeadlines: false,
    }),
    backgrounds: ['grid', 'spotlight', 'gradient'],
    entrances: ['typewriter', 'slide', 'rise'],
    transitions: ['whip', 'zoom', 'wipe', 'push'],
    transitionSeconds: 0.45,
    subtitleStyle: 'boxed',
  },
  futuristic: {
    id: 'futuristic',
    label: 'Futuristic',
    description: 'Deep space blue with neon cyan and magenta, holographic grids, circuits and HUD interfaces, AI-generated sci-fi imagery.',
    theme: theme('futuristic', {
      palette: {
        background: '#030712',
        backgroundAlt: '#0B1240',
        surface: 'rgba(56,189,248,0.10)',
        primary: '#38BDF8',
        secondary: '#E879F9',
        accent: '#A78BFA',
        text: '#F0F9FF',
        mutedText: 'rgba(240,249,255,0.74)',
        onPrimary: '#020617',
      },
      headingWeight: 800,
      radius: 6,
      motion: 'normal',
      uppercaseHeadlines: true,
      glow: true,
    }),
    backgrounds: ['hologram', 'circuit', 'particles', 'hud'],
    ctaBackground: 'hud',
    entrances: ['typewriter', 'blur', 'slide'],
    transitions: ['zoom', 'whip', 'wipe', 'clock'],
    transitionSeconds: 0.4,
    subtitleStyle: 'outline',
    imageDirection:
      'futuristic high-tech scene, holographic interface, glowing neon cyan and magenta light, sleek reflective surfaces, volumetric lighting, cinematic sci-fi concept art, ultra detailed, no text, no watermark',
    // Stock photos would break the look: generated images, then the animated sci-fi backgrounds.
    mediaSources: ['assets', 'ai'],
  },
  warm: {
    id: 'warm',
    label: 'Warm',
    description: 'Earthy terracotta and sand tones, friendly and human.',
    theme: theme('warm', {
      palette: {
        background: '#7C2D12',
        backgroundAlt: '#C2410C',
        surface: 'rgba(255,247,237,0.12)',
        primary: '#FDBA74',
        secondary: '#FDE68A',
        accent: '#FDE68A',
        text: '#FFF7ED',
        mutedText: 'rgba(255,247,237,0.8)',
        onPrimary: '#431407',
      },
      headingWeight: 800,
      radius: 22,
      motion: 'normal',
      uppercaseHeadlines: false,
    }),
    backgrounds: ['waves', 'gradient', 'shapes'],
    entrances: ['rise', 'pop'],
    transitions: ['zoom', 'iris', 'push', 'fade'],
    transitionSeconds: 0.5,
    subtitleStyle: 'boxed',
  },
};

export const STYLE_IDS = Object.keys(STYLES);
export const DEFAULT_STYLE_ID = 'modern';

export const getStyle = (id: string | undefined): StyleDefinition => STYLES[id ?? ''] ?? STYLES[DEFAULT_STYLE_ID]!;
