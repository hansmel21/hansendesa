// screens-main.jsx — Main Menu + Career Dashboard

// ─────────────────────────────────────────────────────────────
// Main Menu — very minimal, Apple-restraint feel
// ─────────────────────────────────────────────────────────────
function MainMenuScreen({ nav }) {
  const t = useTheme();
  const hasSave = true;

  // Faint "court" background — two diagonal lines + center circle. Static SVG.
  return (
    <div style={{
      position: 'relative', width: '100%', height: '100%',
      background: t.bg0,
      display: 'flex', flexDirection: 'column',
      padding: '0 24px',
    }}>
      {/* Decorative court lines, top half */}
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice" style={{
        position: 'absolute', top: 60, left: 0, right: 0, height: 320,
        opacity: 0.25, pointerEvents: 'none',
      }}>
        <defs>
          <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.accent} stopOpacity="0.5"/>
            <stop offset="100%" stopColor={t.accent} stopOpacity="0"/>
          </linearGradient>
        </defs>
        <rect x="40" y="20" width="320" height="260" fill="none" stroke={t.accent} strokeWidth="1" strokeOpacity="0.35"/>
        <line x1="40" y1="150" x2="360" y2="150" stroke="url(#fade)" strokeWidth="1"/>
        <circle cx="200" cy="150" r="48" fill="none" stroke={t.accent} strokeWidth="1" strokeOpacity="0.35"/>
        <rect x="120" y="20" width="160" height="80" fill="none" stroke={t.accent} strokeWidth="1" strokeOpacity="0.2"/>
        <rect x="120" y="200" width="160" height="80" fill="none" stroke={t.accent} strokeWidth="1" strokeOpacity="0.2"/>
      </svg>

      {/* Wordmark */}
      <div style={{
        marginTop: 110, position: 'relative', zIndex: 1,
        display: 'flex', flexDirection: 'column', gap: 8,
      }}>
        <div style={{
          color: t.text2, fontFamily: window.TOKENS.type.mono,
          fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', fontWeight: 500,
        }}>S1 · Spanish Pro Basketball</div>
        <div style={{
          color: t.text0, fontFamily: window.TOKENS.type.sans,
          fontSize: 44, fontWeight: 700, letterSpacing: -1.8, lineHeight: 1,
        }}>Endesa<span style={{ color: t.accent }}>.</span></div>
        <div style={{ color: t.text1, fontSize: 14, marginTop: 2, maxWidth: 260, lineHeight: 1.4 }}>
          A career simulation. Coach a club, scout a region, build a dynasty.
        </div>
      </div>

      {/* Menu */}
      <div style={{
        marginTop: 'auto', marginBottom: 56,
        display: 'flex', flexDirection: 'column', gap: 14,
        position: 'relative', zIndex: 1,
      }}>
        {hasSave ? (
          <PrimaryButton
            label="Continue Career"
            sub={`Season ${window.DATA.career.season} · Week ${window.DATA.career.week} · Granada`}
            onClick={() => nav.go('dashboard')}
          />
        ) : null}
        <MenuItem label="New Career"     sub="Create a coach, pick a scheme, sign with a club" onClick={() => nav.go('new-career')}/>
        <MenuItem label="Load Career"    sub="Browse save slots"                                onClick={() => nav.go('saves')}/>
        <MenuItem label="Settings"       sub="Speed · difficulty · UI"                          onClick={() => nav.go('settings')}/>
        <div style={{ height: 4 }}/>
        <button onClick={() => {}} style={{
          background: 'transparent', border: 'none', cursor: 'pointer',
          color: t.text2, fontSize: 12, fontFamily: window.TOKENS.type.mono,
          letterSpacing: 0.6, textTransform: 'uppercase', padding: 4,
        }}>Legacy Prototype ↗</button>
      </div>
    </div>
  );
}

function MenuItem({ label, sub, onClick }) {
  const t = useTheme();
  return (
    <button onClick={onClick} style={{
      width: '100%', padding: '14px 18px',
      background: t.bg1, border: `1px solid ${t.line}`,
      borderRadius: 14, cursor: 'pointer', textAlign: 'left',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ color: t.text0, fontSize: 15, fontWeight: 500 }}>{label}</span>
        <span style={{ color: t.text2, fontSize: 11 }}>{sub}</span>
      </div>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M3 7h8m0 0l-3-3m3 3l-3 3" stroke={t.text2} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// Career Dashboard
// ─────────────────────────────────────────────────────────────
function DashboardScreen({ nav }) {
  const t = useTheme();
  const { career, teams } = { career: window.DATA.career, teams: window.TOKENS.teams };
  const myTeam = teams[career.team];
  const nextGame = window.DATA.schedule.find((g) => !g.result);
  const opp = teams[nextGame.opp];
  const myRank = window.DATA.leagueTable.findIndex((r) => r.team === career.team) + 1;
  const myRecord = window.DATA.leagueTable.find((r) => r.team === career.team);
  const lastResult = [...window.DATA.schedule].reverse().find((g) => g.result);

  // Choose CTA based on weekly state
  const rotationReady = true;
  const planReady = false;
  let cta = 'Set Rotation';
  if (rotationReady && !planReady) cta = 'Prepare Game';
  if (rotationReady && planReady) cta = 'Simulate Game';

  return (
    <div style={{ paddingBottom: 110 }}>
      {/* Header */}
      <div style={{ padding: '54px 20px 4px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <Monogram code={career.team} size={42}/>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: t.text0, fontSize: 18, fontWeight: 600, letterSpacing: -0.3 }}>{myTeam.name}</div>
          <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: 2 }}>
            Coach {career.coach.split(' ').slice(-1)[0]} · S{career.season} · Wk {career.week}
          </div>
        </div>
        <button style={{
          width: 36, height: 36, borderRadius: 10,
          border: `1px solid ${t.line}`, background: t.bg1, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="3" cy="7" r="1.2" fill={t.text1}/>
            <circle cx="7" cy="7" r="1.2" fill={t.text1}/>
            <circle cx="11" cy="7" r="1.2" fill={t.text1}/>
          </svg>
        </button>
      </div>

      {/* Quick context strip */}
      <div style={{ padding: '14px 20px 0', display: 'flex', gap: 8 }}>
        <ContextStat value={`${myRecord.w}–${myRecord.l}`} label="Record"/>
        <ContextStat value={`${myRank}${ordinal(myRank)}`} label="Standing"/>
        <ContextStat value={career.jobSecurity} label="Job"/>
      </div>

      {/* Next Game — hero */}
      <div style={{ padding: '16px 20px 0' }}>
        <SectionTitle action={<span onClick={() => nav.go('week')} style={{ cursor: 'pointer' }}>Weekly Hub →</span>}>Next Game · Week {career.week}</SectionTitle>
        <Card padded={false} style={{ overflow: 'hidden' }}>
          {/* Scoreboard row */}
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center',
            padding: '20px 18px 16px', gap: 8,
          }}>
            <ScoreSide team={myTeam} label="Home"/>
            <div style={{
              fontFamily: window.TOKENS.type.mono,
              color: t.text2, fontSize: 11, fontWeight: 500,
              letterSpacing: 1.4, textTransform: 'uppercase',
              alignSelf: 'center', textAlign: 'center', padding: '0 4px',
            }}>vs</div>
            <ScoreSide team={opp} label={`OVR ${opp.ovr}`} right/>
          </div>

          {/* Status row */}
          <div style={{
            display: 'flex', gap: 8, padding: '0 18px 14px',
            borderBottom: `1px solid ${t.line}`,
          }}>
            <Pill tone="success">Rotation Ready</Pill>
            <Pill tone="warn">Plan: Not Set</Pill>
          </div>

          {/* CTA */}
          <div style={{ padding: 14 }}>
            <PrimaryButton
              label={cta}
              sub={cta === 'Prepare Game' ? 'Pick scheme · matchup · focus' : ''}
              onClick={() => nav.go('prepare')}
            />
          </div>
        </Card>
      </div>

      {/* Top performers */}
      <div style={{ padding: '20px 20px 0' }}>
        <SectionTitle action={<span onClick={() => nav.go('team')} style={{ cursor: 'pointer' }}>Squad →</span>}>Top Performers</SectionTitle>
        <Card padded={false}>
          {window.DATA.roster.slice(0, 3).map((p, i) => (
            <PerformerRow key={p.id} p={p} last={i === 2}/>
          ))}
        </Card>
      </div>

      {/* Recent weeks timeline */}
      <div style={{ padding: '20px 20px 0' }}>
        <SectionTitle action={<span onClick={() => nav.go('history')} style={{ cursor: 'pointer' }}>History →</span>}>Recent Weeks</SectionTitle>
        <Card padded={false}>
          {[...window.DATA.schedule].filter((g) => g.result).reverse().map((g, i, arr) => {
            const op = window.TOKENS.teams[g.opp];
            return (
              <div key={g.wk} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 14px',
                borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${t.line}`,
              }}>
                <span style={{
                  width: 28, height: 22, borderRadius: 6,
                  background: g.result === 'W' ? t.successSoft : t.dangerSoft,
                  color: g.result === 'W' ? t.success : t.danger,
                  fontFamily: window.TOKENS.type.mono, fontWeight: 600, fontSize: 12,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>{g.result}</span>
                <Monogram code={g.opp} size={26}/>
                <div style={{ flex: 1 }}>
                  <div style={{ color: t.text0, fontSize: 13, fontWeight: 500 }}>
                    {g.home ? 'vs' : '@'} {op.name}
                  </div>
                  <div style={{ color: t.text2, fontSize: 11 }}>Week {g.wk}</div>
                </div>
                <span style={{ color: t.text1, fontFamily: window.TOKENS.type.mono, fontSize: 13 }}>{g.score}</span>
              </div>
            );
          })}
        </Card>
      </div>

      {/* Scouting update teaser */}
      <div style={{ padding: '20px 20px 0' }}>
        <SectionTitle action={<span onClick={() => nav.go('scout')} style={{ cursor: 'pointer' }}>Scouting →</span>}>From the Scouts</SectionTitle>
        <Card onClick={() => nav.go('discovered')}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{
              width: 38, height: 38, borderRadius: 10,
              background: t.accentSoft, color: t.accent,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: window.TOKENS.type.mono, fontWeight: 600,
            }}>2</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: t.text0, fontSize: 14, fontWeight: 500 }}>2 new discoveries this week</div>
              <div style={{ color: t.text2, fontSize: 12 }}>Tomás Quiroga, Marko Babić — view reports</div>
            </div>
            <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
              <path d="M1 1l6 6-6 6" stroke={t.text3} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </Card>
      </div>

      {/* Board goal */}
      <div style={{ padding: '20px 20px 0' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase' }}>Board target</span>
            <span style={{ color: t.text0, fontSize: 13, fontWeight: 500 }}>{career.boardGoal}</span>
          </div>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
            <Bar value={62} color={t.success}/>
            <span style={{ color: t.text1, fontFamily: window.TOKENS.type.mono, fontSize: 12 }}>On Pace</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function ContextStat({ value, label }) {
  const t = useTheme();
  return (
    <div style={{
      flex: 1, background: t.bg1, border: `1px solid ${t.line}`,
      borderRadius: 14, padding: '10px 12px',
      display: 'flex', flexDirection: 'column', gap: 2,
    }}>
      <div style={{ color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase', fontWeight: 500 }}>{label}</div>
      <div style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 18, fontWeight: 500, letterSpacing: -0.3 }}>{value}</div>
    </div>
  );
}

function ScoreSide({ team, label, right }) {
  const t = useTheme();
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      flexDirection: right ? 'row-reverse' : 'row',
      textAlign: right ? 'right' : 'left',
    }}>
      <Monogram code={team.code} size={44}/>
      <div style={{ minWidth: 0 }}>
        <div style={{ color: t.text0, fontSize: 17, fontWeight: 600, letterSpacing: -0.2 }}>{team.name}</div>
        <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: 2 }}>{label}</div>
      </div>
    </div>
  );
}

function PerformerRow({ p, last }) {
  const t = useTheme();
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 14px',
      borderBottom: last ? 'none' : `1px solid ${t.line}`,
    }}>
      <span style={{
        width: 24, height: 24, borderRadius: 6,
        background: t.bg3, color: t.text1,
        fontFamily: window.TOKENS.type.mono, fontSize: 10, fontWeight: 600,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>{p.pos}</span>
      <div style={{ flex: 1 }}>
        <div style={{ color: t.text0, fontSize: 14, fontWeight: 500 }}>{p.name}</div>
        <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.4 }}>
          {p.ppg} PPG · {p.rpg} RPG · {p.apg} APG
        </div>
      </div>
      {p.form === 'hot' ? <Pill tone="accent">Hot</Pill> : null}
      <span style={{
        color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 14, fontWeight: 500,
        minWidth: 28, textAlign: 'right',
      }}>{p.ovr}</span>
    </div>
  );
}

function ordinal(n) {
  const s = ['th','st','nd','rd'], v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

Object.assign(window, { MainMenuScreen, DashboardScreen });
