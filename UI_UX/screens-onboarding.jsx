// screens-onboarding.jsx — New Career flow, Save Slots, Settings

// ─────────────────────────────────────────────────────────────
// New Career — multi-step
// ─────────────────────────────────────────────────────────────
function NewCareerScreen({ nav }) {
  const t = useTheme();
  const [step, setStep] = useState(0);
  const [coach, setCoach] = useState({
    name: 'Hans Henriquez',
    personality: 'Tactician',
    background: 'Former Player',
  });
  const [schemes, setSchemes] = useState({
    offense: 'Motion',
    defense: 'Switch',
  });
  const [team, setTeam] = useState(null);

  const steps = ['Coach', 'Schemes', 'Offers', 'Start'];

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar
        title={steps[step]}
        eyebrow={`New Career · ${step + 1} of ${steps.length}`}
        onBack={() => step === 0 ? nav.go('menu') : setStep(step - 1)}
      />

      {/* Progress dots */}
      <div style={{ padding: '0 20px 8px', display: 'flex', gap: 6 }}>
        {steps.map((_, i) => (
          <div key={i} style={{
            flex: 1, height: 3, borderRadius: 999,
            background: i <= step ? t.accent : t.bg3,
          }}/>
        ))}
      </div>

      {step === 0 && <CoachStep coach={coach} setCoach={setCoach}/>}
      {step === 1 && <SchemeStep schemes={schemes} setSchemes={setSchemes}/>}
      {step === 2 && <OffersStep team={team} setTeam={setTeam}/>}
      {step === 3 && <StartStep coach={coach} schemes={schemes} team={team}/>}

      <div style={{ padding: '20px 20px 0' }}>
        {step < steps.length - 1 ? (
          <PrimaryButton
            label={step === 2 ? (team ? 'Sign Contract' : 'Pick a Team First') : 'Continue'}
            disabled={step === 2 && !team}
            onClick={() => setStep(step + 1)}
          />
        ) : (
          <PrimaryButton label="Begin Season" sub="Take this club to opening week" onClick={() => nav.go('dashboard')}/>
        )}
      </div>
    </div>
  );
}

function CoachStep({ coach, setCoach }) {
  const t = useTheme();
  const personalities = [
    { id: 'Disciplinarian', desc: 'Buildig culture. Slow growth, high loyalty.' },
    { id: 'Tactician',      desc: 'Plan first, execute second. Scheme bonuses.' },
    { id: "Players' Coach", desc: 'Trust the room. Morale + chemistry buffs.' },
    { id: 'Builder',        desc: 'Develop young talent at the expense of wins.' },
  ];
  const backgrounds = ['Former Player', 'College Coach', 'Analyst', 'Assistant'];

  return (
    <div style={{ padding: '8px 20px 0' }}>
      <SectionTitle>Identity</SectionTitle>
      <Card>
        <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8 }}>Name</div>
        <input
          value={coach.name}
          onChange={(e) => setCoach({ ...coach, name: e.target.value })}
          style={{
            width: '100%', padding: '10px 12px',
            background: t.bg2, color: t.text0,
            border: `1px solid ${t.line}`, borderRadius: 10,
            fontFamily: window.TOKENS.type.sans, fontSize: 15, fontWeight: 500, outline: 'none',
          }}
        />
        <div style={{ marginTop: 14, color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8 }}>Background</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {backgrounds.map((b) => {
            const active = b === coach.background;
            return (
              <button key={b} onClick={() => setCoach({ ...coach, background: b })} style={{
                padding: '7px 12px',
                background: active ? t.text0 : t.bg2,
                color: active ? t.bg0 : t.text1,
                border: `1px solid ${active ? t.text0 : t.line}`,
                borderRadius: 10, cursor: 'pointer',
                fontFamily: window.TOKENS.type.sans, fontSize: 12, fontWeight: 500,
              }}>{b}</button>
            );
          })}
        </div>
      </Card>

      <div style={{ marginTop: 16 }}>
        <SectionTitle>Personality</SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {personalities.map((p) => {
            const active = p.id === coach.personality;
            return (
              <Card key={p.id} onClick={() => setCoach({ ...coach, personality: p.id })} style={{
                border: `1px solid ${active ? t.accent : t.line}`,
                background: active ? t.accentSoft : t.bg1,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 18, height: 18, borderRadius: 999,
                    border: `1px solid ${active ? t.accent : t.lineStrong}`,
                    background: active ? t.accent : 'transparent',
                  }}/>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: t.text0, fontSize: 14, fontWeight: 600 }}>{p.id}</div>
                    <div style={{ color: t.text2, fontSize: 12, marginTop: 2 }}>{p.desc}</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SchemeStep({ schemes, setSchemes }) {
  const t = useTheme();
  const off = [
    { id: 'Motion',       desc: 'Constant cuts and screens. Rewards IQ + shooting.' },
    { id: 'Pick & Roll',  desc: 'Guard-centric. Punishes drop coverages.' },
    { id: 'Iso Heavy',    desc: 'Empty the side. Star-dependent, low chemistry tax.' },
    { id: 'Pace & Space', desc: 'Five-out. Rewards range and athleticism.' },
  ];
  const def = [
    { id: 'Switch',     desc: 'Length and versatility. Vulnerable to size mismatches.' },
    { id: 'Drop',       desc: 'Protect the paint. Concedes mid-range.' },
    { id: 'Aggressive', desc: 'Trap and rotate. Generates turnovers, gives up corners.' },
    { id: 'Zone',       desc: '2-3 zone. Slows tempo, weak vs shooting.' },
  ];

  return (
    <div style={{ padding: '8px 20px 0' }}>
      <SectionTitle>Offensive Scheme</SectionTitle>
      <SchemeGrid options={off} value={schemes.offense} onChange={(v) => setSchemes({ ...schemes, offense: v })}/>

      <div style={{ marginTop: 16 }}>
        <SectionTitle>Defensive Scheme</SectionTitle>
        <SchemeGrid options={def} value={schemes.defense} onChange={(v) => setSchemes({ ...schemes, defense: v })}/>
      </div>
    </div>
  );
}

function SchemeGrid({ options, value, onChange }) {
  const t = useTheme();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button key={o.id} onClick={() => onChange(o.id)} style={{
            textAlign: 'left',
            background: active ? t.accentSoft : t.bg1,
            border: `1px solid ${active ? t.accent : t.line}`,
            borderRadius: 14, padding: 14, cursor: 'pointer',
            display: 'flex', flexDirection: 'column', gap: 6,
          }}>
            <span style={{ color: active ? t.accent : t.text0, fontSize: 14, fontWeight: 600 }}>{o.id}</span>
            <span style={{ color: t.text2, fontSize: 11, lineHeight: 1.4 }}>{o.desc}</span>
          </button>
        );
      })}
    </div>
  );
}

function OffersStep({ team, setTeam }) {
  const t = useTheme();
  const offers = [
    { code: 'GRA', salary: '€140k', length: '2y', prestige: 2, expectation: 'Avoid relegation', risk: 'Low' },
    { code: 'MUR', salary: '€180k', length: '3y', prestige: 3, expectation: 'Make playoffs',     risk: 'Medium' },
    { code: 'OBR', salary: '€110k', length: '1y', prestige: 1, expectation: 'Develop youth',     risk: 'Low' },
  ];

  return (
    <div style={{ padding: '8px 20px 0' }}>
      <SectionTitle>Contract Offers</SectionTitle>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {offers.map((o) => {
          const tt = window.TOKENS.teams[o.code];
          const active = o.code === team;
          return (
            <Card key={o.code} onClick={() => setTeam(o.code)} style={{
              border: `1px solid ${active ? t.accent : t.line}`,
              background: active ? t.accentSoft : t.bg1,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Monogram code={o.code} size={40}/>
                <div style={{ flex: 1 }}>
                  <div style={{ color: t.text0, fontSize: 15, fontWeight: 600 }}>{tt.name}</div>
                  <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.3, marginTop: 2 }}>OVR {tt.ovr} · {'★'.repeat(o.prestige)}{'☆'.repeat(3 - o.prestige)} Prestige</div>
                </div>
                {active ? <Pill tone="accent">Selected</Pill> : null}
              </div>
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
                marginTop: 14, paddingTop: 14, borderTop: `1px solid ${t.line}`,
              }}>
                <BigStat value={o.salary} label="Salary"/>
                <BigStat value={o.length} label="Term"/>
                <BigStat value={o.risk}   label="Risk"/>
                <BigStat value={o.expectation.split(' ')[0]} label="Goal"/>
              </div>
              <div style={{ color: t.text1, fontSize: 12, marginTop: 12 }}>
                Board: <span style={{ color: t.text0 }}>{o.expectation}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function StartStep({ coach, schemes, team }) {
  const t = useTheme();
  const tt = window.TOKENS.teams[team || 'GRA'];
  return (
    <div style={{ padding: '8px 20px 0' }}>
      <SectionTitle>Confirm</SectionTitle>
      <Card padded={false}>
        <div style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
          <Monogram code={tt.code} size={48}/>
          <div style={{ flex: 1 }}>
            <div style={{ color: t.text0, fontSize: 17, fontWeight: 600 }}>{tt.name}</div>
            <div style={{ color: t.text2, fontSize: 12, fontFamily: window.TOKENS.type.mono, marginTop: 2 }}>{coach.name} · Head Coach</div>
          </div>
        </div>
        <div style={{ borderTop: `1px solid ${t.line}` }}>
          <div style={{ padding: '4px 16px' }}>
            <KV label="Personality" value={coach.personality}/>
            <KV label="Background"  value={coach.background}/>
            <KV label="Offense"     value={schemes.offense}/>
            <KV label="Defense"     value={schemes.defense}/>
          </div>
        </div>
      </Card>
      <div style={{ marginTop: 14, color: t.text1, fontSize: 13, lineHeight: 1.5 }}>
        Season 1 opens against <span style={{ color: t.text0 }}>Girona</span>. You have <span style={{ color: t.text0 }}>3 days</span> to set your rotation, build a game plan, and meet the squad.
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Save Slots / Load Career
// ─────────────────────────────────────────────────────────────
function SaveSlotsScreen({ nav }) {
  const t = useTheme();
  const slots = [
    { id: 1, team: 'GRA', coach: 'Hans Henriquez', season: 1, week: 4, record: '2–1', updated: 'Just now',  active: true },
    { id: 2, team: 'BAS', coach: 'Lola García',    season: 3, week: 18, record: '12–6', updated: '3 days ago' },
    { id: 3, team: null },
    { id: 4, team: null },
  ];

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Saves" eyebrow="Load · Manage" onBack={() => nav.go('menu')}/>

      <div style={{ padding: '0 20px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {slots.map((s) => s.team ? (
          <Card key={s.id} onClick={() => nav.go('dashboard')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Monogram code={s.team} size={42}/>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ color: t.text0, fontSize: 15, fontWeight: 600 }}>{window.TOKENS.teams[s.team].name}</span>
                  {s.active ? <Pill tone="accent">Latest</Pill> : null}
                </div>
                <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.3, marginTop: 2 }}>
                  {s.coach} · S{s.season} Wk{s.week} · {s.record}
                </div>
              </div>
              <div style={{ color: t.text2, fontSize: 11, fontFamily: window.TOKENS.type.mono }}>{s.updated}</div>
            </div>
          </Card>
        ) : (
          <Card key={s.id} style={{ border: `1px dashed ${t.lineStrong}`, background: 'transparent' }} onClick={() => nav.go('new-career')}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 12,
                border: `1px dashed ${t.lineStrong}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: t.text2, fontSize: 18,
              }}>+</div>
              <div style={{ flex: 1, color: t.text2, fontSize: 13 }}>Empty slot · Start a new career</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Settings
// ─────────────────────────────────────────────────────────────
function SettingsScreen({ nav }) {
  const t = useTheme();
  const [speed, setSpeed] = useState('Normal');
  const [diff, setDiff] = useState('Pro');
  const [autosave, setAutosave] = useState(true);
  const [haptics, setHaptics] = useState(true);
  const [animations, setAnimations] = useState(true);

  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="Settings" onBack={() => nav.go('menu')}/>

      <div style={{ padding: '0 20px 0' }}>
        <SectionTitle>Gameplay</SectionTitle>
        <Card>
          <ChoiceRowLocal label="Sim Speed" value={speed} options={['Slow','Normal','Fast','Instant']} onChange={setSpeed}/>
          <ChoiceRowLocal label="Difficulty" value={diff} options={['Rookie','Pro','Veteran','Hall of Fame']} onChange={setDiff} last/>
        </Card>
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Saves</SectionTitle>
        <Card padded={false}>
          <ToggleRow label="Auto-save after each week" value={autosave} onChange={setAutosave}/>
          <NavRow title="Manage Save Slots" sub="2 of 4 used" onClick={() => nav.go('saves')} last/>
        </Card>
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>Interface</SectionTitle>
        <Card padded={false}>
          <ToggleRow label="Haptics" value={haptics} onChange={setHaptics}/>
          <ToggleRow label="Animations" value={animations} onChange={setAnimations} last/>
        </Card>
      </div>

      <div style={{ padding: '18px 20px 0' }}>
        <SectionTitle>About</SectionTitle>
        <Card padded={false}>
          <NavRow title="Credits" sub="The team behind the sim"/>
          <NavRow title="Acknowledgements" sub="Open source · data sources" last/>
        </Card>
      </div>
    </div>
  );
}

function ToggleRow({ label, value, onChange, last }) {
  const t = useTheme();
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 14px',
      borderBottom: last ? 'none' : `1px solid ${t.line}`,
    }}>
      <span style={{ flex: 1, color: t.text0, fontSize: 14, fontWeight: 500 }}>{label}</span>
      <button onClick={() => onChange(!value)} style={{
        width: 44, height: 26, borderRadius: 999,
        background: value ? t.accent : t.bg3, border: 'none', position: 'relative', cursor: 'pointer',
        transition: 'background 0.15s',
      }}>
        <span style={{
          position: 'absolute', top: 3, left: value ? 21 : 3,
          width: 20, height: 20, borderRadius: 999,
          background: '#fff', transition: 'left 0.15s',
        }}/>
      </button>
    </div>
  );
}

function ChoiceRowLocal({ label, value, options, onChange, last }) {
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

Object.assign(window, { NewCareerScreen, SaveSlotsScreen, SettingsScreen });
