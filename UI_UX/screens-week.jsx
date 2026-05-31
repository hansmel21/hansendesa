// screens-week.jsx — Weekly Hub, Prepare Game, Simulate Game, Post-Game Recap

// ─────────────────────────────────────────────────────────────
// Weekly Hub — checklist-driven view of "what's left this week"
// ─────────────────────────────────────────────────────────────
function WeeklyHubScreen({ nav, weekState }) {
  const t = useTheme();
  const { career, schedule, teams } = { career: window.DATA.career, schedule: window.DATA.schedule, teams: window.TOKENS.teams };
  const game = schedule.find((g) => !g.result);
  const opp = teams[game.opp];

  const steps = [
    { key: 'rot',   label: 'Set Rotation',  sub: '12 of 12 players slotted',          state: weekState.rotation,  go: () => nav.go('rotation') },
    { key: 'plan',  label: 'Prepare Game',  sub: 'Pick scheme · matchup · focus',     state: weekState.plan,      go: () => nav.go('prepare') },
    { key: 'sim',   label: 'Simulate Game', sub: `${game.home ? 'vs' : '@'} ${opp.name}`, state: weekState.sim,   go: () => nav.go('simulate') },
    { key: 'recap', label: 'Review Recap',  sub: 'Box score · key factors · X-factor', state: weekState.recap,   go: () => nav.go('recap') },
    { key: 'adv',   label: 'Advance Week',  sub: 'Resolve recruiting, scouting, training', state: weekState.adv, go: () => nav.go('dashboard') },
  ];

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar
        eyebrow={`Season ${career.season}`}
        title={`Week ${career.week}`}
        onBack={() => nav.go('dashboard')}
        right={<Pill tone="muted">{game.home ? 'Home' : 'Away'}</Pill>}
      />

      {/* Matchup card */}
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false} style={{ overflow: 'hidden' }}>
          <div style={{ padding: '18px 18px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Monogram code={career.team} size={36}/>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase' }}>This week</div>
              <div style={{ color: t.text0, fontSize: 17, fontWeight: 600, letterSpacing: -0.2 }}>
                {teams[career.team].name} <span style={{ color: t.text2, fontWeight: 400 }}>{game.home ? 'vs' : '@'}</span> {opp.name}
              </div>
            </div>
            <Monogram code={game.opp} size={36}/>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', borderTop: `1px solid ${t.line}` }}>
            <MiniStat label="Their OVR" value={opp.ovr}/>
            <MiniStat label="Their Form" value={opp.form} fontMono/>
            <MiniStat label="Days Left" value="2"/>
          </div>
          <div style={{ borderTop: `1px solid ${t.line}`, padding: '8px 14px' }}>
            <button onClick={() => nav.go('scheduled')} style={{
              background: 'transparent', border: 'none', color: t.text1, cursor: 'pointer',
              fontFamily: window.TOKENS.type.sans, fontSize: 12, fontWeight: 500,
              display: 'flex', alignItems: 'center', gap: 6, padding: '4px 0',
            }}>View full opponent preview →</button>
          </div>
        </Card>
      </div>

      {/* Steps timeline */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Weekly Tasks</SectionTitle>
        <Card padded={false}>
          {steps.map((s, i) => (
            <StepRow key={s.key} step={s} index={i + 1} last={i === steps.length - 1}/>
          ))}
        </Card>
      </div>

      {/* Side activity */}
      <div style={{ padding: '20px 20px 0' }}>
        <SectionTitle>Around the Club</SectionTitle>
        <Card padded={false}>
          <NavRow title="Recruiting updates" sub="1 offer awaiting decision · 2 new reports" status="3" statusTone="accent" onClick={() => nav.go('scout')}/>
          <NavRow title="Training focus" sub="Set this week's emphasis" status="Open" statusTone="muted" last/>
        </Card>
      </div>
    </div>
  );
}

function StepRow({ step, index, last }) {
  const t = useTheme();
  const stateMap = {
    done:    { tone: 'success', icon: '✓',     label: 'Done' },
    current: { tone: 'accent',  icon: index,   label: 'Now'  },
    locked:  { tone: 'muted',   icon: index,   label: 'Soon' },
  };
  const s = stateMap[step.state] || stateMap.locked;
  return (
    <div onClick={step.state === 'locked' ? undefined : step.go} style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 14px', cursor: step.state === 'locked' ? 'default' : 'pointer',
      borderBottom: last ? 'none' : `1px solid ${t.line}`,
      opacity: step.state === 'locked' ? 0.55 : 1,
    }}>
      <div style={{
        width: 28, height: 28, borderRadius: 8,
        background: step.state === 'done' ? t.successSoft : step.state === 'current' ? t.accentSoft : t.bg3,
        color: step.state === 'done' ? t.success : step.state === 'current' ? t.accent : t.text2,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: window.TOKENS.type.mono, fontSize: 12, fontWeight: 600,
      }}>{s.icon}</div>
      <div style={{ flex: 1 }}>
        <div style={{ color: t.text0, fontSize: 15, fontWeight: 500 }}>{step.label}</div>
        <div style={{ color: t.text2, fontSize: 12 }}>{step.sub}</div>
      </div>
      <Pill tone={s.tone}>{s.label}</Pill>
      {step.state !== 'locked' ? (
        <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
          <path d="M1 1l6 6-6 6" stroke={t.text3} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ) : null}
    </div>
  );
}

function MiniStat({ label, value, fontMono }) {
  const t = useTheme();
  return (
    <div style={{ padding: '12px 14px', borderRight: `1px solid ${t.line}` }}>
      <div style={{ color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ color: t.text0, fontSize: 15, fontWeight: 500, fontFamily: fontMono ? window.TOKENS.type.mono : window.TOKENS.type.sans, marginTop: 3 }}>{value}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Prepare Game — choose scheme + emphasis
// ─────────────────────────────────────────────────────────────
function PrepareGameScreen({ nav, weekState, setWeekState }) {
  const t = useTheme();
  const game = window.DATA.schedule.find((g) => !g.result);
  const opp = window.TOKENS.teams[game.opp];
  const us = window.TOKENS.teams[window.DATA.career.team];

  const [offense, setOffense] = useState('Motion');
  const [defense, setDefense] = useState('Switch');
  const [pace, setPace] = useState('Balanced');
  const [focus, setFocus] = useState('Slow their PG');

  const matchup = [
    { label: 'Offense',  us: 78, them: 76 },
    { label: 'Defense',  us: 74, them: 80 },
    { label: 'Rebounds', us: 75, them: 72 },
    { label: 'Bench',    us: 70, them: 78 },
  ];

  const offenseOpts = ['Motion', 'Pick & Roll', 'Iso Heavy', 'Pace & Space'];
  const defenseOpts = ['Switch', 'Drop', 'Aggressive', 'Zone'];
  const paceOpts = ['Slow', 'Balanced', 'Up-tempo'];
  const focusOpts = ['Slow their PG', 'Crash glass', 'Force long 2s', 'Limit transition'];

  const savePlan = () => {
    setWeekState({ ...weekState, plan: 'done', sim: 'current' });
    nav.go('simulate');
  };

  return (
    <div style={{ paddingBottom: 120 }}>
      <TopBar title="Prepare Game" eyebrow={`Week ${window.DATA.career.week}`} onBack={() => nav.go('week')}/>

      {/* Opponent header */}
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false}>
          <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Monogram code={game.opp} size={40}/>
            <div style={{ flex: 1 }}>
              <div style={{ color: t.text0, fontSize: 16, fontWeight: 600 }}>{opp.name}</div>
              <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.4, textTransform: 'uppercase' }}>OVR {opp.ovr} · Form {opp.form}</div>
            </div>
            <Pill tone="warn">Tough</Pill>
          </div>
        </Card>
      </div>

      {/* Matchup compare */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Matchup</SectionTitle>
        <Card>
          {matchup.map((row, i) => (
            <MatchupRow key={i} row={row} us={us} opp={opp}/>
          ))}
        </Card>
      </div>

      {/* Scheme picks */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Game Plan</SectionTitle>
        <Card>
          <ChoiceRow label="Offense" value={offense} options={offenseOpts} onChange={setOffense}/>
          <ChoiceRow label="Defense" value={defense} options={defenseOpts} onChange={setDefense}/>
          <ChoiceRow label="Pace"    value={pace}    options={paceOpts}    onChange={setPace}/>
          <ChoiceRow label="Focus"   value={focus}   options={focusOpts}   onChange={setFocus} last/>
        </Card>
      </div>

      {/* Save */}
      <div style={{ padding: '20px 20px 0' }}>
        <PrimaryButton label="Save Plan · Simulate" sub="Locks rotation and game plan" onClick={savePlan}/>
      </div>
    </div>
  );
}

function MatchupRow({ row, us, opp }) {
  const t = useTheme();
  const diff = row.us - row.them;
  const usPct = (row.us / 100) * 100;
  const themPct = (row.them / 100) * 100;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
      <span style={{ color: t.text1, fontSize: 12, width: 64 }}>{row.label}</span>
      <div style={{ flex: 1, position: 'relative', height: 8 }}>
        <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: t.line }}/>
        <div style={{
          position: 'absolute', right: '50%', height: 4, top: 2,
          width: `${(usPct / 2)}%`,
          background: us.color, borderRadius: 4,
        }}/>
        <div style={{
          position: 'absolute', left: '50%', height: 4, top: 2,
          width: `${(themPct / 2)}%`,
          background: opp.color, opacity: 0.6, borderRadius: 4,
        }}/>
      </div>
      <span style={{
        color: diff >= 0 ? t.success : t.danger,
        fontFamily: window.TOKENS.type.mono, fontSize: 12, fontWeight: 500,
        width: 32, textAlign: 'right',
      }}>{diff >= 0 ? `+${diff}` : diff}</span>
    </div>
  );
}

function ChoiceRow({ label, value, options, onChange, last }) {
  const t = useTheme();
  return (
    <div style={{ padding: '12px 0', borderBottom: last ? 'none' : `1px solid ${t.line}` }}>
      <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8 }}>{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {options.map((o) => {
          const active = o === value;
          return (
            <button key={o} onClick={() => onChange(o)} style={{
              padding: '7px 12px',
              background: active ? t.text0 : t.bg2,
              color: active ? t.bg0 : t.text1,
              border: `1px solid ${active ? t.text0 : t.line}`,
              borderRadius: 10, cursor: 'pointer',
              fontFamily: window.TOKENS.type.sans, fontSize: 12, fontWeight: 500,
            }}>{o}</button>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Simulate Game — animated possession ticker
// ─────────────────────────────────────────────────────────────
function SimulateGameScreen({ nav, weekState, setWeekState }) {
  const t = useTheme();
  const game = window.DATA.schedule.find((g) => !g.result);
  const opp = window.TOKENS.teams[game.opp];
  const us = window.TOKENS.teams[window.DATA.career.team];

  const [running, setRunning] = useState(false);
  const [quarter, setQuarter] = useState(1);
  const [clock, setClock] = useState('10:00');
  const [usScore, setUsScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [feed, setFeed] = useState([]);
  const [done, setDone] = useState(false);

  // Pre-canned target final score
  const FINAL = { us: 82, opp: 76 };

  useEffect(() => {
    if (!running || done) return;
    const events = [
      { t: '09:42', side: 'us',  txt: 'Vega drives, kicks to Brassard — corner three', pts: 3 },
      { t: '09:18', side: 'opp', txt: 'Pull-up jumper, midrange',                       pts: 2 },
      { t: '08:50', side: 'us',  txt: 'Diop putback off the offensive board',           pts: 2 },
      { t: '08:21', side: 'opp', txt: 'Drive and finish at the rim',                    pts: 2 },
      { t: '07:55', side: 'us',  txt: 'Vega + Tešić P&R, Tešić rolls and dunks',        pts: 2 },
      { t: '06:30', side: 'us',  txt: 'Brassard from deep',                             pts: 3 },
      { t: '05:10', side: 'opp', txt: 'Two free throws',                                pts: 2 },
      { t: '03:42', side: 'us',  txt: 'Castaño slip to the rim',                        pts: 2 },
      { t: '02:12', side: 'opp', txt: 'Transition layup',                               pts: 2 },
      { t: '00:33', side: 'us',  txt: 'Vega buzzer-beater 3 to close Q1',               pts: 3 },
    ];
    let i = 0;
    const id = setInterval(() => {
      if (i >= events.length) {
        clearInterval(id);
        // Jump to final
        setUsScore(FINAL.us); setOppScore(FINAL.opp);
        setClock('00:00'); setQuarter(4);
        setDone(true); setRunning(false);
        return;
      }
      const e = events[i++];
      setClock(e.t);
      if (e.side === 'us')  setUsScore((s) => s + e.pts);
      else                  setOppScore((s) => s + e.pts);
      setFeed((f) => [{ ...e, id: Math.random() }, ...f].slice(0, 8));
    }, 700);
    return () => clearInterval(id);
  }, [running]);

  const finalize = () => {
    setWeekState({ ...weekState, sim: 'done', recap: 'current' });
    nav.go('recap');
  };

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Simulate" eyebrow={`Q${quarter} · ${clock}`} onBack={() => nav.go('week')}/>

      {/* Big scoreboard */}
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', padding: '22px 16px' }}>
            <SimSide team={us}  score={usScore} winning={usScore >= oppScore}/>
            <div style={{
              fontFamily: window.TOKENS.type.mono, color: t.text2, fontSize: 10,
              letterSpacing: 1.4, textAlign: 'center', textTransform: 'uppercase',
            }}>Q{quarter}<br/><span style={{ color: t.text0, fontSize: 18, fontWeight: 600, letterSpacing: 0 }}>{clock}</span></div>
            <SimSide team={opp} score={oppScore} winning={oppScore > usScore} right/>
          </div>
        </Card>
      </div>

      {/* Controls */}
      {!done ? (
        <div style={{ padding: '14px 20px 0', display: 'flex', gap: 8 }}>
          <button onClick={() => setRunning(!running)} style={{
            flex: 1, height: 44, borderRadius: 12,
            background: running ? t.bg2 : t.accent, color: running ? t.text0 : t.bg0,
            border: running ? `1px solid ${t.lineStrong}` : 'none',
            fontFamily: window.TOKENS.type.sans, fontWeight: 600, fontSize: 14, cursor: 'pointer',
          }}>{running ? 'Pause' : usScore + oppScore > 0 ? 'Resume' : 'Start Simulation'}</button>
          <button onClick={() => { setUsScore(FINAL.us); setOppScore(FINAL.opp); setClock('00:00'); setQuarter(4); setDone(true); setRunning(false); }} style={{
            width: 100, height: 44, borderRadius: 12,
            background: t.bg2, color: t.text1, border: `1px solid ${t.lineStrong}`,
            fontFamily: window.TOKENS.type.sans, fontWeight: 500, fontSize: 13, cursor: 'pointer',
          }}>Skip to Final</button>
        </div>
      ) : (
        <div style={{ padding: '14px 20px 0' }}>
          <PrimaryButton label="View Recap" sub={`Final · ${us.name} ${FINAL.us}, ${opp.name} ${FINAL.opp}`} onClick={finalize}/>
        </div>
      )}

      {/* Play-by-play */}
      <div style={{ padding: '20px 20px 0' }}>
        <SectionTitle>Play-by-play</SectionTitle>
        <Card padded={false}>
          {feed.length === 0 ? (
            <div style={{ padding: 18, color: t.text2, fontSize: 13, textAlign: 'center' }}>
              Tap “Start Simulation” to play the game forward.
            </div>
          ) : feed.map((e, i) => (
            <div key={e.id} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 14px', borderBottom: i === feed.length - 1 ? 'none' : `1px solid ${t.line}`,
            }}>
              <span style={{
                width: 24, height: 24, borderRadius: 6,
                background: (e.side === 'us' ? us.color : opp.color) + '22',
                color: e.side === 'us' ? us.color : opp.color,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: window.TOKENS.type.mono, fontSize: 10, fontWeight: 600,
              }}>+{e.pts}</span>
              <span style={{ color: t.text0, fontSize: 13, flex: 1 }}>{e.txt}</span>
              <span style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono }}>{e.t}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function SimSide({ team, score, winning, right }) {
  const t = useTheme();
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      flexDirection: right ? 'row-reverse' : 'row',
    }}>
      <Monogram code={team.code} size={34}/>
      <div style={{ minWidth: 0, textAlign: right ? 'right' : 'left' }}>
        <div style={{
          color: winning ? t.text0 : t.text1,
          fontFamily: window.TOKENS.type.mono, fontSize: 30, fontWeight: 500,
          letterSpacing: -1, lineHeight: 1,
        }}>{score}</div>
        <div style={{ color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: 4 }}>{team.code}</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Post-Game Recap
// ─────────────────────────────────────────────────────────────
function RecapScreen({ nav, weekState, setWeekState }) {
  const t = useTheme();
  const game = window.DATA.schedule.find((g) => !g.result);
  const opp = window.TOKENS.teams[game.opp];
  const us = window.TOKENS.teams[window.DATA.career.team];
  const finalScore = { us: 82, opp: 76 };

  const boxscore = [
    { name: 'Marcos Vega',    pts: 22, reb: 4, ast: 8 },
    { name: 'Theo Brassard',  pts: 16, reb: 3, ast: 2 },
    { name: 'Adama Diop',     pts: 14, reb: 7, ast: 1 },
    { name: 'Nikola Tešić',   pts: 12, reb: 10, ast: 1 },
    { name: 'Iván Castaño',   pts:  8, reb: 6, ast: 0 },
  ];

  const advance = () => {
    setWeekState({ rotation: 'done', plan: 'done', sim: 'done', recap: 'done', adv: 'current' });
    nav.go('dashboard');
  };

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Recap" eyebrow={`Week ${window.DATA.career.week} · Final`} onBack={() => nav.go('week')}/>

      {/* Hero final score */}
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false} style={{ overflow: 'hidden' }}>
          <div style={{ padding: '20px 18px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <RecapSide team={us}  score={finalScore.us}  winner/>
            <RecapSide team={opp} score={finalScore.opp} right/>
          </div>
          <div style={{
            background: t.successSoft, color: t.success,
            padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            fontFamily: window.TOKENS.type.mono, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', fontWeight: 600,
          }}>
            <span>Win · {us.name} +6</span>
            <span>Record 3–1</span>
          </div>
        </Card>
      </div>

      {/* Player of the game */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Player of the Game</SectionTitle>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 14,
              background: t.accentSoft, color: t.accent,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: window.TOKENS.type.mono, fontWeight: 600, fontSize: 18, letterSpacing: -0.5,
            }}>MV</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: t.text0, fontSize: 16, fontWeight: 600 }}>Marcos Vega</div>
              <div style={{ color: t.text2, fontSize: 12, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.3 }}>22 PTS · 8 AST · 4 REB · 9/15 FG</div>
            </div>
            <Pill tone="accent">+3 form</Pill>
          </div>
        </Card>
      </div>

      {/* Key factors */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Key Factors</SectionTitle>
        <Card padded={false}>
          <FactorRow good label="Three-point shooting" value="11/24" delta="+5" last={false}/>
          <FactorRow good label="Offensive rebounds"  value="12"    delta="+4" last={false}/>
          <FactorRow good={false} label="Turnovers"            value="15"    delta="−4" last={false}/>
          <FactorRow good label="Plan execution"      value="Strong" delta="Motion fit" last/>
        </Card>
      </div>

      {/* Box score */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle action="Full box →">Box Score</SectionTitle>
        <Card padded={false}>
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 40px 40px 40px',
            padding: '8px 14px', borderBottom: `1px solid ${t.line}`,
          }}>
            <span/>
            {['PTS','REB','AST'].map((h) => (
              <span key={h} style={{ color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase', textAlign: 'right' }}>{h}</span>
            ))}
          </div>
          {boxscore.map((p, i) => (
            <div key={p.name} style={{
              display: 'grid', gridTemplateColumns: '1fr 40px 40px 40px',
              padding: '10px 14px', alignItems: 'center',
              borderBottom: i === boxscore.length - 1 ? 'none' : `1px solid ${t.line}`,
            }}>
              <span style={{ color: t.text0, fontSize: 13, fontWeight: 500 }}>{p.name}</span>
              {[p.pts, p.reb, p.ast].map((v, j) => (
                <span key={j} style={{
                  color: t.text0, fontSize: 13, fontFamily: window.TOKENS.type.mono, textAlign: 'right', fontWeight: 500,
                }}>{v}</span>
              ))}
            </div>
          ))}
        </Card>
      </div>

      {/* Advance week */}
      <div style={{ padding: '20px 20px 0' }}>
        <PrimaryButton label="Advance to Week 5" sub="Resolves scouting, recruiting, training" onClick={advance}/>
      </div>
    </div>
  );
}

function RecapSide({ team, score, winner, right }) {
  const t = useTheme();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: right ? 'flex-end' : 'flex-start' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexDirection: right ? 'row-reverse' : 'row' }}>
        <Monogram code={team.code} size={32}/>
        <span style={{ color: t.text1, fontSize: 13, fontWeight: 500 }}>{team.name}</span>
      </div>
      <div style={{
        color: winner ? t.text0 : t.text1,
        fontFamily: window.TOKENS.type.mono, fontSize: 46, fontWeight: 500,
        letterSpacing: -2, lineHeight: 1, marginTop: 4,
      }}>{score}</div>
    </div>
  );
}

function FactorRow({ good, label, value, delta, last }) {
  const t = useTheme();
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 14px', borderBottom: last ? 'none' : `1px solid ${t.line}`,
    }}>
      <div style={{
        width: 22, height: 22, borderRadius: 6,
        background: good ? t.successSoft : t.dangerSoft,
        color: good ? t.success : t.danger,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: window.TOKENS.type.mono, fontSize: 12, fontWeight: 600,
      }}>{good ? '↑' : '↓'}</div>
      <span style={{ flex: 1, color: t.text0, fontSize: 13 }}>{label}</span>
      <span style={{ color: t.text1, fontFamily: window.TOKENS.type.mono, fontSize: 13 }}>{value}</span>
      <span style={{
        color: good ? t.success : t.danger,
        fontFamily: window.TOKENS.type.mono, fontSize: 11,
        minWidth: 60, textAlign: 'right',
      }}>{delta}</span>
    </div>
  );
}

Object.assign(window, {
  WeeklyHubScreen, PrepareGameScreen, SimulateGameScreen, RecapScreen,
});
