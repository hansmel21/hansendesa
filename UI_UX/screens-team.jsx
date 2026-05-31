// screens-team.jsx — Roster · Player Profile · Rotation · Lineup Analysis

// ─────────────────────────────────────────────────────────────
// Team hub — top-level squad screen with sub-section tabs
// ─────────────────────────────────────────────────────────────
function TeamHubScreen({ nav, sub = 'roster' }) {
  const t = useTheme();
  const tabs = [
    { key: 'roster',  label: 'Roster' },
    { key: 'rot',     label: 'Rotation' },
    { key: 'lineup',  label: 'Lineups' },
    { key: 'stats',   label: 'Stats' },
  ];
  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar
        title="Squad"
        eyebrow={window.TOKENS.teams[window.DATA.career.team].name}
        onBack={() => nav.go('dashboard')}
      />
      {/* Tabs */}
      <div style={{ padding: '0 20px 8px', display: 'flex', gap: 6 }}>
        {tabs.map((tab) => {
          const active = tab.key === sub;
          return (
            <button key={tab.key} onClick={() => nav.go(`team:${tab.key}`)} style={{
              padding: '8px 14px', borderRadius: 999,
              background: active ? t.text0 : 'transparent',
              color: active ? t.bg0 : t.text1,
              border: active ? 'none' : `1px solid ${t.line}`,
              cursor: 'pointer',
              fontFamily: window.TOKENS.type.sans, fontSize: 12, fontWeight: 500,
            }}>{tab.label}</button>
          );
        })}
      </div>

      {sub === 'roster' && <RosterPane nav={nav}/>}
      {sub === 'rot'    && <RotationPane nav={nav}/>}
      {sub === 'lineup' && <LineupPane nav={nav}/>}
      {sub === 'stats'  && <TeamStatsPane nav={nav}/>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Roster pane
// ─────────────────────────────────────────────────────────────
function RosterPane({ nav }) {
  const t = useTheme();
  const grouped = window.DATA.POS.map((pos) => ({
    pos, players: window.DATA.roster.filter((p) => p.pos === pos),
  }));

  return (
    <div style={{ padding: '8px 20px 0' }}>
      {grouped.map((g) => (
        <div key={g.pos} style={{ marginTop: 14 }}>
          <SectionTitle>{g.pos} · {posName(g.pos)}</SectionTitle>
          <Card padded={false}>
            {g.players.map((p, i) => (
              <PlayerRow key={p.id} p={p} onClick={() => nav.go(`player:${p.id}`)} last={i === g.players.length - 1}/>
            ))}
          </Card>
        </div>
      ))}
    </div>
  );
}

function posName(p) {
  return { PG: 'Point Guard', SG: 'Shooting Guard', SF: 'Small Forward', PF: 'Power Forward', C: 'Center' }[p];
}

function PlayerRow({ p, onClick, last }) {
  const t = useTheme();
  const formTone = p.form === 'hot' ? 'accent' : p.form === 'cold' ? 'danger' : 'muted';
  return (
    <div onClick={onClick} style={{
      display: 'grid',
      gridTemplateColumns: '24px 1fr auto auto 14px',
      gap: 12, alignItems: 'center',
      padding: '12px 14px', cursor: 'pointer',
      borderBottom: last ? 'none' : `1px solid ${t.line}`,
    }}>
      <span style={{
        color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono,
        fontWeight: 600, letterSpacing: 0.4, textAlign: 'center',
      }}>{p.pos}</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ color: t.text0, fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
        <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.3 }}>
          {p.role} · Age {p.age} · {p.mins} MPG
        </div>
      </div>
      <Pill tone={formTone}>{p.form === 'hot' ? 'Hot' : p.form === 'cold' ? 'Cold' : 'Warm'}</Pill>
      <span style={{
        color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 15, fontWeight: 500,
        minWidth: 28, textAlign: 'right',
      }}>{p.ovr}</span>
      <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
        <path d="M1 1l6 6-6 6" stroke={t.text3} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Player Profile
// ─────────────────────────────────────────────────────────────
function PlayerProfileScreen({ nav, playerId }) {
  const t = useTheme();
  const p = window.DATA.roster.find((x) => x.id === playerId) || window.DATA.roster[0];

  const ratings = [
    { label: 'Inside Scoring', val: 76 }, { label: 'Mid Range', val: 78 },
    { label: 'Three Point',    val: 74 }, { label: 'Playmaking', val: 82 },
    { label: 'On-Ball D',      val: 70 }, { label: 'Help D',     val: 68 },
    { label: 'Rebounding',     val: 60 }, { label: 'Athleticism', val: 75 },
  ];

  const gameLog = [
    { wk: 1, opp: 'GIR', res: 'W', pts: 18, reb: 3, ast: 7 },
    { wk: 2, opp: 'VAL', res: 'L', pts: 14, reb: 4, ast: 5 },
    { wk: 3, opp: 'MUR', res: 'W', pts: 20, reb: 2, ast: 9 },
  ];

  return (
    <div style={{ paddingBottom: 120 }}>
      <TopBar title={p.name} eyebrow={`${p.pos} · Age ${p.age}`} onBack={() => nav.go('team:roster')}/>

      {/* OVR + POT */}
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false}>
          <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            <BigStat value={p.ovr} label="Overall" accent/>
            <BigStat value={p.pot} label="Potential"/>
            <BigStat value={p.trend} label="Form Trend"/>
          </div>
          <div style={{ display: 'flex', gap: 8, padding: '0 16px 14px' }}>
            <Pill tone="muted">{p.role}</Pill>
            <Pill tone={p.form === 'hot' ? 'accent' : p.form === 'cold' ? 'danger' : 'muted'}>{p.form}</Pill>
            <Pill tone="muted">{p.mins} MPG</Pill>
          </div>
        </Card>
      </div>

      {/* Ratings */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Ratings</SectionTitle>
        <Card>
          {ratings.map((r, i) => (
            <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
              <span style={{ flex: 1, color: t.text1, fontSize: 12 }}>{r.label}</span>
              <div style={{ width: 110 }}><Bar value={r.val} color={r.val >= 78 ? t.accent : r.val >= 70 ? t.text1 : t.text3}/></div>
              <span style={{ width: 28, textAlign: 'right', color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 12, fontWeight: 500 }}>{r.val}</span>
            </div>
          ))}
        </Card>
      </div>

      {/* Season averages */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Season · 3 games</SectionTitle>
        <Card padded={false}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', padding: 14 }}>
            <BigStat value={p.ppg} label="PPG"/>
            <BigStat value={p.rpg} label="RPG"/>
            <BigStat value={p.apg} label="APG"/>
            <BigStat value="47%" label="FG"/>
          </div>
        </Card>
      </div>

      {/* Game log */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Game Log</SectionTitle>
        <Card padded={false}>
          <div style={{
            display: 'grid', gridTemplateColumns: '30px 1fr 30px 36px 36px 36px',
            padding: '8px 14px', borderBottom: `1px solid ${t.line}`, alignItems: 'center',
          }}>
            <span/>
            <span/>
            <span style={{ color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono, textAlign: 'center' }}>RES</span>
            {['PTS','REB','AST'].map((h) => (
              <span key={h} style={{ color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono, textAlign: 'right' }}>{h}</span>
            ))}
          </div>
          {gameLog.map((g, i) => (
            <div key={g.wk} style={{
              display: 'grid', gridTemplateColumns: '30px 1fr 30px 36px 36px 36px',
              padding: '10px 14px', alignItems: 'center',
              borderBottom: i === gameLog.length - 1 ? 'none' : `1px solid ${t.line}`,
            }}>
              <span style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 12 }}>W{g.wk}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Monogram code={g.opp} size={22}/>
                <span style={{ color: t.text0, fontSize: 12 }}>{window.TOKENS.teams[g.opp].name}</span>
              </div>
              <span style={{
                color: g.res === 'W' ? t.success : t.danger,
                fontFamily: window.TOKENS.type.mono, fontSize: 12, fontWeight: 600, textAlign: 'center',
              }}>{g.res}</span>
              {[g.pts, g.reb, g.ast].map((v, j) => (
                <span key={j} style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 12, textAlign: 'right' }}>{v}</span>
              ))}
            </div>
          ))}
        </Card>
      </div>

      {/* Development */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Development Outlook</SectionTitle>
        <Card>
          <div style={{ color: t.text1, fontSize: 13, lineHeight: 1.45 }}>
            On track. Likely to gain <span style={{ color: t.accent, fontFamily: window.TOKENS.type.mono }}>+2 OVR</span> this season with current minutes and your <span style={{ color: t.text0 }}>Motion</span> scheme. Three-point shooting is the main growth lever.
          </div>
        </Card>
      </div>
    </div>
  );
}

function BigStat({ value, label, accent }) {
  const t = useTheme();
  return (
    <div>
      <div style={{
        color: accent ? t.accent : t.text0,
        fontFamily: window.TOKENS.type.mono, fontSize: 26, fontWeight: 500,
        letterSpacing: -0.8, lineHeight: 1,
      }}>{value}</div>
      <div style={{
        color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10,
        letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 6,
      }}>{label}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Rotation pane
// ─────────────────────────────────────────────────────────────
function RotationPane({ nav }) {
  const t = useTheme();
  const starters = window.DATA.roster.filter((p) => p.role === 'Starter');
  const bench = window.DATA.roster.filter((p) => p.role === 'Bench');
  const deep = window.DATA.roster.filter((p) => p.role === 'Deep');

  const totalMins = window.DATA.roster.reduce((s, p) => s + p.mins, 0);
  const targetMins = 5 * 40; // 200

  return (
    <div style={{ padding: '8px 20px 0' }}>
      {/* Summary */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase' }}>Allocated minutes</div>
            <div style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 22, marginTop: 4 }}>{totalMins} <span style={{ color: t.text2 }}>/ {targetMins}</span></div>
          </div>
          <Pill tone={totalMins === targetMins ? 'success' : 'warn'}>{totalMins === targetMins ? 'Balanced' : 'Off by ' + Math.abs(totalMins - targetMins)}</Pill>
        </div>
        <div style={{ marginTop: 10 }}>
          <Bar value={(totalMins / targetMins) * 100} color={totalMins === targetMins ? t.success : t.warn}/>
        </div>
      </Card>

      {/* Starters */}
      <div style={{ marginTop: 16 }}>
        <SectionTitle>Starters</SectionTitle>
        <Card padded={false}>
          {starters.map((p, i) => (
            <RotRow key={p.id} p={p} last={i === starters.length - 1}/>
          ))}
        </Card>
      </div>
      <div style={{ marginTop: 16 }}>
        <SectionTitle>Bench</SectionTitle>
        <Card padded={false}>
          {bench.map((p, i) => (
            <RotRow key={p.id} p={p} last={i === bench.length - 1}/>
          ))}
        </Card>
      </div>
      <div style={{ marginTop: 16 }}>
        <SectionTitle>Deep Bench</SectionTitle>
        <Card padded={false}>
          {deep.map((p, i) => (
            <RotRow key={p.id} p={p} last={i === deep.length - 1}/>
          ))}
        </Card>
      </div>

      <div style={{ marginTop: 18 }}>
        <PrimaryButton label="Save Rotation" sub="Use as default for the week" onClick={() => nav.go('week')}/>
      </div>
    </div>
  );
}

function RotRow({ p, last }) {
  const t = useTheme();
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '28px 1fr auto auto',
      gap: 12, alignItems: 'center',
      padding: '12px 14px',
      borderBottom: last ? 'none' : `1px solid ${t.line}`,
    }}>
      <span style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, fontWeight: 600 }}>{p.pos}</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ color: t.text0, fontSize: 14, fontWeight: 500 }}>{p.name}</div>
        <div style={{ color: t.text2, fontSize: 11 }}>OVR {p.ovr}</div>
      </div>
      <span style={{ color: t.text1, fontFamily: window.TOKENS.type.mono, fontSize: 13 }}>{p.mins}m</span>
      {/* drag handle */}
      <svg width="12" height="14" viewBox="0 0 12 14" fill="none">
        <circle cx="3" cy="3"  r="1.4" fill={t.text3}/>
        <circle cx="9" cy="3"  r="1.4" fill={t.text3}/>
        <circle cx="3" cy="7"  r="1.4" fill={t.text3}/>
        <circle cx="9" cy="7"  r="1.4" fill={t.text3}/>
        <circle cx="3" cy="11" r="1.4" fill={t.text3}/>
        <circle cx="9" cy="11" r="1.4" fill={t.text3}/>
      </svg>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Lineup Analysis pane
// ─────────────────────────────────────────────────────────────
function LineupPane({ nav }) {
  const t = useTheme();
  const strengths = [
    { label: 'Starter Strength', val: 80, hint: 'Top quartile of league' },
    { label: 'Bench Strength',   val: 68, hint: 'Below league average' },
    { label: 'Shooting',         val: 74, hint: 'Brassard, Vega anchors' },
    { label: 'Defense',          val: 71, hint: 'Tešić rim protection' },
    { label: 'Rebounding',       val: 75, hint: 'Tešić + Castaño 17 RPG' },
    { label: 'Scheme Fit',       val: 82, hint: 'Motion fits guard creators' },
  ];

  const units = [
    { name: 'Vega · Brassard · Diop · Castaño · Tešić',  off: 84, def: 76, mins: 12, net: '+12' },
    { name: 'Romero · Garreta · El Idrissi · Ilić · Sangaré', off: 71, def: 70, mins: 6, net: '+1'  },
    { name: 'Vega · Brassard · Diop · Ilić · Tešić',     off: 80, def: 79, mins: 5, net: '+8'  },
  ];

  return (
    <div style={{ padding: '8px 20px 0' }}>
      <SectionTitle>Unit Strengths</SectionTitle>
      <Card>
        {strengths.map((s, i) => (
          <div key={s.label} style={{ padding: '8px 0', borderBottom: i === strengths.length - 1 ? 'none' : `1px solid ${t.line}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: t.text0, fontSize: 13, fontWeight: 500 }}>{s.label}</span>
              <span style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 13 }}>{s.val}</span>
            </div>
            <div style={{ marginTop: 6 }}>
              <Bar value={s.val} color={s.val >= 78 ? t.accent : s.val >= 70 ? t.text1 : t.text3}/>
            </div>
            <div style={{ color: t.text2, fontSize: 11, marginTop: 6 }}>{s.hint}</div>
          </div>
        ))}
      </Card>

      <div style={{ marginTop: 16 }}>
        <SectionTitle>Key Lineups</SectionTitle>
        <Card padded={false}>
          {units.map((u, i) => (
            <div key={i} style={{
              padding: '14px', borderBottom: i === units.length - 1 ? 'none' : `1px solid ${t.line}`,
            }}>
              <div style={{ color: t.text0, fontSize: 12, fontWeight: 500, marginBottom: 8 }}>{u.name}</div>
              <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
                <MicroStat label="OFF" value={u.off}/>
                <MicroStat label="DEF" value={u.def}/>
                <MicroStat label="MIN" value={u.mins}/>
                <span style={{ flex: 1 }}/>
                <span style={{
                  fontFamily: window.TOKENS.type.mono, fontWeight: 500, fontSize: 14,
                  color: u.net.startsWith('+') ? t.success : t.danger,
                }}>{u.net}</span>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function MicroStat({ label, value }) {
  const t = useTheme();
  return (
    <div>
      <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 9, letterSpacing: 0.6, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 15, fontWeight: 500 }}>{value}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Team stats pane
// ─────────────────────────────────────────────────────────────
function TeamStatsPane({ nav }) {
  const t = useTheme();
  return (
    <div style={{ padding: '8px 20px 0' }}>
      <SectionTitle>Team Averages · 3 games</SectionTitle>
      <Card padded={false}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', padding: 16, gap: 16 }}>
          <BigStat value="77.0" label="PPG"/>
          <BigStat value="76.3" label="OPP PPG"/>
          <BigStat value="+0.7" label="Net" accent/>
          <BigStat value="46%" label="FG"/>
          <BigStat value="35%" label="3P"/>
          <BigStat value="73%" label="FT"/>
          <BigStat value="38.7" label="RPG"/>
          <BigStat value="19.3" label="APG"/>
          <BigStat value="13.7" label="TOV"/>
        </div>
      </Card>

      <div style={{ marginTop: 16 }}>
        <SectionTitle>Team Leaders</SectionTitle>
        <Card padded={false}>
          <LeaderRow stat="PPG" pName="Marcos Vega"   val="16.2" last={false}/>
          <LeaderRow stat="RPG" pName="Nikola Tešić"  val="8.6"  last={false}/>
          <LeaderRow stat="APG" pName="Marcos Vega"   val="6.8"  last={false}/>
          <LeaderRow stat="3P%" pName="Theo Brassard" val="44%"  last/>
        </Card>
      </div>

      <div style={{ marginTop: 16 }}>
        <SectionTitle>More</SectionTitle>
        <Card padded={false}>
          <NavRow title="Development Preview" sub="Growth · near-peak · risk" onClick={() => nav.go('development')} last/>
        </Card>
      </div>
    </div>
  );
}

function LeaderRow({ stat, pName, val, last }) {
  const t = useTheme();
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '12px 14px',
      borderBottom: last ? 'none' : `1px solid ${t.line}`,
    }}>
      <span style={{
        width: 38, color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11,
        letterSpacing: 0.4, textTransform: 'uppercase',
      }}>{stat}</span>
      <span style={{ flex: 1, color: t.text0, fontSize: 14, fontWeight: 500 }}>{pName}</span>
      <span style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 14, fontWeight: 500 }}>{val}</span>
    </div>
  );
}

Object.assign(window, { TeamHubScreen, PlayerProfileScreen });
