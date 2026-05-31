// screens-scout.jsx — Scouting Hub · Scouts · Assignments · Discovered · Board · Offers

// ─────────────────────────────────────────────────────────────
// Scouting Hub
// ─────────────────────────────────────────────────────────────
function ScoutHubScreen({ nav }) {
  const t = useTheme();
  const deployed = window.DATA.scouts.filter((s) => s.status === 'Deployed').length;
  const newDiscoveries = window.DATA.discovered.filter((d) => d.newSince === 'today' || d.newSince === '2d').length;

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Scouting" eyebrow="Hub" onBack={() => nav.go('dashboard')}/>

      {/* Top metrics row */}
      <div style={{ padding: '0 20px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <MetricTile value={deployed} sub={`/${window.DATA.scouts.length}`} label="Deployed"/>
        <MetricTile value={window.DATA.discovered.length} label="Discovered"/>
        <MetricTile value={newDiscoveries} label="New This Wk" accent/>
      </div>

      {/* Sections */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Manage</SectionTitle>
        <Card padded={false}>
          <NavRow title="Scouts" sub={`${window.DATA.scouts.length} agents · ${deployed} on assignment`} status={`L${Math.max(...window.DATA.scouts.map((s) => s.level))}`} statusTone="muted" onClick={() => nav.go('scouts')}/>
          <NavRow title="Assignments" sub={`${window.DATA.assignments.length} active · 1 returning`} status="3" statusTone="accent" onClick={() => nav.go('assignments')} last/>
        </Card>
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Pipeline</SectionTitle>
        <Card padded={false}>
          <NavRow title="Discovered Players" sub={`${window.DATA.discovered.length} prospects · ${newDiscoveries} new`} status={newDiscoveries > 0 ? 'New' : ''} statusTone="accent" onClick={() => nav.go('discovered')}/>
          <NavRow title="Recruiting Board" sub={`${window.DATA.board.length} watched · 1 Priority A`} status="A" statusTone="warn" onClick={() => nav.go('board')}/>
          <NavRow title="Offers · Pursuit" sub={`${window.DATA.offers.length} active offers`} status="2" statusTone="muted" onClick={() => nav.go('offers')} last/>
        </Card>
      </div>

      {/* Latest report preview */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Latest Report</SectionTitle>
        <Card onClick={() => nav.go('discovered')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: t.bg3, color: t.text1,
              fontFamily: window.TOKENS.type.mono, fontWeight: 600,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13,
            }}>CRO</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: t.text0, fontSize: 15, fontWeight: 600 }}>Marko Babić · C · 19</div>
              <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, marginTop: 2 }}>
                OVR 74–80 · POT 82–87 · Confidence High
              </div>
            </div>
            <Pill tone="accent">Fit</Pill>
          </div>
          <div style={{ marginTop: 12, color: t.text1, fontSize: 12, lineHeight: 1.5 }}>
            “Skilled rim runner with developing touch. Plays bigger than his frame. Best fit as a backup 5 inside a motion offense.” — <span style={{ color: t.text2 }}>Goran Petrov</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function MetricTile({ value, sub, label, accent }) {
  const t = useTheme();
  return (
    <div style={{
      background: t.bg1, borderRadius: 14, border: `1px solid ${t.line}`,
      padding: '12px 14px',
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{
          color: accent ? t.accent : t.text0,
          fontFamily: window.TOKENS.type.mono, fontSize: 22, fontWeight: 500, letterSpacing: -0.5,
        }}>{value}</span>
        {sub ? <span style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 11 }}>{sub}</span> : null}
      </div>
      <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 4 }}>{label}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Scouts list
// ─────────────────────────────────────────────────────────────
function ScoutsScreen({ nav }) {
  const t = useTheme();
  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Scouts" eyebrow={`${window.DATA.scouts.length} agents`} onBack={() => nav.go('scout')}/>

      <div style={{ padding: '0 20px 0' }}>
        {window.DATA.scouts.map((s, i) => (
          <div key={s.id} style={{ marginBottom: 10 }}>
            <ScoutCard scout={s}/>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScoutCard({ scout }) {
  const t = useTheme();
  const statusTone = scout.status === 'Deployed' ? 'accent' : scout.status === 'Available' ? 'success' : 'warn';
  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 42, height: 42, borderRadius: 12,
          background: t.bg3, color: t.text1,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: window.TOKENS.type.mono, fontWeight: 600, fontSize: 14, letterSpacing: -0.3,
        }}>{scout.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: t.text0, fontSize: 15, fontWeight: 600, letterSpacing: -0.2 }}>{scout.name}</div>
          <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.3 }}>L{scout.level} · {scout.region} · {scout.spec}</div>
        </div>
        <Pill tone={statusTone}>{scout.status}</Pill>
      </div>

      {/* Attribute bars */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px',
        marginTop: 14, paddingTop: 14, borderTop: `1px solid ${t.line}`,
      }}>
        <AttrBar label="Offense"   value={scout.off}/>
        <AttrBar label="Defense"   value={scout.def}/>
        <AttrBar label="Efficiency" value={scout.eff}/>
        <AttrBar label="Potential" value={scout.pot}/>
      </div>

      {/* Badges */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
        {scout.badges.map((b) => (
          <Pill key={b} tone="muted">{b}</Pill>
        ))}
      </div>
    </Card>
  );
}

function AttrBar({ label, value }) {
  const t = useTheme();
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.3, textTransform: 'uppercase' }}>{label}</span>
        <span style={{ color: t.text0, fontSize: 11, fontFamily: window.TOKENS.type.mono }}>{value}</span>
      </div>
      <div style={{ marginTop: 4 }}>
        <Bar value={value} color={value >= 80 ? t.accent : value >= 70 ? t.text1 : t.text3}/>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Assignments
// ─────────────────────────────────────────────────────────────
function AssignmentsScreen({ nav }) {
  const t = useTheme();
  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Assignments" onBack={() => nav.go('scout')}/>

      <div style={{ padding: '0 20px 0' }}>
        <SectionTitle>Active</SectionTitle>
        {window.DATA.assignments.map((a) => (
          <div key={a.id} style={{ marginBottom: 10 }}>
            <Card>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ color: t.text0, fontSize: 14, fontWeight: 500 }}>{a.brief}</div>
                  <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, marginTop: 2 }}>{a.scout} · {a.region}</div>
                </div>
                <Pill tone="muted">ETA {a.eta}</Pill>
              </div>
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
                <Bar value={a.progress * 100}/>
                <span style={{ color: t.text1, fontFamily: window.TOKENS.type.mono, fontSize: 12, minWidth: 36, textAlign: 'right' }}>{Math.round(a.progress * 100)}%</span>
              </div>
            </Card>
          </div>
        ))}
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>New Assignment</SectionTitle>
        <Card>
          <ChoiceRow label="Brief"  value="Hidden gems" options={['Youth prospects','Pro players','Hidden gems','High potential']}/>
          <ChoiceRow label="Position" value="Any" options={['Any','PG','SG','SF','PF','C']}/>
          <ChoiceRow label="Region" value="Spain"  options={['Spain','Europe','S.Am.','Africa','Asia']} last/>
        </Card>
        <div style={{ marginTop: 14 }}>
          <PrimaryButton label="Deploy Scout" sub="Théa Mercier — available"/>
        </div>
      </div>
    </div>
  );
}

// Locally redefine ChoiceRow (each screen file gets its own scope). Light copy
// of the one in screens-week.jsx with a small no-op fallback for read-only use.
function ChoiceRow({ label, value, options, onChange, last }) {
  const t = useTheme();
  const [v, setV] = useState(value);
  return (
    <div style={{ padding: '12px 0', borderBottom: last ? 'none' : `1px solid ${t.line}` }}>
      <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8 }}>{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {options.map((o) => {
          const active = o === v;
          return (
            <button key={o} onClick={() => { setV(o); onChange && onChange(o); }} style={{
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
// Discovered Players
// ─────────────────────────────────────────────────────────────
function DiscoveredScreen({ nav }) {
  const t = useTheme();
  const [filter, setFilter] = useState('All');
  const items = window.DATA.discovered;

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Discovered" eyebrow={`${items.length} prospects`} onBack={() => nav.go('scout')}/>

      {/* Filter chips */}
      <div style={{ padding: '0 20px 6px', display: 'flex', gap: 6, overflowX: 'auto' }}>
        {['All','New','High Fit','Youth','By POT'].map((f) => {
          const active = f === filter;
          return (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '7px 12px', borderRadius: 999, flexShrink: 0,
              background: active ? t.text0 : 'transparent',
              color: active ? t.bg0 : t.text1,
              border: active ? 'none' : `1px solid ${t.line}`,
              cursor: 'pointer', fontFamily: window.TOKENS.type.sans, fontSize: 12, fontWeight: 500,
            }}>{f}</button>
          );
        })}
      </div>

      <div style={{ padding: '8px 20px 0' }}>
        {items.map((d, i) => (
          <div key={d.id} style={{ marginBottom: 10 }}>
            <Card onClick={() => nav.go(`recruit:${d.id}`)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10,
                  background: t.bg3, color: t.text1,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: window.TOKENS.type.mono, fontSize: 11, fontWeight: 600,
                }}>{d.country}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: t.text0, fontSize: 15, fontWeight: 600, letterSpacing: -0.2 }}>{d.name}</span>
                    {(d.newSince === 'today' || d.newSince === '2d') ? <Pill tone="accent">New</Pill> : null}
                  </div>
                  <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.3, marginTop: 2 }}>
                    {d.pos} · Age {d.age} · {d.league}
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0, marginTop: 14, paddingTop: 14, borderTop: `1px solid ${t.line}` }}>
                <MicroLabel label="OVR" value={d.ovrRange}/>
                <MicroLabel label="POT" value={d.potRange}/>
                <MicroLabel label="Conf." value={d.conf}/>
                <MicroLabel label="Fit"  value={d.fit} accent={d.fit === 'High'}/>
              </div>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}

function MicroLabel({ label, value, accent }) {
  const t = useTheme();
  return (
    <div>
      <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 9, letterSpacing: 0.6, textTransform: 'uppercase' }}>{label}</div>
      <div style={{
        color: accent ? t.accent : t.text0,
        fontFamily: window.TOKENS.type.mono, fontSize: 12, fontWeight: 500, marginTop: 4,
      }}>{value}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Recruit Profile (clicked from Discovered)
// ─────────────────────────────────────────────────────────────
function RecruitProfileScreen({ nav, recruitId }) {
  const t = useTheme();
  const r = window.DATA.discovered.find((d) => d.id === recruitId) || window.DATA.discovered[0];

  const strengths = ['Rim finishing', 'Effort & motor', 'Length on switches'];
  const weaknesses = ['Foul prone', 'Free throw shooting'];

  return (
    <div style={{ paddingBottom: 120 }}>
      <TopBar title={r.name} eyebrow={`${r.pos} · ${r.country} · Age ${r.age}`} onBack={() => nav.go('discovered')}/>

      {/* Confidence header */}
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false}>
          <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <BigStat value={r.ovrRange} label="Est. OVR"/>
            <BigStat value={r.potRange} label="Est. POT" accent/>
            <BigStat value={r.conf} label="Confidence"/>
          </div>
          <div style={{ padding: '0 16px 14px' }}>
            <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 6 }}>Scouting progress</div>
            <Bar value={r.conf === 'High' ? 86 : r.conf === 'Medium' ? 55 : 28}/>
          </div>
        </Card>
      </div>

      {/* Strengths / weaknesses */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Read</SectionTitle>
        <Card>
          <div style={{ marginBottom: 12 }}>
            <div style={{ color: t.success, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8 }}>Strengths</div>
            {strengths.map((s) => <BulletLine key={s} text={s} tone="success"/>)}
          </div>
          <div>
            <div style={{ color: t.danger, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8 }}>Risks</div>
            {weaknesses.map((s) => <BulletLine key={s} text={s} tone="danger"/>)}
          </div>
        </Card>
      </div>

      {/* Fit */}
      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Fit With {window.TOKENS.teams[window.DATA.career.team].name}</SectionTitle>
        <Card>
          <KV label="Position need" value="Backup C" mono/>
          <KV label="Scheme match"  value="Motion · Good" mono/>
          <KV label="Locker fit"    value="Strong" mono/>
          <KV label="Cap room"      value="€480k available" mono/>
        </Card>
      </div>

      {/* Actions */}
      <div style={{ padding: '20px 20px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <PrimaryButton label="Add to Recruiting Board" sub="Priority B · Track for offer" onClick={() => nav.go('board')}/>
        <GhostButton label="Scout More — assign follow-up" onClick={() => nav.go('assignments')}/>
      </div>
    </div>
  );
}

function BulletLine({ text, tone }) {
  const t = useTheme();
  const color = tone === 'success' ? t.success : t.danger;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '4px 0' }}>
      <span style={{ marginTop: 6, width: 4, height: 4, borderRadius: 999, background: color, flexShrink: 0 }}/>
      <span style={{ color: t.text0, fontSize: 13 }}>{text}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Recruiting Board
// ─────────────────────────────────────────────────────────────
function BoardScreen({ nav }) {
  const t = useTheme();
  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Recruiting Board" eyebrow={`${window.DATA.board.length} watched`} onBack={() => nav.go('scout')}/>

      <div style={{ padding: '0 20px 0' }}>
        {window.DATA.board.map((b) => (
          <div key={b.id} style={{ marginBottom: 10 }}>
            <Card>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 8,
                  background: b.priority === 'A' ? t.warnSoft : t.bg3,
                  color: b.priority === 'A' ? t.warn : t.text1,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: window.TOKENS.type.mono, fontSize: 13, fontWeight: 600,
                }}>{b.priority}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: t.text0, fontSize: 14, fontWeight: 500 }}>{b.name}</div>
                  <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono }}>{b.pos} · OVR {b.ovr} · {b.need}</div>
                </div>
                <Pill tone={b.status.startsWith('Pursuit') ? 'accent' : 'muted'}>{b.status}</Pill>
              </div>
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.4, textTransform: 'uppercase', minWidth: 60 }}>Interest</span>
                <Bar value={b.interest * 100} color={b.interest >= 0.6 ? t.success : b.interest >= 0.4 ? t.warn : t.text3}/>
                <span style={{ color: t.text1, fontFamily: window.TOKENS.type.mono, fontSize: 11, minWidth: 28, textAlign: 'right' }}>{Math.round(b.interest * 100)}%</span>
              </div>
            </Card>
          </div>
        ))}
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <GhostButton label="Compare top 3 →" onClick={() => {}}/>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Offers / Pursuit
// ─────────────────────────────────────────────────────────────
function OffersScreen({ nav }) {
  const t = useTheme();
  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Offers" eyebrow="Pursuit · Decision" onBack={() => nav.go('scout')}/>

      {/* Pipeline strip */}
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
            <StageBlock label="Watching"  count={1}/>
            <StageBlock label="Pursuit"   count={1} active/>
            <StageBlock label="Negotiate" count={1} active/>
            <StageBlock label="Decision"  count={0}/>
          </div>
        </Card>
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Active Offers</SectionTitle>
        {window.DATA.offers.map((o) => (
          <div key={o.id} style={{ marginBottom: 10 }}>
            <Card>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ color: t.text0, fontSize: 15, fontWeight: 600 }}>{o.target}</div>
                  <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, marginTop: 2 }}>
                    Stage · {o.stage} · Updated {o.updated} ago
                  </div>
                </div>
                <Pill tone={o.stage === 'Negotiating' ? 'accent' : 'muted'}>{o.stage}</Pill>
              </div>
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
                marginTop: 14, paddingTop: 14, borderTop: `1px solid ${t.line}`, gap: 8,
              }}>
                <MicroLabel label="Salary" value={o.salary}/>
                <MicroLabel label="Length" value={o.length}/>
                <MicroLabel label="Conf." value={o.confidence}/>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <GhostButton label="Adjust"/>
                <GhostButton label="Follow up"/>
              </div>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}

function StageBlock({ label, count, active }) {
  const t = useTheme();
  return (
    <div style={{
      padding: 14, borderRight: `1px solid ${t.line}`,
      textAlign: 'center',
    }}>
      <div style={{
        color: active ? t.accent : t.text0,
        fontFamily: window.TOKENS.type.mono, fontSize: 18, fontWeight: 500, letterSpacing: -0.3,
      }}>{count}</div>
      <div style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 4 }}>{label}</div>
    </div>
  );
}

Object.assign(window, {
  ScoutHubScreen, ScoutsScreen, AssignmentsScreen, DiscoveredScreen,
  RecruitProfileScreen, BoardScreen, OffersScreen,
});
