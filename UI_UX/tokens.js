// Design tokens — Endesa basketball sim
// Single source of truth for color, type and spacing.
// Exposed on window as TOKENS. Theme can flip via window.__theme.

(function () {
  const palette = {
    dark: {
      bg0: '#08080A',
      bg1: '#101013',
      bg2: '#16161A',
      bg3: '#1D1D22',
      line: 'rgba(255,255,255,0.07)',
      lineStrong: 'rgba(255,255,255,0.12)',
      text0: '#F5F5F7',
      text1: 'rgba(245,245,247,0.66)',
      text2: 'rgba(245,245,247,0.40)',
      text3: 'rgba(245,245,247,0.26)',
      // accents
      accent: '#E76A33',         // court clay (default)
      accentSoft: 'rgba(231,106,51,0.14)',
      success: '#5BB389',
      successSoft: 'rgba(91,179,137,0.14)',
      warn: '#E8B14F',
      warnSoft: 'rgba(232,177,79,0.14)',
      danger: '#E26060',
      dangerSoft: 'rgba(226,96,96,0.14)',
      court: '#E76A33',
    },
    light: {
      bg0: '#F4F4F2',
      bg1: '#FFFFFF',
      bg2: '#FAFAF8',
      bg3: '#EFEFEC',
      line: 'rgba(0,0,0,0.07)',
      lineStrong: 'rgba(0,0,0,0.14)',
      text0: '#0B0B0E',
      text1: 'rgba(11,11,14,0.64)',
      text2: 'rgba(11,11,14,0.40)',
      text3: 'rgba(11,11,14,0.24)',
      accent: '#C0552A',
      accentSoft: 'rgba(192,85,42,0.10)',
      success: '#3F8F66',
      successSoft: 'rgba(63,143,102,0.10)',
      warn: '#B98A2A',
      warnSoft: 'rgba(185,138,42,0.10)',
      danger: '#B84545',
      dangerSoft: 'rgba(184,69,69,0.10)',
      court: '#C0552A',
    },
  };

  // Accent options offered through tweaks (applied to either theme).
  const accents = {
    clay:    { dark: '#E76A33', light: '#C0552A', label: 'Clay' },
    cobalt:  { dark: '#5C8CE6', light: '#2E5DC2', label: 'Cobalt' },
    olive:   { dark: '#9BB66B', light: '#5C7A2E', label: 'Olive' },
    plum:    { dark: '#C77CC2', light: '#7A4C8C', label: 'Plum' },
  };

  // Generic team table — fictional clubs labeled by city. No real crests/marks.
  const teams = {
    GRA: { code: 'GRA', name: 'Granada',   color: '#E76A33', ovr: 78, form: 'WLW' },
    JOV: { code: 'JOV', name: 'Joventut',  color: '#6BA56B', ovr: 74, form: 'WWL' },
    VAL: { code: 'VAL', name: 'Valencia',  color: '#D26B6B', ovr: 82, form: 'WWW' },
    MUR: { code: 'MUR', name: 'Murcia',    color: '#C28A4E', ovr: 73, form: 'LWL' },
    GIR: { code: 'GIR', name: 'Girona',    color: '#7C6BD2', ovr: 70, form: 'LLW' },
    BAS: { code: 'BAS', name: 'Bilbao',    color: '#4FAE8F', ovr: 76, form: 'WLL' },
    MAD: { code: 'MAD', name: 'Madrid',    color: '#D8D8DC', ovr: 88, form: 'WWW' },
    BAR: { code: 'BAR', name: 'Barcelona', color: '#5F7AD9', ovr: 86, form: 'WWL' },
    UNI: { code: 'UNI', name: 'Málaga',    color: '#3F84D7', ovr: 81, form: 'WLW' },
    TEN: { code: 'TEN', name: 'Tenerife',  color: '#D8A65C', ovr: 79, form: 'WWW' },
    GCA: { code: 'GCA', name: 'Canarias',  color: '#E0A85C', ovr: 75, form: 'LWW' },
    OBR: { code: 'OBR', name: 'Obradoiro', color: '#8FAE4F', ovr: 68, form: 'LLL' },
    ZAR: { code: 'ZAR', name: 'Zaragoza',  color: '#B85B7E', ovr: 71, form: 'LWL' },
    BIL: { code: 'BIL', name: 'Bizkaia',   color: '#6FB0C4', ovr: 69, form: 'WLL' },
  };

  const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 32, 8: 40, 9: 48 };
  const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };

  const type = {
    sans: '"Geist", -apple-system, system-ui, sans-serif',
    mono: '"Geist Mono", "JetBrains Mono", ui-monospace, monospace',
  };

  window.TOKENS = { palette, accents, teams, space, radius, type };
})();
