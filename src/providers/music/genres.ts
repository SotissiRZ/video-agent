/**
 * Song genres the composer gets wrong when it only reads their name: "rumba" alone gives a Cuban or
 * ballroom rumba, "zouk" drifts to reggaeton. Each profile says what the genre sounds like (its
 * instruments, groove and tempo), what it must not sound like, how its last section moves (the
 * sebene of a Congolese rumba) and how its lyrics are written.
 */
export interface GenreProfile {
  /** Styles sent with every section. */
  positive: string[];
  /** Styles the composer must avoid. */
  negative: string[];
  /** Extra direction for the last sung section. */
  finale?: string[];
  /** Direction for the lyric writer. */
  lyrics?: string;
}

const festive = (mood: string) => /joy|joyeu|fest|f[eê]te|danc|dansant|energ|[ée]nerg|happy|gai|celebr|c[ée]l[ée]br/i.test(mood);

const PROFILES: Array<{ match: RegExp; profile: (mood: string) => GenreProfile }> = [
  {
    match: /rumba|soukous|ndombolo/i,
    profile: () => ({
      positive: [
        'Congolese rumba',
        'rumba congolaise from Kinshasa, Central Africa, not Cuban',
        'sweet interlocking clean electric guitars, bright high lead guitar arpeggios',
        'melodic round electric bass',
        'light drum kit with rimshot and steady hi-hat, congas and maracas',
        'smooth tender lead vocal with close-harmony backing vocals',
        'swaying mid-tempo groove around 100 BPM',
      ],
      negative: ['Cuban rumba', 'salsa', 'flamenco', 'rumba catalana', 'ballroom', 'latin pop', 'reggaeton', 'afrobeats', 'amapiano', 'trap', 'EDM', 'distorted guitar'],
      finale: ['sebene: the song lifts into a fast dance section around 130 BPM', 'fast cyclical high lead guitar riffs', 'atalaku hype-man animation shouts between the lines'],
      lyrics:
        'Congolese rumba: verses that tell a story (love, life, homage), a tender melodic chorus that people sing together. If the song is in French, you may add a few short common Lingala words (bolingo, motema, mama, papa). The last section is the sebene: short, punchy dance calls and repeated lines.',
    }),
  },
  {
    match: /zouk/i,
    profile: (mood) => ({
      positive: [
        'zouk',
        festive(mood) ? 'classic festive zouk from the French Antilles, Guadeloupe and Martinique' : 'zouk love from the French Antilles, Guadeloupe and Martinique',
        'syncopated zouk drum groove with gwo ka percussion accents',
        'deep warm synth bass',
        'electric piano, lush synth pads and clean guitar licks',
        festive(mood) ? 'bright brass stabs, joyful lead vocal with call-and-response backing vocals' : 'smooth sensual lead vocal with lush backing vocals',
        festive(mood) ? 'upbeat tempo around 125 BPM' : 'slow sensual tempo around 90 BPM',
      ],
      negative: ['reggaeton', 'dancehall', 'bachata', 'salsa', 'latin pop', 'afrobeats', 'amapiano', 'trap', 'EDM'],
      lyrics:
        'Zouk: warm, romantic or festive lyrics, simple images, a smooth repetitive chorus. If the song is in French, you may add a few short Antillean Creole words (doudou, chéri, ka).',
    }),
  },
  {
    match: /coup[eé][- ]d[eé]cal[eé]/i,
    profile: () => ({
      positive: ['coupé-décalé', 'Ivorian dance music from Abidjan', 'fast festive percussion and synth riffs', 'energetic lead vocal with dance calls', 'tempo around 130 BPM'],
      negative: ['reggaeton', 'EDM', 'trap', 'amapiano'],
    }),
  },
  {
    match: /gnaoua|gnawa/i,
    profile: () => ({
      positive: ['gnawa', 'Moroccan gnawa trance music', 'guembri bass lute', 'krakeb metal castanets', 'call-and-response chants', 'hypnotic repeating groove'],
      negative: ['EDM', 'trap', 'latin pop'],
    }),
  },
];

/** Who sings the song. The composer has no voice library: the voice is described, not chosen by id. */
export const SONG_VOCALS = ['auto', 'female', 'male', 'duet', 'choir'] as const;
export type SongVocal = (typeof SONG_VOCALS)[number];

const VOCALS: Record<Exclude<SongVocal, 'auto'>, GenreProfile> = {
  female: { positive: ['female lead vocalist', 'expressive female singing voice'], negative: ['male lead vocal'], lyrics: 'The song is sung by a woman: write from her point of view.' },
  male: { positive: ['male lead vocalist', 'expressive male singing voice'], negative: ['female lead vocal'], lyrics: 'The song is sung by a man: write from his point of view.' },
  duet: {
    positive: ['male and female duet', 'the two voices alternate verses and sing the chorus together in harmony'],
    negative: ['solo vocal'],
    lyrics: 'The song is a duet between a man and a woman: one verse each, the chorus together. Write lines both can sing; no speaker labels.',
  },
  choir: { positive: ['lead vocal backed by a full choir', 'rich choir harmonies on the chorus'], negative: [], lyrics: 'A choir sings with the lead voice: give the chorus short lines that many voices can sing together.' },
};

/** The voice direction for the composer and the lyric writer ("auto": none). */
export const vocalProfile = (vocal: string | undefined): GenreProfile | undefined => (vocal && vocal in VOCALS ? VOCALS[vocal as keyof typeof VOCALS] : undefined);

/** The genre profile of a song style; other styles are sent by their own name. */
export const genreProfile = (style: string, mood = ''): GenreProfile => PROFILES.find((p) => p.match.test(style))?.profile(mood) ?? { positive: [`${style} music`], negative: [] };
