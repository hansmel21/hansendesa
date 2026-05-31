// ui.jsx — shared visual components.
// Reads window.theme (object) injected by App for colors. Avoids globals beyond that.

const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ── Theme context (passed down via prop or window.__theme). For simplicity we
// keep a module-level "currentTheme" that App updates and components read at
// render time. App also stamps CSS vars on root so child components can use
// them via var(--c-…).

function useTheme() {
  // Forced re-render hook tied to a "tick" the App bumps on tweak change.
  const [, setTick] = useState(0);
  useEffect(() => {
    const h = () => setTick((n) => n + 1);
    window.addEventListener('tweakchange', h);
    return () => window.removeEventListener('tweakchange', h);
  }, []);
  return window.__theme;
}

// ── Monogram chip ────────────────────────────────────────────────────────────
function Monogram({ code, size = 36, dim = false }) {
  const team = window.TOKENS.teams[code] || { code, color: '#666' };
  return (
    <div style={{
      width: size, height: size, borderRadius: Math.round(size * 0.28),
      background: dim ? 'transparent' : team.color,
      border: dim ? `1px solid ${team.color}` : 'none',
      color: dim ? team.color : '#0A0A0C',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: window.TOKENS.type.mono,
      fontWeight: 600, fontSize: Math.round(size * 0.36),
      letterSpacing: 0.2,
      flexShrink: 0,
    }}>{team.code}</div>
  );
}

// ── Pill (status) ────────────────────────────────────────────────────────────
function Pill({ children, tone = 'muted' }) {
  const t = useTheme();
  const tones = {
    accent:  { bg: t.accentSoft,  fg: t.accent },
    success: { bg: t.successSoft, fg: t.success },
    warn:    { bg: t.warnSoft,    fg: t.warn },
    danger:  { bg: t.dangerSoft,  fg: t.danger },
    muted:   { bg: t.bg3,         fg: t.text1 },
    solid:   { bg: t.text0,       fg: t.bg0 },
  };
  const c = tones[tone] || tones.muted;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      height: 22, padding: '0 8px', borderRadius: 999,
      background: c.bg, color: c.fg,
      fontFamily: window.TOKENS.type.sans, fontSize: 11,
      fontWeight: 600, letterSpacing: 0.2,
      textTransform: 'uppercase',
    }}>{children}</span>
  );
}

// ── Card / Section ───────────────────────────────────────────────────────────
function Card({ children, style = {}, onClick, padded = true }) {
  const t = useTheme();
  return (
    <div onClick={onClick} style={{
      background: t.bg1, borderRadius: 18,
      border: `1px solid ${t.line}`,
      padding: padded ? 16 : 0,
      cursor: onClick ? 'pointer' : 'default',
      ...style,
    }}>{children}</div>
  );
}

function SectionTitle({ children, action }) {
  const t = useTheme();
  return (
    <div style={{
      display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
      padding: '0 4px', marginBottom: 10,
    }}>
      <div style={{
        color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11,
        fontWeight: 500, letterSpacing: 0.8, textTransform: 'uppercase',
      }}>{children}</div>
      {action ? <div style={{ color: t.text1, fontSize: 12, fontWeight: 500 }}>{action}</div> : null}
    </div>
  );
}

// ── Buttons ──────────────────────────────────────────────────────────────────
function PrimaryButton({ label, sub, onClick, disabled, kind = 'accent' }) {
  const t = useTheme();
  const styles = {
    accent: { bg: t.accent,  fg: '#08080A' },
    solid:  { bg: t.text0,   fg: t.bg0 },
    ghost:  { bg: 'transparent', fg: t.text0, border: `1px solid ${t.lineStrong}` },
  };
  const s = styles[kind] || styles.accent;
  return (
    <button onClick={onClick} disabled={disabled} style={{
      width: '100%', minHeight: 52, padding: '12px 16px',
      background: disabled ? t.bg3 : s.bg, color: disabled ? t.text2 : s.fg,
      border: s.border || 'none',
      borderRadius: 14,
      fontFamily: window.TOKENS.type.sans, fontWeight: 600, fontSize: 16,
      letterSpacing: -0.1,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      cursor: disabled ? 'default' : 'pointer',
    }}>
      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
        <span>{label}</span>
        {sub ? <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.7, letterSpacing: 0.2, textTransform: 'uppercase' }}>{sub}</span> : null}
      </span>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M3 7h8m0 0l-3-3m3 3l-3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function GhostButton({ label, onClick, icon, compact = false }) {
  const t = useTheme();
  return (
    <button onClick={onClick} style={{
      background: 'transparent', color: t.text0,
      border: `1px solid ${t.lineStrong}`,
      borderRadius: compact ? 10 : 12,
      padding: compact ? '6px 10px' : '10px 14px',
      fontFamily: window.TOKENS.type.sans, fontWeight: 500, fontSize: compact ? 12 : 14,
      cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6,
    }}>{icon}{label}</button>
  );
}

// ── Screen chrome ────────────────────────────────────────────────────────────
// Custom top bar (back + title + actions). Pinned, sits below the iOS status bar.
function TopBar({ title, onBack, eyebrow, right }) {
  const t = useTheme();
  return (
    <div style={{
      paddingTop: 56, padding: '56px 20px 12px',
      display: 'flex', alignItems: 'center', gap: 12,
      background: t.bg0,
    }}>
      {onBack ? (
        <button onClick={onBack} style={{
          width: 36, height: 36, borderRadius: 10, marginLeft: -6,
          border: `1px solid ${t.line}`, background: t.bg1, color: t.text0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
        }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      ) : null}
      <div style={{ flex: 1, minWidth: 0 }}>
        {eyebrow ? <div style={{
          color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10,
          letterSpacing: 0.8, textTransform: 'uppercase', fontWeight: 500, marginBottom: 2,
        }}>{eyebrow}</div> : null}
        <div style={{
          color: t.text0, fontFamily: window.TOKENS.type.sans,
          fontSize: 20, fontWeight: 600, letterSpacing: -0.3,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{title}</div>
      </div>
      {right}
    </div>
  );
}

// ── Bottom tab bar ───────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { key: 'dashboard', label: 'Home',   icon: 'home'  },
  { key: 'team',      label: 'Squad',  icon: 'squad' },
  { key: 'week',      label: 'Week',   icon: 'week'  },
  { key: 'scout',     label: 'Scout',  icon: 'scout' },
  { key: 'league',    label: 'League', icon: 'league'},
];

function NavIcon({ name, color }) {
  const s = { stroke: color, strokeWidth: 1.6, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (name) {
    case 'home':
      return <svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 10l8-6 8 6v9a1 1 0 01-1 1h-4v-6H8v6H4a1 1 0 01-1-1v-9z" {...s}/></svg>;
    case 'squad':
      return <svg width="22" height="22" viewBox="0 0 22 22"><circle cx="8" cy="8" r="3" {...s}/><path d="M2 19c0-3 3-5 6-5s6 2 6 5" {...s}/><circle cx="16" cy="9" r="2.5" {...s}/><path d="M14 19c0-2 2-4 5-4" {...s}/></svg>;
    case 'week':
      return <svg width="22" height="22" viewBox="0 0 22 22"><rect x="3" y="5" width="16" height="14" rx="2" {...s}/><path d="M3 9h16M8 3v4M14 3v4" {...s}/></svg>;
    case 'scout':
      return <svg width="22" height="22" viewBox="0 0 22 22"><circle cx="10" cy="10" r="6" {...s}/><path d="M15 15l4 4" {...s}/></svg>;
    case 'league':
      return <svg width="22" height="22" viewBox="0 0 22 22"><path d="M5 4h12v4a6 6 0 01-12 0V4z" {...s}/><path d="M5 7H3v2a3 3 0 003 3M17 7h2v2a3 3 0 01-3 3M9 16h4M11 13v3M8 19h6" {...s}/></svg>;
    default: return null;
  }
}

function BottomNav({ active, onChange, showLabels = true }) {
  const t = useTheme();
  return (
    <div style={{
      position: 'absolute', left: 0, right: 0, bottom: 0,
      paddingBottom: 26, paddingTop: 8,
      background: `linear-gradient(to top, ${t.bg0} 60%, ${t.bg0}00)`,
      zIndex: 30,
    }}>
      <div style={{
        margin: '0 12px', height: 60,
        background: t.bg1, borderRadius: 22,
        border: `1px solid ${t.line}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 6px',
      }}>
        {NAV_ITEMS.map((it) => {
          const isActive = it.key === active;
          const color = isActive ? t.text0 : t.text2;
          return (
            <button key={it.key} onClick={() => onChange(it.key)} style={{
              flex: 1, height: 48,
              background: 'transparent', border: 'none', cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: 2, color, position: 'relative',
            }}>
              <NavIcon name={it.icon} color={color} />
              {showLabels ? (
                <span style={{
                  fontSize: 10, fontWeight: 600, letterSpacing: 0.1,
                  fontFamily: window.TOKENS.type.sans,
                }}>{it.label}</span>
              ) : null}
              {isActive ? (
                <span style={{
                  position: 'absolute', top: 4, width: 4, height: 4, borderRadius: 999,
                  background: t.accent,
                }}/>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Stat row helpers ─────────────────────────────────────────────────────────
function StatNum({ value, label, accent = false, size = 'md' }) {
  const t = useTheme();
  const sizes = { sm: 16, md: 22, lg: 30 };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{
        fontFamily: window.TOKENS.type.mono,
        fontSize: sizes[size], fontWeight: 500,
        color: accent ? t.accent : t.text0,
        letterSpacing: -0.5, lineHeight: 1,
      }}>{value}</div>
      {label ? <div style={{
        color: t.text2, fontFamily: window.TOKENS.type.mono,
        fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase', fontWeight: 500,
      }}>{label}</div> : null}
    </div>
  );
}

function KV({ label, value, mono = false }) {
  const t = useTheme();
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
      <span style={{ color: t.text1, fontSize: 13 }}>{label}</span>
      <span style={{
        color: t.text0, fontSize: 13, fontWeight: 500,
        fontFamily: mono ? window.TOKENS.type.mono : window.TOKENS.type.sans,
      }}>{value}</span>
    </div>
  );
}

// ── Form tile (clickable nav row) ────────────────────────────────────────────
function NavRow({ title, sub, status, statusTone, onClick, last = false }) {
  const t = useTheme();
  return (
    <div onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 4px', cursor: 'pointer',
      borderBottom: last ? 'none' : `1px solid ${t.line}`,
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ color: t.text0, fontSize: 15, fontWeight: 500, lineHeight: 1.25 }}>{title}</div>
        {sub ? <div style={{ color: t.text2, fontSize: 12, marginTop: 2 }}>{sub}</div> : null}
      </div>
      {status ? <Pill tone={statusTone}>{status}</Pill> : null}
      <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
        <path d="M1 1l6 6-6 6" stroke={t.text3} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>
  );
}

// ── Progress bar ─────────────────────────────────────────────────────────────
function Bar({ value, max = 100, color, height = 4 }) {
  const t = useTheme();
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ width: '100%', height, background: t.bg3, borderRadius: 999, overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color || t.accent, borderRadius: 999 }}/>
    </div>
  );
}

// ── Form badge (W/L pellets) ─────────────────────────────────────────────────
function FormDots({ form }) {
  const t = useTheme();
  if (!form) return null;
  return (
    <div style={{ display: 'inline-flex', gap: 3 }}>
      {form.split('').map((r, i) => (
        <span key={i} style={{
          width: 14, height: 14, borderRadius: 4,
          background: r === 'W' ? t.successSoft : t.dangerSoft,
          color: r === 'W' ? t.success : t.danger,
          fontFamily: window.TOKENS.type.mono, fontWeight: 600,
          fontSize: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        }}>{r}</span>
      ))}
    </div>
  );
}

Object.assign(window, {
  useTheme, Monogram, Pill, Card, SectionTitle,
  PrimaryButton, GhostButton, TopBar, BottomNav, NAV_ITEMS,
  StatNum, KV, NavRow, Bar, FormDots,
});
