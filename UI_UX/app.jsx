// app.jsx — entry point. Manages route + theme + tweaks. Renders the iPhone frame.

const { useState: useStateApp, useEffect: useEffectApp, useMemo: useMemoApp } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "dark": true,
  "accent": "clay",
  "density": "regular",
  "showNavLabels": true
}/*EDITMODE-END*/;

function buildTheme(tw) {
  const base = window.TOKENS.palette[tw.dark ? 'dark' : 'light'];
  const accent = window.TOKENS.accents[tw.accent] || window.TOKENS.accents.clay;
  const a = tw.dark ? accent.dark : accent.light;
  // Build soft accent at ~14% opacity
  const hexToRgba = (hex, alpha) => {
    const h = hex.replace('#', '');
    const r = parseInt(h.substring(0, 2), 16);
    const g = parseInt(h.substring(2, 4), 16);
    const b = parseInt(h.substring(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  };
  return {
    ...base,
    accent: a,
    accentSoft: hexToRgba(a, tw.dark ? 0.14 : 0.10),
  };
}

function App() {
  const [tw, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const theme = useMemoApp(() => buildTheme(tw), [tw]);

  // Expose theme globally so child components can read in renders
  window.__theme = theme;
  useEffectApp(() => { window.__theme = theme; }, [theme]);

  // Route state. Pages and subroutes encoded as strings for simplicity.
  const [route, setRoute] = useStateApp('menu');
  const nav = useMemoApp(() => ({
    go: (r) => setRoute(r),
    current: route,
  }), [route]);

  // Weekly state — tracks pipeline progression
  const [weekState, setWeekState] = useStateApp({
    rotation: 'done',
    plan:     'current',
    sim:      'locked',
    recap:    'locked',
    adv:      'locked',
  });

  // Determine bottom-nav active tab from current route
  const activeTab = (() => {
    if (route.startsWith('team') || route.startsWith('player') || route === 'development') return 'team';
    if (['week','prepare','simulate','recap','scheduled','history'].includes(route))   return 'week';
    if (['scout','scouts','assignments','discovered','board','offers'].includes(route) || route.startsWith('recruit')) return 'scout';
    if (['league','schedule','roundup'].includes(route)) return 'league';
    return 'dashboard';
  })();

  // Map a tab tap to a destination
  const tabTo = (k) => {
    if (k === 'dashboard') return setRoute('dashboard');
    if (k === 'team')      return setRoute('team:roster');
    if (k === 'week')      return setRoute('week');
    if (k === 'scout')     return setRoute('scout');
    if (k === 'league')    return setRoute('league');
  };

  // Render the active screen
  let screen;
  if (route === 'menu')           screen = <MainMenuScreen     nav={nav}/>;
  else if (route === 'dashboard') screen = <DashboardScreen    nav={nav}/>;
  else if (route === 'week')      screen = <WeeklyHubScreen    nav={nav} weekState={weekState}/>;
  else if (route === 'prepare')   screen = <PrepareGameScreen  nav={nav} weekState={weekState} setWeekState={setWeekState}/>;
  else if (route === 'simulate')  screen = <SimulateGameScreen nav={nav} weekState={weekState} setWeekState={setWeekState}/>;
  else if (route === 'recap')     screen = <RecapScreen        nav={nav} weekState={weekState} setWeekState={setWeekState}/>;
  else if (route.startsWith('team:'))    screen = <TeamHubScreen    nav={nav} sub={route.split(':')[1]}/>;
  else if (route.startsWith('player:'))  screen = <PlayerProfileScreen nav={nav} playerId={route.split(':')[1]}/>;
  else if (route === 'rotation') screen = <TeamHubScreen      nav={nav} sub="rot"/>;
  else if (route === 'scout')        screen = <ScoutHubScreen     nav={nav}/>;
  else if (route === 'scouts')       screen = <ScoutsScreen       nav={nav}/>;
  else if (route === 'assignments')  screen = <AssignmentsScreen  nav={nav}/>;
  else if (route === 'discovered')   screen = <DiscoveredScreen   nav={nav}/>;
  else if (route === 'board')        screen = <BoardScreen        nav={nav}/>;
  else if (route === 'offers')       screen = <OffersScreen       nav={nav}/>;
  else if (route.startsWith('recruit:')) screen = <RecruitProfileScreen nav={nav} recruitId={route.split(':')[1]}/>;
  else if (route === 'league')   screen = <LeagueScreen nav={nav}/>;
  else if (route === 'new-career')  screen = <NewCareerScreen   nav={nav}/>;
  else if (route === 'saves')       screen = <SaveSlotsScreen   nav={nav}/>;
  else if (route === 'settings')    screen = <SettingsScreen    nav={nav}/>;
  else if (route === 'history')     screen = <GameHistoryScreen nav={nav}/>;
  else if (route === 'schedule')    screen = <ScheduleScreen    nav={nav}/>;
  else if (route === 'roundup')     screen = <WeeklyRoundupScreen nav={nav}/>;
  else if (route === 'development') screen = <DevelopmentScreen nav={nav}/>;
  else if (route === 'scheduled')   screen = <ScheduledGameScreen nav={nav}/>;
  else screen = <DashboardScreen nav={nav}/>;

  // Show bottom nav on all main hubs, hide on Main Menu + deep modals
  const hideNav = ['menu','simulate','prepare','new-career','saves','settings'].includes(route) || route.startsWith('player') || route.startsWith('recruit');

  return (
    <>
      <div className="stage">
        <IOSDevice dark={tw.dark}>
          <div style={{
            position: 'relative', width: '100%', height: '100%',
            background: theme.bg0, color: theme.text0,
            fontFamily: window.TOKENS.type.sans,
          }}>
            <div style={{ height: '100%', overflowY: 'auto', overflowX: 'hidden' }}>
              {screen}
            </div>
            {!hideNav ? (
              <BottomNav active={activeTab} onChange={tabTo} showLabels={tw.showNavLabels}/>
            ) : null}
          </div>
        </IOSDevice>
      </div>

      <TweaksPanel title="Tweaks">
        <TweakSection label="Theme"/>
        <TweakToggle label="Dark mode" value={tw.dark}
                     onChange={(v) => setTweak('dark', v)}/>
        <TweakRadio label="Accent" value={tw.accent}
                    options={[
                      { value: 'clay',   label: 'Clay'  },
                      { value: 'cobalt', label: 'Cobalt'},
                      { value: 'olive',  label: 'Olive' },
                      { value: 'plum',   label: 'Plum'  },
                    ]}
                    onChange={(v) => setTweak('accent', v)}/>
        <TweakSection label="Layout"/>
        <TweakToggle label="Show nav labels" value={tw.showNavLabels}
                     onChange={(v) => setTweak('showNavLabels', v)}/>
        <TweakSection label="Jump to"/>
        <TweakButton label="Main Menu" onClick={() => setRoute('menu')}/>
        <TweakButton label="New Career" onClick={() => setRoute('new-career')} secondary/>
        <TweakButton label="Save Slots" onClick={() => setRoute('saves')} secondary/>
        <TweakButton label="Settings" onClick={() => setRoute('settings')} secondary/>
        <TweakButton label="Dashboard" onClick={() => setRoute('dashboard')} secondary/>
        <TweakButton label="Weekly Hub" onClick={() => setRoute('week')} secondary/>
        <TweakButton label="Simulate Demo" onClick={() => setRoute('simulate')} secondary/>
        <TweakButton label="Game History" onClick={() => setRoute('history')} secondary/>
        <TweakButton label="Schedule" onClick={() => setRoute('schedule')} secondary/>
        <TweakButton label="Weekly Roundup" onClick={() => setRoute('roundup')} secondary/>
        <TweakButton label="Development" onClick={() => setRoute('development')} secondary/>
        <TweakButton label="Scouting Hub" onClick={() => setRoute('scout')} secondary/>
      </TweaksPanel>
    </>
  );
}

// Minimal league table screen (referenced by bottom nav)
function LeagueScreen({ nav }) {
  const t = useTheme();
  const rows = window.DATA.leagueTable;
  return (
    <div style={{ paddingBottom: 110 }}>
      <TopBar title="League" eyebrow="Spanish Pro · Standings" onBack={() => nav.go('dashboard')}/>
      <div style={{ padding: '0 20px 14px', display: 'flex', gap: 8 }}>
        <button onClick={() => nav.go('roundup')} style={{
          flex: 1, padding: '12px 14px', background: t.bg1, border: `1px solid ${t.line}`,
          borderRadius: 14, cursor: 'pointer', textAlign: 'left', color: t.text0,
          fontFamily: window.TOKENS.type.sans,
        }}>
          <div style={{ color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase' }}>Last Week</div>
          <div style={{ fontSize: 13, fontWeight: 500, marginTop: 4 }}>Roundup →</div>
        </button>
        <button onClick={() => nav.go('schedule')} style={{
          flex: 1, padding: '12px 14px', background: t.bg1, border: `1px solid ${t.line}`,
          borderRadius: 14, cursor: 'pointer', textAlign: 'left', color: t.text0,
          fontFamily: window.TOKENS.type.sans,
        }}>
          <div style={{ color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono, letterSpacing: 0.6, textTransform: 'uppercase' }}>Season</div>
          <div style={{ fontSize: 13, fontWeight: 500, marginTop: 4 }}>Full Schedule →</div>
        </button>
      </div>
      <div style={{ padding: '0 20px 0' }}>
        <Card padded={false}>
          <div style={{
            display: 'grid', gridTemplateColumns: '24px 1fr 28px 28px 48px',
            padding: '10px 14px', borderBottom: `1px solid ${t.line}`, gap: 8,
          }}>
            {['#','Team','W','L','PD'].map((h, i) => (
              <span key={h} style={{
                color: t.text2, fontSize: 10, fontFamily: window.TOKENS.type.mono,
                letterSpacing: 0.5, textTransform: 'uppercase',
                textAlign: i >= 2 ? 'right' : 'left',
              }}>{h}</span>
            ))}
          </div>
          {rows.map((r, i) => {
            const team = window.TOKENS.teams[r.team];
            const isMe = r.team === window.DATA.career.team;
            return (
              <div key={r.team} style={{
                display: 'grid', gridTemplateColumns: '24px 1fr 28px 28px 48px',
                padding: '10px 14px', gap: 8, alignItems: 'center',
                background: isMe ? t.accentSoft : 'transparent',
                borderBottom: i === rows.length - 1 ? 'none' : `1px solid ${t.line}`,
              }}>
                <span style={{ color: t.text2, fontFamily: window.TOKENS.type.mono, fontSize: 12 }}>{i + 1}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <Monogram code={r.team} size={22}/>
                  <span style={{ color: isMe ? t.accent : t.text0, fontSize: 13, fontWeight: isMe ? 600 : 500, whiteSpace: 'nowrap' }}>{team.name}</span>
                </div>
                <span style={{ color: t.text0, fontFamily: window.TOKENS.type.mono, fontSize: 13, textAlign: 'right' }}>{r.w}</span>
                <span style={{ color: t.text1, fontFamily: window.TOKENS.type.mono, fontSize: 13, textAlign: 'right' }}>{r.l}</span>
                <span style={{
                  color: r.pd.startsWith('+') ? t.success : t.danger,
                  fontFamily: window.TOKENS.type.mono, fontSize: 12, textAlign: 'right',
                }}>{r.pd}</span>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}

Object.assign(window, { App });

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
