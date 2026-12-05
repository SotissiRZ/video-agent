/**
 * Deterministic natural-language brief analysis (French & English).
 * It works without any LLM and gives the planner reliable constraints
 * (duration, format, brand, audience, location...). An LLM, when configured,
 * refines the creative part but never overrides what is parsed here.
 */
import { FORMAT_PRESETS, resolveFormat } from '../core/formats';
import type { ParsedPrompt } from '../core/types';

/** Lower-case and strip accents. */
import { detectRequestedLanguage } from '../core/languages';

export const normalize = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const FR_MARKERS = ['une', 'des', 'les', 'pour', 'avec', 'video', 'cree', 'creer', 'secondes', 'aupres', 'qui', 'dans', 'sur', 'est', 'notre', 'nos', 'vos', 'et', 'de', 'la', 'le', 'du', 'au', 'aux', 'fais', 'genere', 'presente'];
const EN_MARKERS = ['the', 'and', 'for', 'with', 'create', 'make', 'seconds', 'video', 'our', 'your', 'about', 'that', 'to', 'of', 'a', 'an', 'is', 'generate', 'showing', 'explaining'];

export const detectLanguage = (text: string): 'fr' | 'en' => {
  const words = normalize(text).split(/[^a-z0-9']+/).filter(Boolean);
  let fr = /[éèêàçùôîœ]/i.test(text) ? 2 : 0;
  let en = 0;
  for (const w of words) {
    if (FR_MARKERS.includes(w)) fr++;
    if (EN_MARKERS.includes(w)) en++;
  }
  return en > fr ? 'en' : 'fr';
};

const NUMBER_WORDS: Record<string, number> = {
  un: 1, une: 1, one: 1, a: 1, deux: 2, two: 2, trois: 3, three: 3, quatre: 4, four: 4, cinq: 5, five: 5,
  six: 6, sept: 7, seven: 7, huit: 8, eight: 8, neuf: 9, nine: 9, dix: 10, ten: 10, quinze: 15, fifteen: 15,
  vingt: 20, twenty: 20, trente: 30, thirty: 30, quarante: 40, forty: 40, cinquante: 50, fifty: 50,
  soixante: 60, sixty: 60, 'quatre-vingt-dix': 90, ninety: 90,
};

/** Duration in seconds, or undefined. Handles "30s", "30 secondes", "1 min 30", "1m30", "une minute", "trente secondes". */
export const parseDuration = (text: string): number | undefined => {
  const t = normalize(text);
  const minSec = /(\d+)\s*(?:minutes?|mins?|mn|m)\s*(?:et\s+|and\s+)?(\d{1,2})\s*(?:s|sec|secs|secondes?|seconds?)?\b/.exec(t);
  if (minSec) return Number(minSec[1]) * 60 + Number(minSec[2]);
  const num = /(\d+(?:[.,]\d+)?)\s*-?\s*(secondes?|seconds?|secs?|s|minutes?|mins?|mn)(?![a-z])/.exec(t);
  if (num) {
    const value = Number(num[1]!.replace(',', '.'));
    return Math.round(num[2]!.startsWith('m') ? value * 60 : value);
  }
  const words = Object.keys(NUMBER_WORDS).sort((a, b) => b.length - a.length).join('|');
  const word = new RegExp(`\\b(${words})\\s+(secondes?|seconds?|minutes?)\\b`).exec(t);
  if (word) {
    const value = NUMBER_WORDS[word[1]!]!;
    return word[2]!.startsWith('m') ? value * 60 : value;
  }
  if (/\b(demi-minute|half a minute|half-minute)\b/.test(t)) return 30;
  return undefined;
};

const PLATFORM_FORMATS: Array<{ platform: string; pattern: RegExp; format: string }> = [
  { platform: 'tiktok', pattern: /\btik\s?tok\b/, format: 'vertical' },
  { platform: 'youtube-shorts', pattern: /\b(youtube\s+)?shorts?\b/, format: 'vertical' },
  { platform: 'instagram-reels', pattern: /\breels?\b/, format: 'vertical' },
  { platform: 'stories', pattern: /\bstor(y|ies)\b/, format: 'vertical' },
  { platform: 'whatsapp', pattern: /\bwhatsapp\b/, format: 'vertical' },
  { platform: 'instagram', pattern: /\binstagram\b/, format: 'square' },
  { platform: 'linkedin', pattern: /\blinkedin\b/, format: 'square' },
  { platform: 'facebook', pattern: /\bfacebook\b/, format: 'square' },
  { platform: 'youtube', pattern: /\byoutube\b/, format: 'landscape' },
];

export const parseFormat = (text: string): { format?: ParsedPrompt['format']; platform?: string } => {
  const t = normalize(text);
  const explicit = /\b(\d{3,5})\s*[x×]\s*(\d{3,5})\b/.exec(t);
  if (explicit) {
    const f = resolveFormat(`${explicit[1]}x${explicit[2]}`);
    if (f) return { format: f };
  }
  const ratio = /\b(16:9|9:16|1:1|4:5)\b/.exec(t);
  const byWord =
    (ratio && resolveFormat(ratio[1])) ||
    (/\b(verticale?|portrait|en hauteur)\b/.test(t) && resolveFormat('vertical')) ||
    (/\b(carree?|square)\b/.test(t) && resolveFormat('square')) ||
    (/\b(horizontale?|paysage|landscape|widescreen)\b/.test(t) && resolveFormat('landscape')) ||
    undefined;
  const platform = PLATFORM_FORMATS.find((p) => p.pattern.test(t));
  if (byWord) return { format: byWord, platform: platform?.platform };
  if (platform) return { format: resolveFormat(platform.format), platform: platform.platform };
  return {};
};

export const parseFps = (text: string): number | undefined => {
  const m = /\b(\d{2,3})\s*(?:fps|i\/s|ips|images par seconde|frames per second)\b/i.exec(normalize(text));
  return m ? Number(m[1]) : undefined;
};

const NOT_BRANDS = new Set(
  [
    'cree', 'creer', 'create', 'make', 'fais', 'faire', 'genere', 'generer', 'generate', 'produis', 'realise', 'video', 'une', 'un',
    'tiktok', 'instagram', 'youtube', 'facebook', 'linkedin', 'whatsapp', 'reels', 'shorts', 'je', 'nous', 'i', 'we', 'please', 'merci',
    'pour', 'for', 'avec', 'with', 'le', 'la', 'les', 'the', 'a', 'an', 'mon', 'ma', 'notre', 'our', 'my',
    // Acronyms and generic business words written in capitals, not brand names ("plateforme SaaS pour les PME").
    'saas', 'paas', 'pme', 'pmes', 'tpe', 'tpes', 'eti', 'sme', 'smes', 'ia', 'ai', 'api', 'apis', 'crm', 'erp', 'b2b', 'b2c', 'it', 'iot', 'cloud',
    'data', 'web', 'web3', 'tech', 'fintech', 'edtech', 'healthtech', 'ecommerce', 'e-commerce', 'rh', 'hr', 'seo', 'rgpd', 'gdpr', 'ceo', 'cto',
    'pdg', 'dg', 'ux', 'ui', 'mvp', 'roi', 'kpi', 'ong', 'ngo', 'vtc', 'gps', 'nft', 'blockchain', 'bitcoin', 'android', 'ios', 'windows', 'mac',
    'internet', 'startup', 'start-up', 'bac', 'master', 'covid',
    'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
    'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre',
    'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'noel', 'christmas',
  ].map(normalize),
);

const CAP_WORD = "[A-ZÀ-ÖØ-Þ][\\wÀ-ÖØ-öø-ÿ'’&.-]*";
const CAP_GROUP = `${CAP_WORD}(?:\\s+(?:(?:de|du|des|d'|of|and|et)\\s+)?${CAP_WORD})*`;

export interface ParsedLocation {
  /** "Burkina Faso" */
  name: string;
  /** "au Burkina Faso" — keeps the original preposition for natural copywriting. */
  phrase: string;
}

export const parseLocation = (text: string): ParsedLocation | undefined => {
  const re = new RegExp(`(?:^|\\s)((?:au|aux|en|à|a|dans|sur|in|at|across|throughout)\\s+(?:l'|la\\s+|le\\s+|les\\s+|the\\s+)?)(${CAP_GROUP})`, 'g');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const name = m[2]!.replace(/[.,;:!?]+$/, '');
    if (!NOT_BRANDS.has(normalize(name.split(/\s+/)[0]!))) return { name, phrase: `${m[1]!.trim()} ${name}`.replace(/' /, "'") };
  }
  return undefined;
};

/** Shop words written before a business name ("restaurant Chez Awa", "salon de coiffure Belle Dame"). */
const SHOP_NOUNS = "restaurant|maquis|boutique|magasin|salon(?:\\s+de\\s+(?:coiffure|beaut[ée]))?|boulangerie|p[âa]tisserie|caf[ée]|traiteur|pharmacie|garage|h[ôo]tel|pressing|supermarch[ée]|auto-[ée]cole|atelier(?:\\s+de\\s+couture)?|shop|bakery";

export const parseBrand = (text: string, location?: string): string | undefined => {
  // A quoted name ("« Sirago »"), not a quoted sentence: the texts of a script ("Texte : « Quelque chose
  // de grand se prépare… »", a line made of a quote alone) are what the video shows, not the brand.
  for (const quoted of text.matchAll(/["«“]\s*([^"»”\n]{2,40}?)\s*["»”]/g)) {
    const name = quoted[1]!.trim();
    const lineStart = text.lastIndexOf('\n', quoted.index) + 1;
    const lineEnd = text.indexOf('\n', quoted.index);
    const line = text.slice(lineStart, lineEnd < 0 ? undefined : lineEnd);
    const before = text.slice(lineStart, quoted.index);
    if (name.split(/\s+/).length > 4 || /[.…!?]$/.test(name)) continue;
    if (/(?:texte|text|voix|voice|narration|slogan|accroche|tagline|titre|title|afficher)[^:]*:\s*$/i.test(before)) continue;
    if (line.trim() === quoted[0].trim()) continue;
    return name;
  }
  // After an intent verb: "promouvoir Sirago", "présenter Acme Pay", "launch of Zeta".
  const verbs = '(?:promouvoir|promotion\\s+de|pub(?:licit[ée])?\\s+(?:pour|de|du|des)|pr[ée]senter|pr[ée]sentation\\s+de|lancer|lancement\\s+de|annoncer|faire\\s+conna[iî]tre|vanter|valoriser|promote|present|presenting|introduce|introducing|launch|launching|announce|advertise|advertising|showcase|for|pour|about|sur)';
  const afterVerb = new RegExp(`${verbs}\\s+(?:l'|le\\s+|la\\s+|les\\s+|the\\s+|our\\s+|my\\s+|notre\\s+|nos\\s+|mon\\s+|ma\\s+|l’)?(?:(?:application|app|marque|brand|produit|product|service|plateforme|platform|startup|entreprise|company|solution|logiciel|software|${SHOP_NOUNS})\\s+)?(${CAP_GROUP})`, 'g');
  let m: RegExpExecArray | null;
  while ((m = afterVerb.exec(text))) {
    const candidate = m[1]!.replace(/[.,;:!?]+$/, '');
    if (location && candidate === location) continue;
    // "AI API", "SaaS": generic words, not a brand.
    if (candidate.split(/\s+/).every((w) => NOT_BRANDS.has(normalize(w)))) continue;
    if (NOT_BRANDS.has(normalize(candidate))) continue;
    // "le Carrefour Marocain de l’Étudiant Burkinabè (CAMEB)": the acronym is the name people use.
    const acronym = /^[^()\n.;]{0,80}?\(\s*([A-ZÀ-Þ][A-ZÀ-Þ0-9&-]{1,11})\s*\)/.exec(text.slice(m.index + m[0].length));
    return acronym ? acronym[1]! : candidate;
  }
  // "le restaurant Chez Awa", "salon de coiffure Belle Dame": the name follows the kind of shop.
  const shop = new RegExp(`\\b(?:${SHOP_NOUNS})\\s+(${CAP_GROUP})`).exec(text);
  if (shop && shop[1] !== location && !NOT_BRANDS.has(normalize(shop[1]!.split(/\s+/)[0]!))) return shop[1]!.replace(/[.,;:!?]+$/, '');
  // Any capitalised word that is not the first word of a sentence nor part of the location.
  const words = text.split(/\s+/);
  for (let i = 1; i < words.length; i++) {
    const w = words[i]!.replace(/^[«"“(]+|[.,;:!?)»”"]+$/g, '');
    const prev = words[i - 1]!;
    if (/[.!?]$/.test(prev)) continue;
    if (!/^[A-ZÀ-ÖØ-Þ][\w'-]+$/u.test(w)) continue;
    // "une couturière de Bamako", "made in Lagos": a place or a person, not a brand.
    if (/^(de|d'|d’|du|des|à|a|au|aux|en|in|of|from|chez)$/i.test(prev)) continue;
    if (location && location.split(/\s+/).includes(w)) continue;
    if (NOT_BRANDS.has(normalize(w))) continue;
    return w;
  }
  return undefined;
};

export const parseAudience = (text: string): string | undefined => {
  const stop = "(?=\\s+(?:au|aux|en|à|dans|avec|qui|pour|sur|afin|in|at|on|with|who|to|across|using)\\b|[.,;:!?]|$)";
  const patterns = [
    new RegExp(`aupr[eè]s\\s+(?:des|du|de\\s+la|de\\s+l'|de)\\s+([^.,;:!?]+?)${stop}`, 'i'),
    new RegExp(`(?:destin[ée]e?s?|adress[ée]e?s?)\\s+(?:aux|au|à\\s+la|à)\\s+([^.,;:!?]+?)${stop}`, 'i'),
    new RegExp(`(?:à\\s+destination\\s+des?|ciblant\\s+les|ciblant|pour\\s+(?:les|des))\\s+([^.,;:!?]+?)${stop}`, 'i'),
    new RegExp(`(?:targeting|aimed\\s+at|for)\\s+((?:young\\s+|local\\s+|new\\s+|small\\s+)?[a-z][a-z-]+(?:\\s+[a-z][a-z-]+){0,3}?)${stop}`, ''),
  ];
  for (const re of patterns) {
    const m = re.exec(text);
    if (m) {
      const audience = m[1]!.trim();
      if (audience && audience.split(/\s+/).length <= 6 && !/^\d/.test(audience)) return audience;
    }
  }
  return undefined;
};

const STYLE_HINTS: Record<string, string[]> = {
  minimal: ['minimal', 'minimaliste', 'epure', 'epuree', 'sobre', 'clean'],
  vibrant: ['vibrant', 'colore', 'coloree', 'dynamique', 'energique', 'energetic', 'punchy', 'flashy', 'pop'],
  institutional: ['institutionnel', 'institutionnelle', 'institutional', 'flat design', 'design plat', 'infographie', 'infographic', 'communique officiel', 'annonce officielle'],
  corporate: ['corporate', 'professionnel', 'professionnelle', 'professional', 'b2b', 'serieux', 'serieuse'],
  elegant: ['elegant', 'elegante', 'luxe', 'luxury', 'premium', 'chic', 'haut de gamme', 'sombre', 'dark', 'cinematique', 'cinematic'],
  playful: ['ludique', 'playful', 'fun', 'amusant', 'amusante', 'enfants', 'kids', 'cartoon', 'joyeux', 'joyeuse'],
  // Opt-in only: unambiguous words ("notre futur magasin" must stay natural).
  futuristic: ['futuriste', 'futuristic', 'sci-fi', 'science-fiction', 'science fiction', 'cyberpunk', 'hologramme', 'holographique', 'holographic', 'high-tech', 'neon'],
  tech: ['tech', 'technologie', 'technology', 'technologique', 'saas', 'logiciel', 'software', 'digital', 'numerique'],
  warm: ['chaleureux', 'chaleureuse', 'warm', 'humain', 'humaine', 'convivial', 'conviviale', 'familial', 'authentique', 'authentic'],
};

const hintsIn = (text: string): string[] => {
  const t = ` ${normalize(text)} `;
  return Object.entries(STYLE_HINTS)
    .filter(([, words]) => words.some((w) => t.includes(` ${w} `) || t.includes(` ${w},`) || t.includes(` ${w}.`)))
    .map(([id]) => id);
};

/** Styles mentioned in the prompt; an explicit "Style (visuel) : …" phrase comes first. */
export const parseStyleHints = (text: string): string[] => {
  const all = hintsIn(text);
  const explicit = /\bstyle(?:\s+visuel)?\s*:\s*([^.\n]+)/i.exec(text);
  if (!explicit) return all;
  // Inside the phrase, the first words weigh most ("technologie moderne, élégant…" → tech).
  const first = hintsIn(explicit[1]!.split(',')[0]!);
  const phrase = hintsIn(explicit[1]!);
  return [...new Set([...first, ...phrase, ...all])];
};

const toggle = (t: string, positive: RegExp, negative: RegExp): boolean | undefined =>
  negative.test(t) ? false : positive.test(t) ? true : undefined;

/**
 * "sans sous-titres", "pas besoin de musique", "aucune voix off", "ne pas mettre de sous-titres",
 * "Sous-titres : non" (text already normalized: lower case, no accents).
 * `bare`: the word must stand alone, so "pas de voix robotique" or "pas de musique triste"
 * reject a kind of voice or music, not the voice or the music itself.
 */
const refused = (words: string, bare = false): RegExp => {
  const end = bare ? `(?=\\s*(?:[.,;:!?)]|$|(?:ni|et|ou|du tout|de fond|d['’]ambiance|off|svp)\\b))` : '';
  return new RegExp(
    `\\b(?:sans|ni|pas de|pas d['’]|aucune?s?|no|without|pas besoin de|ne pas (?:mettre|ajouter|afficher|inclure|utiliser)(?: de| les| des| d['’])?)\\s*(?:les |la |le |de |des |d['’])?(?:${words})${end}|\\b(?:${words})\\s*:\\s*(?:non|aucune?|desactivee?s?|no|none|off)\\b`,
    'm',
  );
};

const STOPWORDS = new Set(
  (
    'une un des les le la de du au aux et ou en a pour par sur avec dans qui que quoi est sont cree creer fais faire genere video videos secondes seconde ' +
    'minute minutes format verticale vertical horizontale horizontal carree carre notre nos votre vos leur leurs ce cette ces son sa ses mon ma mes aupres ' +
    'the and for with into from that this these those create make generate video videos seconds second minute minutes our your their about of to an in on at by ' +
    'promouvoir promote presenter present annoncer announce min sec sans without style fps comment how'
  ).split(' '),
);

export const extractKeywords = (text: string): string[] => {
  const seen = new Set<string>();
  for (const raw of normalize(text).split(/[^a-z0-9-]+/)) {
    const w = raw.replace(/^-+|-+$/g, '');
    if (w.length < 3 || STOPWORDS.has(w) || /^\d+s?$/.test(w)) continue;
    seen.add(w);
  }
  return [...seen];
};

/** Derive the main subject of the brief when no brand is found. */
export const parseTopic = (text: string, brand?: string): string => {
  if (brand) return brand;
  const t = text.replace(/\s+/g, ' ').trim();
  // Story subjects first ("l'histoire d'une couturière…", "the story of…"), then intent verbs.
  const story = /(?:l['’]histoire|histoire|le parcours|parcours|the story|story|journey)\s+(?:d['’]|de |du |des |of )\s*(.+?)(?:[.,;!?]|$)/i.exec(t);
  const m = story ?? /(?:pour|sur|about|on|expliquant|explaining|pr[ée]sentant|presenting|montrant|showing|promouvoir|promote|pr[ée]senter|present|annoncer|announce|raconter|tell)\s+(.+?)(?:[.,;!?]|$)/i.exec(t);
  const topic = (m ? m[1]! : t)
    // "pour promouvoir un café" → "un café": drop chained intent verbs.
    .replace(/^(?:(?:faire\s+)?(?:promouvoir|pr[ée]senter|annoncer|expliquer|montrer|raconter|vendre|lancer|d[ée]couvrir|faire conna[iî]tre|promote|present|announce|explain|show|tell|sell|launch|introduce|showcase)\s+)+/i, '')
    .replace(/\b(?:de|of|en|in)\s+\d+\s*(?:secondes?|seconds?|s|min(?:utes?)?)\b/gi, '')
    // Cut the relative clause and the audience/location tail: keep the subject itself.
    .replace(/\s+(?:qui|que|dont|who|that|which)\s+.*$/i, '')
    .replace(/\s+(?:aupr[eè]s|targeting)\s+.*$/i, '')
    .replace(/\s+(?:pour|for)\s+(?:les|des|the)\s+.*$/i, '')
    .replace(/\s+(?:au|aux|en|à|in|for)\s+(?=[A-ZÀ-Þ0-9]).*$/u, '')
    .trim();
  return topic.length > 80 ? `${topic.slice(0, 77).trim()}…` : topic;
};

export const parsePrompt = (raw: string): ParsedPrompt => {
  const text = raw.trim();
  const t = normalize(text);
  const language = detectLanguage(text);
  const locale = detectRequestedLanguage(t);
  const location = parseLocation(text);
  const brand = parseBrand(text, location?.name);
  const { format, platform } = parseFormat(text);
  return {
    raw: text,
    language,
    locale,
    durationSec: parseDuration(text),
    format,
    fps: parseFps(text),
    brand,
    audience: parseAudience(text),
    location: location?.name,
    locationPhrase: location?.phrase,
    topic: parseTopic(text, brand),
    styleHints: parseStyleHints(text),
    platform,
    wantsVoice: toggle(t, /\b(voix[- ]?off|voiceover|voice[- ]over|narration|narre|narree|narrated|commentaire audio)\b/, refused('voix[- ]?off|voix|voice[- ]?over|voiceover|voice|narration', true)),
    wantsMusic: toggle(t, /\b(musique|music|soundtrack|bande[- ]son)\b/, refused('musique|music|bande[- ]son', true)),
    wantsSubtitles: toggle(t, /\b(sous[- ]titres?|sous[- ]titrees?|subtitles?|captions?)\b/, refused('sous[- ]?titres?|sous[- ]?titrage|subtitles?|captions?')),
    keywords: extractKeywords(text),
  };
};

/** Things the prompt asks not to show → English words found in stock photo descriptions. */
const AVOIDABLE: Array<[RegExp, string[]]> = [
  [/robot|androide|cyborg|humanoide/, ['robot', 'android', 'cyborg', 'humanoid']],
  [/logo|marque/, ['logo', 'emblem']],
  [/voiture|vehicule|\bcars?\b/, ['car', 'vehicle']],
  [/enfant|bebe|child|kid/, ['child', 'kid', 'baby']],
  [/\barmes?\b|weapon|\bguns?\b|pistolet/, ['gun', 'weapon', 'pistol']],
  [/alcool|alcohol|biere|\bvin\b|wine/, ['alcohol', 'beer', 'wine']],
  [/cigarette|tabac|smok/, ['cigarette', 'smoking']],
  [/\bsports?\b|ballon|\bball\b/, ['ball', 'sport']],
  [/costume|deguis|cosplay/, ['costume', 'cosplay']],
];

/** "Éviter les robots futuristes, les faux logos…" → ['robot', …, 'logo', 'emblem']. */
export const parseAvoidTerms = (text: string): string[] => {
  const t = normalize(text);
  const parts = [...t.matchAll(/\b(?:eviter|evitez|evite|ne pas (?:montrer|inventer|afficher|utiliser)|pas de|aucun|aucune|avoid|do not show|don't show|no)\b[^.\n]*/g)].map((m) => m[0]);
  const out = new Set<string>();
  for (const part of parts) for (const [re, terms] of AVOIDABLE) if (re.test(part)) terms.forEach((w) => out.add(w));
  return [...out];
};

export const KNOWN_FORMATS = FORMAT_PRESETS.map((p) => p.id);
