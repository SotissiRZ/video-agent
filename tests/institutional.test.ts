import { describe, expect, it } from 'vitest';
import { parsePrompt } from '../src/prompt/parser';
import { StoryboardSchema } from '../src/remotion/contract/storyboard';
import { getStyle } from '../src/remotion/contract/styles';
import { splitLabel } from '../src/remotion/scenes/FlatScenes';
import { applyAnimations } from '../src/storyboard/animations';
import { applyBrandColors } from '../src/storyboard/brand-colors';

describe('institutional (flat) style', () => {
  const style = getStyle('institutional');

  it('keeps a white page and turns the brand colours into band, labels and highlights', () => {
    const theme = applyBrandColors(style.theme, ['#0F6B3A', '#E11D2A', '#FCD116']);
    expect(theme.look).toBe('flat');
    expect(theme.palette.background).toBe('#FFFFFF');
    expect(theme.palette.primary).toBe('#0F6B3A');
    expect(theme.palette.accent).toBe('#E11D2A');
    expect(theme.palette.secondary).toBe('#FCD116');
  });

  it('uses a mid-light brand colour (orange) for labels when it is the only other one', () => {
    const theme = applyBrandColors(style.theme, ['#1E3A8A', '#F97316', '#FDE68A']);
    expect(theme.palette.primary).toBe('#1E3A8A');
    expect(theme.palette.accent).toBe('#F97316');
    expect(theme.palette.secondary).toBe('#FDE68A');
  });

  it('splits "Label : value" cards, never a time or a plain name', () => {
    expect(splitLabel('Dépôt des candidatures : 05 → 24 déc. 2026')).toEqual({ label: 'Dépôt des candidatures', value: '05 → 24 déc. 2026' });
    expect(splitLabel('Réunion à 17:00')).toBeUndefined();
    expect(splitLabel('Conseil de Suivi (CS)')).toBeUndefined();
  });

  it('is picked from the request and shows no stock pictures', () => {
    expect(parsePrompt('Vidéo institutionnelle pour l’appel à candidatures de notre association').styleHints[0]).toBe('institutional');
    expect(style.mediaCoverage).toBe('none');
  });

  it('keeps its calm cuts whatever the director asked', () => {
    const sb = StoryboardSchema.parse({
      meta: { title: 't', template: 'announcement', style: 'institutional' },
      format: { width: 1080, height: 1920, fps: 30, durationInFrames: 300 },
      theme: style.theme,
      scenes: [
        { id: 'a', kind: 'title', role: 'intro', durationInFrames: 150, headline: 'A', staging: { cut: 'whip' } },
        { id: 'b', kind: 'cta', role: 'cta', durationInFrames: 150, headline: 'B' },
      ],
    });
    expect(applyAnimations(sb, style).scenes[0]!.transitionOut.type).toBe('fade');
  });
});

describe('song styles', () => {
  it('describes Congolese rumba and zouk by their own sound, and what they are not', async () => {
    const { genreProfile } = await import('../src/providers/music/genres');
    const rumba = genreProfile('Rumba congolaise', 'Romantique');
    expect(rumba.positive[0]).toBe('Congolese rumba');
    expect(rumba.negative).toEqual(expect.arrayContaining(['Cuban rumba', 'salsa']));
    expect(rumba.finale?.join(' ')).toMatch(/sebene/);
    expect(genreProfile('Zouk', 'Romantique').positive.join(' ')).toMatch(/zouk love.*Antilles/);
    expect(genreProfile('Zouk', 'Joyeux et festif').positive.join(' ')).toMatch(/125 BPM/);
    expect(genreProfile('Afropop')).toEqual({ positive: ['Afropop music'], negative: [] });
  });

  it('asks the composer for the chosen voice, and for no other', async () => {
    const { vi } = await import('vitest');
    const { ElevenLabsSongProvider } = await import('../src/providers/music/elevenlabs-song');
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([1])));
    vi.stubGlobal('fetch', fetchMock);
    try {
      await new ElevenLabsSongProvider('k').generate({ lyrics: '[Verse]\nUne ligne\n[Chorus]\nUn refrain', style: 'Zouk', mood: 'Romantic and tender', vocal: 'female', durationSec: 60 });
      const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
      const chunk = body.composition_plan.chunks[0];
      expect(chunk.positive_styles).toContain('female lead vocalist');
      expect(chunk.negative_styles).toEqual(expect.arrayContaining(['male lead vocal', 'reggaeton']));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('sends the sebene on the last section and the styles to avoid on every section', async () => {
    const { compositionChunks } = await import('../src/providers/music/elevenlabs-song');
    const { genreProfile } = await import('../src/providers/music/genres');
    const genre = genreProfile('Rumba congolaise');
    const sections = [
      { name: 'Verse 1', lines: ['a', 'b'] },
      { name: 'Chorus', lines: ['c', 'd'] },
    ];
    const chunks = compositionChunks(sections, 90, genre.positive, undefined, genre);
    expect(chunks[0]!.positive_styles.join(' ')).not.toMatch(/sebene/);
    expect(chunks[1]!.positive_styles.join(' ')).toMatch(/sebene/);
    expect(chunks.every((c) => c.negative_styles.includes('Cuban rumba'))).toBe(true);
  });
});
