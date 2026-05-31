// screens-misc.jsx — Game History, Schedule, Weekly Roundup, Development Preview, Scheduled Game

// ─────────────────────────────────────────────────────────────
// Game History — every completed game
// ─────────────────────────────────────────────────────────────
function GameHistoryScreen({ nav }) {
  const t = useTheme();
  const me = window.DATA.career.team;
  const completed = window.DATA.schedule.filter((g) => g.result);
  const upcoming = window.DATA.schedule.filter((g) => !g.result);

  // Computed running record
  const recordAfter = (idx) => {
    let w = 0, l = 0;
    for (let i = 0; i <= idx; i++) {
      if (completed[i].result === 'W') w++;
      else l++;
    }
    return `${w}–${l}`;
  };

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Game History" eyebrow={`Season ${window.DATA.career.season}`} onBack={() => nav.go('dashboard')}/>

      {/* Summary strip */}
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <SummaryBlock label="Played" value={completed.length}/>
            <SummaryBlock label="Wins" value={completed.filter((g) => g.result === 'W').length} tone="success"/>
            <SummaryBlock label="Losses" value={completed.filter((g) => g.result === 'L').length} tone="danger"/>
          </div>
        </Card>
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Completed</SectionTitle>
        <Card padded={false}>
          {completed.map((g, i) => {
            const opp = window.TOKENS.teams[g.opp];
            const win = g.result === 'W';
            return (
              <div key={g.wk} onClick={() => nav.go('recap')} style={{
                display: 'grid', gridTemplateColumns: '34px 28px 1fr auto 56px 18px',
                alignItems: 'center', gap: 10,
                padding: '12px 14px', cursor: 'pointer',
                borderBottom: i === completed.length - 1 ? 'none' : `1px solid ${t.line}`,
              }}>
                <span style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11, letterSpacing: 0.3 }}>WK {g.wk}</span>
                <Monogram code={g.opp} size={26}/>
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: t.text0, fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {g.home ? 'vs' : '@'} {opp.name}
                  </div>
                  <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10, letterSpacing: 0.3 }}>{recordAfter(i)}</div>
                </div>
                <span style={{
                  width: 22, height: 22, borderRadius: 6,
                  background: win ? t.successSoft : t.dangerSoft,
                  color: win ? t.success : t.danger,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: window.TOKENS.type.mono, fontWeight: 600, fontSize: 11,
                }}>{g.result}</span>
                <span style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 13, textAlign: 'right' }}>{g.score}</span>
                <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
                  <path d="M1 1l6 6-6 6" stroke={t.text3} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            );
          })}
        </Card>
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Upcoming</SectionTitle>
        <Card padded={false}>
          {upcoming.map((g, i) => {
            const opp = window.TOKENS.teams[g.opp];
            return (
              <div key={g.wk} style={{
                display: 'grid', gridTemplateColumns: '34px 28px 1fr auto',
                alignItems: 'center', gap: 10,
                padding: '12px 14px',
                borderBottom: i === upcoming.length - 1 ? 'none' : `1px solid ${t.line}`,
              }}>
                <span style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11, letterSpacing: 0.3 }}>WK {g.wk}</span>
                <Monogram code={g.opp} size={26} dim={g.wk !== window.DATA.career.week}/>
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: t.text0, fontSize: 13, fontWeight: 500 }}>
                    {g.home ? 'vs' : '@'} {opp.name}
                  </div>
                  <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10 }}>{g.home ? 'Home' : 'Away'} · OVR {opp.ovr}</div>
                </div>
                {g.wk === window.DATA.career.week ? <Pill tone="accent">Next</Pill> : <span style={{ color: t.text3, fontSize: 11 }}>—</span>}
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}

function SummaryBlock({ label, value, tone }) {
  const t = useTheme();
  const color = tone === 'success' ? t.success : tone === 'danger' ? t.danger : t.text0;
  return (
    <div style={{ padding: 16, textAlign: 'center', borderRight: `1px solid ${t.line}` }}>
      <div style={{ color, fontFamily: window.TOKENS.type.mono, fontSize: 22, fontWeight: 500, letterSpacing: -0.5 }}>{value}</div>
      <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 4 }}>{label}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Schedule — full season grid
// ─────────────────────────────────────────────────────────────
function ScheduleScreen({ nav }) {
  const t = useTheme();
  // Extend the base schedule with synthetic future weeks
  const base = window.DATA.schedule;
  const opps = ['VAL','MAD','BAR','BAS','UNI','ZAR','GIR','MUR','BIL','GCA','OBR','JOV','TEN'];
  const all = [...base];
  for (let wk = base.length + 1; wk <= 22; wk++) {
    all.push({ wk, opp: opps[(wk * 3) % opps.length], home: wk % 2 === 0, result: null });
  }
  const currentWeek = window.DATA.career.week;

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Schedule" eyebrow={`22 games · Season ${window.DATA.career.season}`} onBack={() => nav.go('league')}/>

      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false}>
          {all.map((g, i) => {
            const opp = window.TOKENS.teams[g.opp];
            const isPast = !!g.result;
            const isNow = g.wk === currentWeek;
            const win = g.result === 'W';
            return (
              <div key={g.wk} style={{
                display: 'grid', gridTemplateColumns: '34px 28px 1fr auto auto',
                gap: 10, alignItems: 'center',
                padding: '12px 14px',
                background: isNow ? t.accentSoft : 'transparent',
                borderBottom: i === all.length - 1 ? 'none' : `1px solid ${t.line}`,
                opacity: isPast ? 0.85 : 1,
              }}>
                <span style={{ color: isNow ? t.accent : t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11, letterSpacing: 0.4 }}>WK {g.wk}</span>
                <Monogram code={g.opp} size={24} dim={!isPast && !isNow}/>
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: t.text0, fontSize: 13, fontWeight: isNow ? 600 : 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {g.home ? 'vs' : '@'} {opp.name}
                  </div>
                </div>
                {isPast ? (
                  <span style={{
                    width: 20, height: 20, borderRadius: 6,
                    background: win ? t.successSoft : t.dangerSoft,
                    color: win ? t.success : t.danger,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: window.TOKENS.type.mono, fontWeight: 600, fontSize: 10,
                  }}>{g.result}</span>
                ) : isNow ? <Pill tone="accent">Now</Pill> : <span style={{ color: t.text3, fontSize: 10 }}>—</span>}
                <span style={{ color: t.text1, fontFamily: window.TOKENS.type.mono, fontSize: 12, minWidth: 50, textAlign: 'right' }}>{g.score || `OVR ${opp.ovr}`}</span>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Weekly Roundup — last week's league-wide news
// ─────────────────────────────────────────────────────────────
function WeeklyRoundupScreen({ nav }) {
  const t = useTheme();
  // Synthesize a round of results for week 3.
  const results = [
    { home: 'GRA', away: 'MUR', hs: 82, as: 76 },
    { home: 'MAD', away: 'OBR', hs: 98, as: 65 },
    { home: 'BAR', away: 'BIL', hs: 88, as: 78 },
    { home: 'GIR', away: 'JOV', hs: 71, as: 79 },
    { home: 'UNI', away: 'GCA', hs: 81, as: 79 },
    { home: 'TEN', away: 'ZAR', hs: 84, as: 70 },
    { home: 'BAS', away: 'VAL', hs: 88, as: 91 },
  ];

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Week 3 Roundup" eyebrow="Spanish Pro · League-wide" onBack={() => nav.go('league')}/>

      {/* Headline cards */}
      <div style={{ padding: '0 20px 0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <HeadlineCard label="Biggest Win"   line="Madrid +33"      sub="vs Obradoiro" tone="success"/>
        <HeadlineCard label="Closest Game"  line="Málaga +2"       sub="vs Canarias"  tone="warn"/>
        <HeadlineCard label="Upset"         line="Bilbao @ Val"    sub="91–88 visitor" tone="danger"/>
        <HeadlineCard label="Top Scoring"   line="Madrid 98 pts"   sub="98–65 win"     tone="accent"/>
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>All Results</SectionTitle>
        <Card padded={false}>
          {results.map((r, i) => {
            const homeWin = r.hs > r.as;
            const home = window.TOKENS.teams[r.home];
            const away = window.TOKENS.teams[r.away];
            return (
              <div key={i} style={{
                display: 'grid', gridTemplateColumns: '1fr 30px 30px 1fr',
                padding: '10px 14px', alignItems: 'center', gap: 8,
                borderBottom: i === results.length - 1 ? 'none' : `1px solid ${t.line}`,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                  <span style={{ color: homeWin ? t.text0 : t.text1, fontSize: 12, fontWeight: homeWin ? 600 : 500 }}>{home.name}</span>
                  <Monogram code={r.home} size={22}/>
                </div>
                <span style={{ color: homeWin ? t.text0 : t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 14, textAlign: 'center' }}>{r.hs}</span>
                <span style={{ color: !homeWin ? t.text0 : t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 14, textAlign: 'center' }}>{r.as}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Monogram code={r.away} size={22}/>
                  <span style={{ color: !homeWin ? t.text0 : t.text1, fontSize: 12, fontWeight: !homeWin ? 600 : 500 }}>{away.name}</span>
                </div>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}

function HeadlineCard({ label, line, sub, tone }) {
  const t = useTheme();
  const toneColor = { success: t.success, warn: t.warn, danger: t.danger, accent: t.accent }[tone] || t.text0;
  return (
    <div style={{
      background: t.bg1, border: `1px solid ${t.line}`,
      borderRadius: 14, padding: 14,
    }}>
      <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ color: toneColor, fontSize: 16, fontWeight: 600, marginTop: 6, letterSpacing: -0.3 }}>{line}</div>
      <div style={{ color: t.text2, fontSize: 11, marginTop: 2 }}>{sub}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Development Preview — who's growing / peaking / fading
// ─────────────────────────────────────────────────────────────
function DevelopmentScreen({ nav }) {
  const t = useTheme();
  const r = window.DATA.roster;
  const growing  = r.filter((p) => p.age <= 22 && (p.pot - p.ovr) >= 6);
  const nearPeak = r.filter((p) => (p.pot - p.ovr) <= 3 && p.age >= 24 && p.age <= 28);
  const fading   = r.filter((p) => p.age >= 30);
  const roles    = r.filter((p) => (p.pot - p.ovr) >= 2 && (p.pot - p.ovr) < 6 && p.age >= 23 && p.age <= 29);

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Development" eyebrow="Outlook · Next 12 weeks" onBack={() => nav.go('team:roster')}/>

      {/* Environment */}
      <div style={{ padding: '0 20px 0' }}>
        <Card>
          <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8 }}>Environment</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <EnvStat label="Coach effect"   value="+2" desc="Tactician bonus" tone="success"/>
            <EnvStat label="Minutes"        value="OK"  desc="Spread evenly" />
            <EnvStat label="Scheme fit"     value="Good" desc="Motion · IQ +" tone="success"/>
            <EnvStat label="Locker mood"    value="Hot"  desc="Recent win streak" tone="accent"/>
          </div>
        </Card>
      </div>

      {/* Sections */}
      <DevSection title="Growth Candidates" players={growing} accent/>
      <DevSection title="Role Players"     players={roles}/>
      <DevSection title="Near Peak"        players={nearPeak} mute/>
      <DevSection title="Veterans · Risk of Decline" players={fading} mute tone="warn"/>
    </div>
  );
}

function EnvStat({ label, value, desc, tone }) {
  const t = useTheme();
  const color = tone === 'success' ? t.success : tone === 'accent' ? t.accent : t.text0;
  return (
    <div style={{ background: t.bg2, border: `1px solid ${t.line}`, borderRadius: 12, padding: 12 }}>
      <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10, letterSpacing: 0.4, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
        <span style={{ color, fontFamily: window.TOKENS.type.mono, fontSize: 16, fontWeight: 500 }}>{value}</span>
        <span style={{ color: t.text1, fontSize: 11 }}>{desc}</span>
      </div>
    </div>
  );
}

function DevSection({ title, players, accent, mute, tone }) {
  const t = useTheme();
  if (!players.length) return null;
  return (
    <div style={{ padding: '18px 20px 0' }}>
      <SectionTitle>{title} · {players.length}</SectionTitle>
      <Card padded={false}>
        {players.map((p, i) => (
          <DevRow key={p.id} p={p} accent={accent} mute={mute} tone={tone} last={i === players.length - 1}/>
        ))}
      </Card>
    </div>
  );
}

function DevRow({ p, accent, mute, tone, last }) {
  const t = useTheme();
  const gap = p.pot - p.ovr;
  const deltaColor = tone === 'warn' ? t.warn : accent ? t.accent : mute ? t.text2 : t.text1;
  const delta = tone === 'warn' ? '−1 OVR likely' : accent ? `+${Math.min(4, gap)} OVR projected` : mute ? 'Stable' : `+${Math.min(2, gap)} OVR likely`;
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '26px 1fr auto auto',
      alignItems: 'center', gap: 10,
      padding: '12px 14px',
      borderBottom: last ? 'none' : `1px solid ${t.line}`,
    }}>
      <span style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10, letterSpacing: 0.3, fontWeight: 600 }}>{p.pos}</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ color: t.text0, fontSize: 14, fontWeight: 500 }}>{p.name}</div>
        <div style={{ color: deltaColor, fontSize: 11, fontFamily: window.TOKENS.type.mono, marginTop: 2 }}>{delta}</div>
      </div>
      <span style={{ color: t.text1, fontFamily: window.TOKENS.type.mono, fontSize: 12 }}>Age {p.age}</span>
      <span style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 14, fontWeight: 500, minWidth: 52, textAlign: 'right' }}>
        {p.ovr}<span style={{ color: t.text2 }}>→{p.pot}</span>
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Scheduled Game — deep opponent preview from Week tab
// ─────────────────────────────────────────────────────────────
function ScheduledGameScreen({ nav }) {
  const t = useTheme();
  const game = window.DATA.schedule.find((g) => !g.result);
  const opp = window.TOKENS.teams[game.opp];
  const us = window.TOKENS.teams[window.DATA.career.team];

  return (
    <div style={{ paddingBottom: 120 }}>
      <TopBar title="Scheduled Game" eyebrow={`Week ${window.DATA.career.week}`} onBack={() => nav.go('week')}/>

      {/* Big matchup */}
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', padding: '22px 18px' }}>
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <Monogram code={us.code} size={56}/>
              <div style={{ color: t.text0, fontSize: 14, fontWeight: 600 }}>{us.name}</div>
              <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11 }}>OVR {us.ovr}</div>
            </div>
            <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase' }}>vs</div>
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <Monogram code={opp.code} size={56}/>
              <div style={{ color: t.text0, fontSize: 14, fontWeight: 600 }}>{opp.name}</div>
              <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11 }}>OVR {opp.ovr}</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Their starters */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Their Starters</SectionTitle>
        <Card padded={false}>
          {[
            { pos: 'PG', name: 'Aleix Mas',      ovr: 76, role: 'Creator' },
            { pos: 'SG', name: 'Joan Pujadas',   ovr: 72, role: 'Shooter' },
            { pos: 'SF', name: 'Bryce Stillman', ovr: 74, role: '3&D' },
            { pos: 'PF', name: 'Iker Otxoa',     ovr: 75, role: 'Stretch' },
            { pos: 'C',  name: 'Andrei Kalnins', ovr: 78, role: 'Anchor' },
          ].map((p, i, arr) => (
            <div key={p.name} style={{
              display: 'grid', gridTemplateColumns: '28px 1fr auto auto',
              padding: '10px 14px', alignItems: 'center', gap: 10,
              borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${t.line}`,
            }}>
              <span style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11, fontWeight: 600 }}>{p.pos}</span>
              <span style={{ color: t.text0, fontSize: 13, fontWeight: 500 }}>{p.name}</span>
              <span style={{ color: t.text1, fontSize: 11 }}>{p.role}</span>
              <span style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 13, minWidth: 28, textAlign: 'right' }}>{p.ovr}</span>
            </div>
          ))}
        </Card>
      </div>

      {/* Tendencies */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Tendencies</SectionTitle>
        <Card>
          <KV label="Offense"   value="P&R · Drop coverage" mono/>
          <KV label="Pace"      value="Slow (94.2)" mono/>
          <KV label="3PA rate"  value="38%" mono/>
          <KV label="Strength"  value="Rim protection" mono/>
          <KV label="Weakness" value="Bench scoring" mono/>
        </Card>
      </div>

      <div style={{ padding: '20px 20px 0' }}>
        <PrimaryButton label="Open Game Plan" onClick={() => nav.go('prepare')}/>
      </div>
    </div>
  );
}

Object.assign(window, {
  GameHistoryScreen, ScheduleScreen, WeeklyRoundupScreen, DevelopmentScreen, ScheduledGameScreen,
});
