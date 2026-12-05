/**
 * Flat institutional layouts (theme.look = "flat"): the look of an association's or an institution's
 * announcement. A white page with a diagonal band in the brand colours that never moves from one scene
 * to the next, the logo small at the top, then on the left a label pill, a heading, a short rule and
 * information cards that appear one by one when the voice names them. The closing statement sits on a
 * deep shade of the brand colour that sweeps up from the band. No photos, no camera moves: calm.
 */
import React from 'react';
import { AbsoluteFill, Img, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { fitLongestWord, keepPunctuation } from '../components/AnimatedText';
import { MediaStack } from '../components/MediaLayer';
import type { Scene, Storyboard } from '../contract/storyboard';
import { itemRevealFrames, spokenFrame, VoiceSyncContext } from '../motion/sync';
import { bulletSpacing, fitFontSize, parseEmphasis, resolveSrc, stepSpacing, useLayout, withAlpha, type Layout } from '../utils';
import type { SceneProps } from './SceneShell';

/** Top edge of the band: left and right ends, in pixels. */
export const bandEdge = (layout: Layout): { left: number; right: number } => {
  const { height, isPortrait, isSquare } = layout;
  if (isPortrait) return { left: height * 0.8, right: height * 0.665 };
  return isSquare ? { left: height * 0.86, right: height * 0.72 } : { left: height * 0.88, right: height * 0.74 };
};

const CALM = { damping: 20, stiffness: 120, mass: 0.9 };

const useAppear = (delay: number): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: CALM });
};

/** Fades in and rises (or slides in from the left) at `delay`. */
const Appear: React.FC<{ delay: number; from?: 'below' | 'left'; children: React.ReactNode; style?: React.CSSProperties }> = ({ delay, from = 'below', children, style }) => {
  const p = useAppear(delay);
  const layout = useLayout();
  const shift = (1 - p) * layout.unit * 0.04;
  return (
    <div style={{ opacity: interpolate(p, [0, 0.6], [0, 1], { extrapolateRight: 'clamp' }), transform: from === 'left' ? `translateX(${-shift}px)` : `translateY(${shift}px)`, ...style }}>
      {children}
    </div>
  );
};

/** White page, thin accent line at the very top, the diagonal band (accent stripe over the primary colour). */
const FlatPage: React.FC<{ storyboard: Storyboard; children: React.ReactNode }> = ({ storyboard, children }) => {
  const layout = useLayout();
  const { palette } = storyboard.theme;
  const { width: W, height: H } = layout;
  const { left, right } = bandEdge(layout);
  const stripe = layout.unit * 0.018;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.background,
        // A faint dotted paper texture, as printed matter.
        backgroundImage: `radial-gradient(${withAlpha(palette.text, 0.07)} ${Math.max(1, layout.unit * 0.0016)}px, transparent ${Math.max(1.5, layout.unit * 0.0022)}px)`,
        backgroundSize: `${layout.unit * 0.034}px ${layout.unit * 0.034}px`,
      }}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
        <rect x={0} y={0} width={W} height={Math.max(4, H * 0.006)} fill={palette.primary} />
        <rect x={0} y={Math.max(4, H * 0.006)} width={W} height={Math.max(3, H * 0.005)} fill={palette.accent} />
        <polygon points={`0,${left - stripe} ${W},${right - stripe} ${W},${right} 0,${left}`} fill={palette.accent} />
        <polygon points={`0,${left} ${W},${right} ${W},${H} 0,${H}`} fill={palette.primary} />
      </svg>
      {children}
    </AbsoluteFill>
  );
};

/** The logo (or the brand name) small, centred at the top of every information scene. */
const TopMark: React.FC<{ storyboard: Storyboard }> = ({ storyboard }) => {
  const layout = useLayout();
  const { brand, theme } = storyboard;
  if (!brand.logo && !brand.name) return null;
  const size = layout.unit * 0.09;
  return (
    <div style={{ position: 'absolute', top: layout.height * (layout.isPortrait ? 0.032 : 0.045), left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
      {brand.logo ? (
        <Img src={resolveSrc(brand.logo)} style={{ height: size, maxWidth: layout.width * 0.4, objectFit: 'contain' }} />
      ) : (
        <span style={{ fontFamily: theme.headingFont, fontWeight: 900, fontSize: size * 0.55, color: theme.palette.primary, letterSpacing: '0.02em' }}>{brand.name}</span>
      )}
    </div>
  );
};

/** Small rounded label: category above a heading (accent), motto (primary) or highlight (secondary). */
const Pill: React.FC<{ text: string; background: string; color: string; size: number; uppercase?: boolean }> = ({ text, background, color, size, uppercase = true }) => (
  <span
    style={{
      display: 'inline-block',
      fontFamily: "'Montserrat', 'Montserrat Ext', 'Noto Sans Arabic', 'Segoe UI', Arial, sans-serif",
      fontWeight: 800,
      fontSize: size,
      lineHeight: 1.2,
      color,
      background,
      padding: `${size * 0.42}px ${size * 0.95}px`,
      borderRadius: 999,
      letterSpacing: uppercase ? '0.04em' : '0.01em',
      textTransform: uppercase ? 'uppercase' : 'none',
    }}
  >
    {text}
  </span>
);

/** Readable text on a pill of this colour. */
const inkOn = (hex: string): string => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#111827';
  const n = parseInt(m[1]!, 16);
  const l = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return l > 0.55 ? '#111827' : '#FFFFFF';
};

/** Heading with `*emphasis*` in another colour. */
const Heading: React.FC<{ text: string; size: number; color: string; emphasis: string; align?: 'left' | 'center'; maxWidth: number; font: string; weight: number }> = ({
  text,
  size,
  color,
  emphasis,
  align = 'left',
  maxWidth,
  font,
  weight,
}) => {
  const clean = keepPunctuation(text);
  return (
    <p style={{ margin: 0, fontFamily: font, fontWeight: weight, fontSize: fitLongestWord(clean, size, maxWidth, false), lineHeight: 1.1, color, textAlign: align, maxWidth, letterSpacing: '-0.01em', textWrap: 'balance' }}>
      {parseEmphasis(clean).map((seg, i) => (
        <span key={i} style={{ color: seg.emphasis ? emphasis : color }}>
          {seg.text}
        </span>
      ))}
    </p>
  );
};

/** White card with a coloured edge on the left and a soft shadow. */
const Card: React.FC<{ edge: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ edge, children, style }) => {
  const layout = useLayout();
  return (
    <div
      style={{
        background: '#FFFFFF',
        borderLeft: `${Math.round(layout.unit * 0.009)}px solid ${edge}`,
        borderRadius: layout.unit * 0.014,
        boxShadow: `0 ${layout.unit * 0.008}px ${layout.unit * 0.03}px rgba(17, 24, 39, 0.12), 0 0 0 1px rgba(17, 24, 39, 0.05)`,
        padding: `${layout.unit * 0.026}px ${layout.unit * 0.034}px`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** "Dépôt des candidatures : 05 → 24 déc. 2026" → label and value (a time such as 17:00 is not split). */
export const splitLabel = (item: string): { label: string; value: string } | undefined => {
  const m = /^(.{2,60}?)\s*(?::|—|–|\|)\s+(.+)$/.exec(item.trim());
  return m ? { label: m[1]!.trim(), value: m[2]!.trim() } : undefined;
};

const contentTop = (layout: Layout) => layout.height * (layout.isPortrait ? 0.19 : 0.2);

/** Label pill, heading and the short rule under it: the head of every information scene. */
const SceneHead: React.FC<{ scene: Scene; storyboard: Storyboard; showKicker?: boolean }> = ({ scene, storyboard, showKicker = true }) => {
  const layout = useLayout();
  const { theme } = storyboard;
  const rule = useAppear(14);
  // A narrow measure: headings break on two lines, like a poster's.
  const maxWidth = layout.isPortrait ? layout.width * 0.66 : layout.contentWidth * 0.55;
  return (
    <>
      {showKicker && scene.subheadline ? (
        <Appear delay={0}>
          <Pill text={scene.subheadline} background={theme.palette.accent} color={inkOn(theme.palette.accent)} size={layout.unit * 0.03} />
        </Appear>
      ) : null}
      {scene.headline ? (
        <Appear delay={5}>
          <Heading text={scene.headline} size={fitFontSize(scene.headline, layout, 0.088, 0.05, 18)} color={theme.palette.backgroundAlt} emphasis={theme.palette.accent} maxWidth={maxWidth} font={theme.headingFont} weight={theme.headingWeight} />
        </Appear>
      ) : null}
      <div style={{ width: layout.unit * 0.09 * rule, height: Math.max(4, layout.unit * 0.008), background: theme.palette.primary, borderRadius: 99 }} />
    </>
  );
};

/** Column of an information scene, left-aligned, between the top logo and the band. */
const Column: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const layout = useLayout();
  const { right } = bandEdge(layout);
  return (
    <div
      style={{
        position: 'absolute',
        top: contentTop(layout),
        left: layout.padX * 0.8,
        // Landscape: a column on the left, cards never run across the whole screen.
        right: layout.isPortrait ? layout.padX * 0.8 : layout.width * 0.36,
        maxHeight: right - contentTop(layout) - layout.unit * 0.02,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: layout.unit * 0.026,
      }}
    >
      {children}
    </div>
  );
};

/** When each item appears: on the word that says it, else spread over the scene. */
const useReveals = (scene: Scene, items: string[], spacing: (duration: number, count: number) => number): number[] => {
  const { durationInFrames } = useVideoConfig();
  const sync = React.useContext(VoiceSyncContext);
  return itemRevealFrames({ voiceover: scene.voiceover, durationInFrames }, sync.offset, items, Math.max(10, spacing(durationInFrames, items.length)));
};

/** Size of a list's text: smaller for long items and long lists. */
const listSize = (layout: Layout, items: string[], base = 0.037): number => {
  const longest = items.reduce((m, i) => Math.max(m, i.length), 0);
  return Math.round(layout.unit * Math.max(0.028, base * Math.min(1, Math.sqrt(42 / Math.max(42, longest)))) * (items.length > 6 ? 0.92 : 1));
};

const Tagline: React.FC<{ text: string; storyboard: Storyboard; delay: number }> = ({ text, storyboard, delay }) => {
  const layout = useLayout();
  if (!text) return null;
  return (
    <Appear delay={delay}>
      <p style={{ margin: 0, fontFamily: storyboard.theme.bodyFont, fontWeight: 600, fontSize: Math.round(layout.unit * 0.039), color: storyboard.theme.palette.accent, lineHeight: 1.3 }}>{text}</p>
    </Appear>
  );
};

// ---- Scenes ---------------------------------------------------------------------------

/** Heading and a highlight pill (short body) or a sentence. */
const FlatText: React.FC<SceneProps> = (props) => {
  const { scene, storyboard } = props;
  const layout = useLayout();
  // A customer photo placed on this scene is shown, not dropped.
  if (scene.media) return <FlatImage {...props} />;
  const { palette } = storyboard.theme;
  const short = scene.body.length > 0 && scene.body.length <= 32 && !/[.!?]$/.test(scene.body.trim());
  return (
    <FlatPage storyboard={storyboard}>
      <TopMark storyboard={storyboard} />
      <Column>
        <SceneHead scene={scene} storyboard={storyboard} />
        {short ? (
          <Appear delay={22}>
            <Pill text={scene.body} background={palette.secondary} color={inkOn(palette.secondary)} size={layout.unit * 0.034} uppercase={false} />
          </Appear>
        ) : (
          <Tagline text={scene.body} storyboard={storyboard} delay={22} />
        )}
      </Column>
    </FlatPage>
  );
};

/** Tagline, then a card listing the items with accent dots (optional card title: first item ending with ":"). */
const FlatBullets: React.FC<SceneProps> = ({ scene, storyboard }) => {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { theme } = storyboard;
  const all = scene.items.slice(0, 7);
  const titled = all.length > 1 && /:\s*$/.test(all[0]!);
  const title = titled ? all[0]!.replace(/\s*:\s*$/, '') : '';
  const items = titled ? all.slice(1) : all;
  const reveals = useReveals(scene, all, bulletSpacing);
  const itemReveals = titled ? reveals.slice(1) : reveals;
  const size = listSize(layout, items);
  // The card comes with its first line (the title, else the first item), never empty before it.
  const cardIn = reveals[0] ?? 30;
  return (
    <FlatPage storyboard={storyboard}>
      <TopMark storyboard={storyboard} />
      <Column>
        <SceneHead scene={scene} storyboard={storyboard} />
        <Tagline text={scene.body} storyboard={storyboard} delay={18} />
        {items.length ? (
          <Appear delay={cardIn - 4} from="left" style={{ width: '100%' }}>
            <Card edge={theme.palette.primary}>
              {title ? <div style={{ fontFamily: theme.headingFont, fontWeight: 800, fontSize: size * 1.15, color: theme.palette.primary, marginBottom: size * 0.5 }}>{title}</div> : null}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {items.map((item, i) => {
                  const p = spring({ frame: frame - itemReveals[i]!, fps, config: CALM });
                  // The card grows line by line: a line not yet said takes no room.
                  const grown = Math.min(1, Math.max(0, p));
                  return (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: size * 0.5,
                        maxHeight: grown * size * 4,
                        marginTop: i > 0 ? grown * size * 0.45 : 0,
                        overflow: 'hidden',
                        opacity: interpolate(p, [0, 0.6], [0, 1], { extrapolateRight: 'clamp' }),
                        transform: `translateX(${(1 - p) * -size}px)`,
                      }}
                    >
                      <span style={{ width: size * 0.36, height: size * 0.36, borderRadius: '50%', background: theme.palette.accent, flexShrink: 0, transform: `translateY(-${size * 0.08}px)` }} />
                      <span style={{ fontFamily: theme.bodyFont, fontWeight: 600, fontSize: size, color: theme.palette.text, lineHeight: 1.3 }}>{item}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </Appear>
        ) : null}
      </Column>
    </FlatPage>
  );
};

/** One card per item: "Label : value" as a small label over a big value (dates, key facts), else a name. */
const FlatSteps: React.FC<SceneProps> = ({ scene, storyboard }) => {
  const layout = useLayout();
  const { theme } = storyboard;
  const items = scene.items.slice(0, 5);
  const reveals = useReveals(scene, items, stepSpacing);
  const size = listSize(layout, items, items.length > 3 ? 0.034 : 0.038);
  return (
    <FlatPage storyboard={storyboard}>
      <TopMark storyboard={storyboard} />
      <Column>
        <SceneHead scene={scene} storyboard={storyboard} />
        <Tagline text={scene.body} storyboard={storyboard} delay={18} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: layout.unit * 0.022, width: '100%' }}>
          {items.map((item, i) => {
            const split = splitLabel(item);
            const edge = i % 2 ? theme.palette.accent : theme.palette.primary;
            return (
              <Appear key={i} delay={reveals[i]!} from="left">
                <Card edge={edge}>
                  {split ? (
                    <>
                      <div style={{ fontFamily: theme.bodyFont, fontWeight: 600, fontSize: size * 0.62, color: theme.palette.mutedText, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: size * 0.25 }}>{split.label}</div>
                      <div style={{ fontFamily: theme.headingFont, fontWeight: 900, fontSize: size * 1.25, color: i % 2 ? theme.palette.accent : theme.palette.primary, lineHeight: 1.15 }}>{split.value}</div>
                    </>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: size * 0.5 }}>
                      <span style={{ width: size * 0.36, height: size * 0.36, borderRadius: '50%', background: theme.palette.accent, flexShrink: 0, transform: `translateY(-${size * 0.08}px)` }} />
                      <span style={{ fontFamily: theme.bodyFont, fontWeight: 600, fontSize: size, color: theme.palette.text, lineHeight: 1.3 }}>{item}</span>
                    </div>
                  )}
                </Card>
              </Appear>
            );
          })}
        </div>
      </Column>
    </FlatPage>
  );
};

/** A key figure in a card. */
const FlatStat: React.FC<SceneProps> = ({ scene, storyboard }) => {
  const layout = useLayout();
  const { theme } = storyboard;
  return (
    <FlatPage storyboard={storyboard}>
      <TopMark storyboard={storyboard} />
      <Column>
        <SceneHead scene={scene} storyboard={storyboard} />
        {scene.stat ? (
          <Appear delay={20} from="left" style={{ width: '100%' }}>
            <Card edge={theme.palette.accent}>
              <div style={{ fontFamily: theme.headingFont, fontWeight: 900, fontSize: layout.unit * 0.13, color: theme.palette.primary, lineHeight: 1 }}>{scene.stat.value}</div>
              <div style={{ fontFamily: theme.bodyFont, fontWeight: 600, fontSize: layout.unit * 0.036, color: theme.palette.text, marginTop: layout.unit * 0.012 }}>{scene.stat.label}</div>
            </Card>
          </Appear>
        ) : null}
        <Tagline text={scene.body} storyboard={storyboard} delay={30} />
      </Column>
    </FlatPage>
  );
};

/** A testimonial in a card, its author under it. */
const FlatQuote: React.FC<SceneProps> = ({ scene, storyboard }) => {
  const layout = useLayout();
  const { theme } = storyboard;
  return (
    <FlatPage storyboard={storyboard}>
      <TopMark storyboard={storyboard} />
      <Column>
        <Appear delay={4} from="left" style={{ width: '100%' }}>
          <Card edge={theme.palette.accent}>
            <div style={{ fontFamily: theme.headingFont, fontWeight: 900, fontSize: layout.unit * 0.1, color: theme.palette.accent, lineHeight: 0.8 }}>“</div>
            <Heading text={scene.headline} size={fitFontSize(scene.headline, layout, 0.06, 0.04, 40)} color={theme.palette.text} emphasis={theme.palette.primary} maxWidth={layout.contentWidth * 0.9} font={theme.headingFont} weight={700} />
            {scene.subheadline ? <div style={{ fontFamily: theme.bodyFont, fontWeight: 600, fontSize: layout.unit * 0.03, color: theme.palette.primary, marginTop: layout.unit * 0.02 }}>— {scene.subheadline}</div> : null}
          </Card>
        </Appear>
      </Column>
    </FlatPage>
  );
};

/** Heading, caption and the picture (a customer photo) in a rounded frame. */
const FlatImage: React.FC<SceneProps> = ({ scene, storyboard }) => {
  const layout = useLayout();
  const { right } = bandEdge(layout);
  const media = scene.media ? [scene.media, ...(scene.shots ?? [])] : [];
  return (
    <FlatPage storyboard={storyboard}>
      <TopMark storyboard={storyboard} />
      <Column>
        <SceneHead scene={scene} storyboard={storyboard} />
        <Tagline text={scene.body} storyboard={storyboard} delay={18} />
        {media.length ? (
          <Appear delay={24} style={{ width: '100%' }}>
            <div style={{ position: 'relative', width: '100%', height: Math.max(layout.unit * 0.3, right - contentTop(layout) - layout.unit * 0.42), borderRadius: layout.unit * 0.02, overflow: 'hidden', boxShadow: `0 ${layout.unit * 0.01}px ${layout.unit * 0.04}px rgba(17,24,39,0.18)` }}>
              <MediaStack media={media} kenBurns={0.04} />
            </div>
          </Appear>
        ) : null}
      </Column>
    </FlatPage>
  );
};

/**
 * Closing statement on a deep shade of the brand colour, swept up from the band: the message with
 * its key words highlighted, a short line, then the buttons when the voice says them.
 */
const FlatCta: React.FC<SceneProps> = ({ scene, storyboard }) => {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const sync = React.useContext(VoiceSyncContext);
  const { theme } = storyboard;
  const { palette } = theme;
  const { width: W, height: H } = layout;
  const { left, right } = bandEdge(layout);
  const sweep = spring({ frame, fps, config: { damping: 200, stiffness: 90 } });
  const fill = interpolateColors(sweep, [0, 1], [palette.primary, palette.backgroundAlt]);
  const buttons = [scene.subheadline, ...scene.items.slice(0, 1)].filter(Boolean);
  const fallback = (k: number) => Math.round(durationInFrames * (0.35 + 0.15 * k));
  let previous = 18;
  const at = buttons.map((text, k) => {
    const said = spokenFrame(scene, sync.offset, text);
    const frameAt = Math.min(durationInFrames - 20, Math.max(previous + 8, said !== undefined ? said - 4 : fallback(k)));
    previous = frameAt;
    return frameAt;
  });
  const size = layout.unit * 0.04;
  const pulse = (start: number) => 1 + Math.sin(Math.max(0, frame - start - 12) / 7) * 0.025 * Math.min(1, Math.max(0, frame - start - 12) / 10);
  return (
    <AbsoluteFill style={{ backgroundColor: palette.background }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
        <polygon points={`0,${interpolate(sweep, [0, 1], [left, -H * 0.2])} ${W},${interpolate(sweep, [0, 1], [right, -H * 0.4])} ${W},${H} 0,${H}`} fill={fill} />
        <polygon points={`0,${H * 0.86} ${W},${H * 0.62} ${W},${H * 0.72} 0,${H * 0.96}`} fill={withAlpha(palette.primary, 0.55 * sweep)} />
      </svg>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', padding: `0 ${layout.padX}px`, paddingBottom: H * (layout.isPortrait ? 0.12 : 0.04), gap: layout.unit * 0.03 }}>
        <Appear delay={10}>
          <Heading text={scene.headline} size={fitFontSize(scene.headline, layout, 0.1, 0.055, 26)} color="#FFFFFF" emphasis={palette.secondary} align="center" maxWidth={layout.isPortrait ? layout.width * 0.74 : layout.contentWidth * 0.7} font={theme.headingFont} weight={theme.headingWeight} />
        </Appear>
        {scene.body ? (
          <Appear delay={20}>
            <p style={{ margin: 0, fontFamily: theme.bodyFont, fontWeight: 600, fontSize: Math.round(layout.unit * 0.04), color: 'rgba(255,255,255,0.88)', textAlign: 'center' }}>{scene.body}</p>
          </Appear>
        ) : null}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: layout.unit * 0.022, marginTop: layout.unit * 0.03 }}>
          {buttons.map((text, k) => (
            <Appear key={k} delay={at[k]!}>
              <div style={{ transform: `scale(${pulse(at[k]!)})` }}>
                <Pill text={text} background={k === 0 ? palette.accent : '#FFFFFF'} color={k === 0 ? inkOn(palette.accent) : palette.backgroundAlt} size={size} uppercase={false} />
              </div>
            </Appear>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const same = (a: string, b: string) => {
  const plain = (t: string) => t.normalize('NFD').replace(/[̀-ͯ*]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  return plain(a) !== '' && plain(a) === plain(b);
};

/**
 * Brand card. Opening (first scene): the logo large, the name, what it is, the motto pill and a short
 * line ("Depuis 1994"). Later (closing): the logo, the motto, a small label and the contact in large.
 */
const FlatTitle: React.FC<SceneProps> = ({ scene, storyboard, index }) => {
  const layout = useLayout();
  const { theme, brand } = storyboard;
  const { palette } = theme;
  const opening = index === 0;
  const logoHeight = layout.unit * (opening ? 0.25 : 0.2);
  // With a logo, a headline that only repeats the brand name is not written under it.
  const wordmark = !brand.logo ? scene.headline || brand.name || '' : '';
  const showHeadline = Boolean(scene.headline) && !(brand.logo && brand.name && same(scene.headline, brand.name)) && scene.headline !== wordmark;
  const pill = scene.subheadline ? <Pill text={scene.subheadline} background={palette.primary} color={palette.onPrimary} size={layout.unit * (opening ? 0.035 : 0.03)} /> : null;
  const mark = brand.logo ? (
    <Img src={resolveSrc(brand.logo)} style={{ height: logoHeight, maxWidth: layout.width * 0.78, objectFit: 'contain' }} />
  ) : wordmark ? (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: layout.unit * 0.012 }}>
      <Heading text={wordmark} size={fitFontSize(wordmark, layout, 0.16, 0.07, 10)} color={palette.primary} emphasis={palette.accent} align="center" maxWidth={layout.contentWidth} font={theme.headingFont} weight={900} />
      <div style={{ width: layout.unit * 0.42, height: layout.unit * 0.012, background: palette.accent, borderRadius: 99 }} />
    </div>
  ) : null;
  const top = layout.height * (layout.isPortrait ? (opening ? 0.29 : 0.26) : 0.12);
  return (
    <FlatPage storyboard={storyboard}>
      <div style={{ position: 'absolute', top, left: layout.padX, right: layout.padX, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: layout.unit * 0.03, textAlign: 'center' }}>
        {mark ? <Appear delay={0}>{mark}</Appear> : null}
        {opening ? (
          <>
            {showHeadline ? (
              <Appear delay={8}>
                <Heading text={scene.headline} size={fitFontSize(scene.headline, layout, 0.07, 0.045)} color={palette.primary} emphasis={palette.accent} align="center" maxWidth={layout.contentWidth} font={theme.headingFont} weight={theme.headingWeight} />
              </Appear>
            ) : null}
            {scene.body ? (
              <Appear delay={16}>
                <p style={{ margin: 0, fontFamily: theme.bodyFont, fontWeight: 600, fontSize: Math.round(layout.unit * 0.039), color: palette.mutedText, lineHeight: 1.3, maxWidth: layout.contentWidth * 0.95 }}>{scene.body}</p>
              </Appear>
            ) : null}
            {pill ? <Appear delay={26}>{pill}</Appear> : null}
            {scene.items[0] ? (
              <Appear delay={34}>
                <span style={{ fontFamily: theme.bodyFont, fontWeight: 600, fontSize: Math.round(layout.unit * 0.035), color: palette.accent }}>{scene.items[0]}</span>
              </Appear>
            ) : null}
          </>
        ) : (
          <>
            {pill ? <Appear delay={10}>{pill}</Appear> : null}
            {scene.body ? (
              <Appear delay={18}>
                <span style={{ fontFamily: theme.bodyFont, fontWeight: 600, fontSize: Math.round(layout.unit * 0.03), color: palette.mutedText }}>{scene.body}</span>
              </Appear>
            ) : null}
            {showHeadline ? (
              <Appear delay={24}>
                <Heading text={scene.headline} size={fitFontSize(scene.headline, layout, 0.075, 0.045, 16)} color={palette.accent} emphasis={palette.primary} align="center" maxWidth={layout.contentWidth} font={theme.headingFont} weight={theme.headingWeight} />
              </Appear>
            ) : null}
            {scene.items.slice(0, 2).map((line, k) => (
              <Appear key={k} delay={30 + k * 6}>
                <span style={{ fontFamily: theme.bodyFont, fontWeight: 600, fontSize: Math.round(layout.unit * 0.03), color: palette.text }}>{line}</span>
              </Appear>
            ))}
          </>
        )}
      </div>
    </FlatPage>
  );
};

export const FLAT_COMPONENTS: Record<Scene['kind'], React.FC<SceneProps>> = {
  title: FlatTitle,
  text: FlatText,
  bullets: FlatBullets,
  stat: FlatStat,
  image: FlatImage,
  quote: FlatQuote,
  steps: FlatSteps,
  cta: FlatCta,
};
