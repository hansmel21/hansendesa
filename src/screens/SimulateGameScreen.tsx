import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import AppShell from '../components/AppShell';
import type { SimpleGameSimulationResult } from '../engine/simpleGameSimulationEngine';
import { getCompletedGameResultForWeek, getScheduledGamePreview } from '../engine/scheduleEngine';
import type { CareerSave } from '../models/CareerSave';
import type { PlayByPlayEvent, SimpleScheduledGameResult } from '../models/Game';
import { getSelectedTeamFromCareerSave } from '../state/careerStore';
import { C, FONT_MONO } from '../theme';

// ─── Speed ────────────────────────────────────────────────────────────────────
const SPEEDS = { Slow: 600, Normal: 280, Fast: 90 } as const;
type SpeedLabel = keyof typeof SPEEDS;

// ─── Court pixel constants (CW × CH canvas, basket near bottom) ───────────────
const CW = 300;
const CH = 192;
const BX = CW / 2;
const BY = 172;
const BASELINE_Y = 187;
const PAINT_L = 110;
const PAINT_R = 190;
const PAINT_TOP = 130;
const FT_R = 30;
const THREE_R = 95;
const CORNER_Y = BY;
const RESTRICTED_R = 16;
const BASKET_XY = { x: BX, y: BY + 2 };

// ─── Formations ──────────────────────────────────────────────────────────────
type Spot = { x: number; y: number };
type Spots = Spot[];
interface FormationSet { off: Spots; def: Spots }
function sp(x: number, y: number): Spot { return { x, y }; }

const FORMATIONS: Record<string, FormationSet> = {
  halfCourtSet: { off: [sp(0.50,0.22),sp(0.16,0.32),sp(0.84,0.32),sp(0.30,0.62),sp(0.70,0.62)], def: [sp(0.50,0.45),sp(0.22,0.54),sp(0.78,0.54),sp(0.35,0.74),sp(0.65,0.74)] },
  threeWing:    { off: [sp(0.50,0.24),sp(0.08,0.40),sp(0.92,0.40),sp(0.28,0.55),sp(0.72,0.55)], def: [sp(0.10,0.40),sp(0.90,0.40),sp(0.50,0.52),sp(0.34,0.68),sp(0.66,0.68)] },
  threeTop:     { off: [sp(0.50,0.18),sp(0.15,0.30),sp(0.85,0.30),sp(0.28,0.58),sp(0.72,0.58)], def: [sp(0.50,0.32),sp(0.20,0.42),sp(0.80,0.42),sp(0.35,0.68),sp(0.65,0.68)] },
  insideAttack: { off: [sp(0.50,0.25),sp(0.14,0.38),sp(0.86,0.38),sp(0.38,0.68),sp(0.62,0.68)], def: [sp(0.50,0.42),sp(0.20,0.52),sp(0.80,0.52),sp(0.36,0.76),sp(0.64,0.76)] },
  lowPost:      { off: [sp(0.50,0.28),sp(0.14,0.40),sp(0.86,0.40),sp(0.32,0.72),sp(0.68,0.72)], def: [sp(0.50,0.44),sp(0.22,0.54),sp(0.78,0.54),sp(0.33,0.78),sp(0.67,0.78)] },
  pickAndRoll:  { off: [sp(0.48,0.28),sp(0.14,0.30),sp(0.86,0.30),sp(0.52,0.44),sp(0.36,0.62)], def: [sp(0.50,0.42),sp(0.18,0.38),sp(0.82,0.38),sp(0.48,0.60),sp(0.38,0.72)] },
  fastBreak:    { off: [sp(0.50,0.12),sp(0.22,0.20),sp(0.78,0.20),sp(0.38,0.46),sp(0.62,0.46)], def: [sp(0.50,0.35),sp(0.28,0.45),sp(0.72,0.45),sp(0.40,0.65),sp(0.60,0.65)] },
  rebound:      { off: [sp(0.50,0.35),sp(0.18,0.42),sp(0.82,0.42),sp(0.36,0.66),sp(0.64,0.66)], def: [sp(0.50,0.45),sp(0.22,0.52),sp(0.78,0.52),sp(0.34,0.72),sp(0.66,0.72)] },
  freeThrow:    { off: [sp(0.50,0.68),sp(0.28,0.72),sp(0.72,0.72),sp(0.22,0.56),sp(0.78,0.56)], def: [sp(0.36,0.74),sp(0.64,0.74),sp(0.44,0.82),sp(0.56,0.82),sp(0.50,0.40)] },
};

const POS_LABELS = ['PG','SG','SF','PF','C'];

function getFormationKey(event: PlayByPlayEvent): string {
  if (event.action === 'freeThrows') return 'freeThrow';
  if (event.action === 'offensiveRebound') return 'rebound';
  if (event.isFastBreak) return 'fastBreak';
  if (event.zone === 'threePointer') { const d = (event.description||'').toLowerCase(); return d.includes('wing')||d.includes('corner') ? 'threeWing' : 'threeTop'; }
  if (event.zone === 'atRim') return 'insideAttack';
  if (event.zone === 'lowPost') return 'lowPost';
  return 'halfCourtSet';
}

function getShotOriginPx(event: PlayByPlayEvent): { x: number; y: number } {
  if (event.action === 'freeThrows') return { x: BX, y: PAINT_TOP };
  if (event.zone === 'threePointer') {
    const d = (event.description||'').toLowerCase();
    if (d.includes('wing')||d.includes('corner')) return d.includes('left') ? { x: 32, y: BY-18 } : { x: CW-32, y: BY-18 };
    return { x: BX, y: BY-THREE_R+4 };
  }
  if (event.zone === 'lowPost') return { x: PAINT_L+14, y: BY-6 };
  if (event.zone === 'atRim') return { x: BX, y: BY-20 };
  return { x: PAINT_L-10, y: PAINT_TOP+16 };
}

function getShotResultPx(action: string): { x: number; y: number } {
  if (action === 'madeThree' || action === 'madeTwo' || action === 'freeThrows') return BASKET_XY;
  if (action === 'offensiveRebound') return { x: BX-14, y: BY-22 };
  return { x: BX+8, y: BY-30 };
}

// ─── rAF animation engine ────────────────────────────────────────────────────
interface Vec2 { x: number; y: number }
interface DotRef { pos: Vec2; target: Vec2; av: Animated.ValueXY; }
interface BallRef { pos: Vec2; av: Animated.ValueXY; fixedTarget: Vec2|null; trackedDot: DotRef|null; }

function makeDotRef(x: number, y: number): DotRef {
  const px = { x: x*CW, y: y*CH };
  return { pos: {...px}, target: {...px}, av: new Animated.ValueXY(px) };
}
function makeDotRefs(spots: Spots): DotRef[] { return spots.map((s) => makeDotRef(s.x, s.y)); }
function makeBallRef(rx: number, ry: number): BallRef {
  const px = { x: rx*CW, y: ry*CH };
  return { pos: {...px}, av: new Animated.ValueXY(px), fixedTarget: null, trackedDot: null };
}

const LERP_DOT = 0.11;
const LERP_BALL = 0.16;

function tickRefs(yourDots: DotRef[], oppDots: DotRef[], ball: BallRef) {
  for (const d of yourDots) { d.pos.x += (d.target.x-d.pos.x)*LERP_DOT; d.pos.y += (d.target.y-d.pos.y)*LERP_DOT; d.av.setValue(d.pos); }
  for (const d of oppDots)  { d.pos.x += (d.target.x-d.pos.x)*LERP_DOT; d.pos.y += (d.target.y-d.pos.y)*LERP_DOT; d.av.setValue(d.pos); }
  const bt = ball.fixedTarget ?? ball.trackedDot?.pos ?? ball.pos;
  ball.pos.x += (bt.x-ball.pos.x)*LERP_BALL;
  ball.pos.y += (bt.y-ball.pos.y)*LERP_BALL;
  ball.av.setValue(ball.pos);
}

// ─── SVG Court ───────────────────────────────────────────────────────────────
const COURT_BG = '#0d1f0d';
const LINE_DIM  = '#1a3a1a';
const LINE_MID  = '#245a24';
const LINE_MAIN = '#2e7a2e';

function SvgCourt() {
  const threeArcPath = [`M ${BX-THREE_R} ${BASELINE_Y}`,`L ${BX-THREE_R} ${CORNER_Y}`,`A ${THREE_R} ${THREE_R} 0 0 0 ${BX+THREE_R} ${CORNER_Y}`,`L ${BX+THREE_R} ${BASELINE_Y}`].join(' ');
  const ftUpperArc = `M ${BX-FT_R} ${PAINT_TOP} A ${FT_R} ${FT_R} 0 0 1 ${BX+FT_R} ${PAINT_TOP}`;
  const ftLowerArc = `M ${BX-FT_R} ${PAINT_TOP} A ${FT_R} ${FT_R} 0 0 0 ${BX+FT_R} ${PAINT_TOP}`;
  const raArc = `M ${BX-RESTRICTED_R} ${BY} A ${RESTRICTED_R} ${RESTRICTED_R} 0 0 0 ${BX+RESTRICTED_R} ${BY}`;
  return (
    <Svg width={CW} height={CH} style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={CW} height={CH} fill={COURT_BG} rx={8} />
      <Rect x={1} y={1} width={CW-2} height={CH-2} fill="none" stroke={LINE_DIM} strokeWidth={1.5} rx={7} />
      <Line x1={4} y1={4} x2={CW-4} y2={4} stroke={LINE_DIM} strokeWidth={1} />
      <Rect x={PAINT_L} y={PAINT_TOP} width={PAINT_R-PAINT_L} height={BASELINE_Y-PAINT_TOP} fill="#112211" stroke={LINE_MAIN} strokeWidth={1.5} />
      {[0.28,0.55,0.78].map((t) => { const ty = PAINT_TOP+(BASELINE_Y-PAINT_TOP)*t; return (<G key={t}><Line x1={PAINT_L-5} y1={ty} x2={PAINT_L} y2={ty} stroke={LINE_MID} strokeWidth={1} /><Line x1={PAINT_R} y1={ty} x2={PAINT_R+5} y2={ty} stroke={LINE_MID} strokeWidth={1} /></G>); })}
      <Path d={ftUpperArc} fill="none" stroke={LINE_MID} strokeWidth={1.5} />
      <Path d={ftLowerArc} fill="none" stroke={LINE_MID} strokeWidth={1.5} strokeDasharray="4 4" />
      <Path d={threeArcPath} fill="none" stroke={LINE_MAIN} strokeWidth={1.5} />
      <Path d={raArc} fill="none" stroke={LINE_DIM} strokeWidth={1.2} />
      <Line x1={4} y1={BASELINE_Y} x2={CW-4} y2={BASELINE_Y} stroke={LINE_MAIN} strokeWidth={1.5} />
      <Line x1={BX-18} y1={BY+9} x2={BX+18} y2={BY+9} stroke="#c8922a" strokeWidth={2.5} strokeLinecap="round" />
      <Circle cx={BX} cy={BY+2} r={5.5} fill="none" stroke="#ff7700" strokeWidth={2} />
    </Svg>
  );
}

const DOT_R = 7;
const BALL_R = 5;
interface CourtViewProps { yourDots: DotRef[]; oppDots: DotRef[]; ball: BallRef; yourColor: string; }

function CourtView({ yourDots, oppDots, ball, yourColor }: CourtViewProps) {
  const DD = DOT_R*2; const BD = BALL_R*2;
  return (
    <View style={cStyles.court}>
      <SvgCourt />
      {oppDots.map((d,i) => (<Animated.View key={`opp-${i}`} style={[cStyles.dot,{width:DD,height:DD,borderRadius:DOT_R,backgroundColor:'#4a5a6e',borderColor:'#7a8a9e',left:Animated.subtract(d.av.x,DOT_R),top:Animated.subtract(d.av.y,DOT_R)}]}><Text style={cStyles.dotLabel}>{POS_LABELS[i]}</Text></Animated.View>))}
      {yourDots.map((d,i) => (<Animated.View key={`your-${i}`} style={[cStyles.dot,{width:DD,height:DD,borderRadius:DOT_R,backgroundColor:yourColor,borderColor:'#ffffff55',left:Animated.subtract(d.av.x,DOT_R),top:Animated.subtract(d.av.y,DOT_R)}]}><Text style={cStyles.dotLabel}>{POS_LABELS[i]}</Text></Animated.View>))}
      <Animated.View style={[cStyles.ball,{width:BD,height:BD,borderRadius:BALL_R,left:Animated.subtract(ball.av.x,BALL_R),top:Animated.subtract(ball.av.y,BALL_R)}]} />
    </View>
  );
}

const cStyles = StyleSheet.create({
  court: { width:CW, height:CH, backgroundColor:COURT_BG, borderRadius:8, overflow:'hidden', position:'relative' },
  dot: { position:'absolute', borderWidth:1.5, alignItems:'center', justifyContent:'center', elevation:3 },
  dotLabel: { color:'#fff', fontSize:5, fontWeight:'800', fontFamily:FONT_MONO, lineHeight:6 },
  ball: { position:'absolute', backgroundColor:'#ff8800', borderWidth:1.5, borderColor:'#cc4400', zIndex:20, elevation:6 },
});

// ─── Screen ───────────────────────────────────────────────────────────────────
interface SimulateGameScreenProps {
  careerSave: CareerSave;
  onBackToPrepareGame: () => void;
  onBackToWeeklySummary: () => void;
  onSimulateGame: () => Promise<SimpleGameSimulationResult>;
  onOpenPostGameRecap: () => void;
  statusMessage?: string | null;
}

function BackArrow() {
  return (<View style={{ width:0, height:0, borderTopWidth:5, borderBottomWidth:5, borderRightWidth:8, borderTopColor:'transparent', borderBottomColor:'transparent', borderRightColor:C.text0 }} />);
}

function Monogram({ name, color }: { name: string; color: string }) {
  return (<View style={[styles.monogram,{backgroundColor:color}]}><Text style={styles.monogramText}>{name.slice(0,3).toUpperCase()}</Text></View>);
}

function SimSide({ name, color, score, isLeading, alignRight=false }: { name:string; color:string; score:number; isLeading:boolean; alignRight?:boolean }) {
  return (
    <View style={[styles.simSide, alignRight ? styles.simSideReverse : null]}>
      <Monogram name={name} color={color} />
      <View style={{ minWidth:0, alignItems: alignRight ? 'flex-end' : 'flex-start' }}>
        <Text style={[styles.sideScore,{color: isLeading ? C.text0 : C.text1}]}>{score}</Text>
        <Text style={styles.sideCode}>{name.slice(0,3).toUpperCase()}</Text>
      </View>
    </View>
  );
}

export default function SimulateGameScreen({ careerSave, onBackToPrepareGame, onBackToWeeklySummary, onSimulateGame, onOpenPostGameRecap, statusMessage }: SimulateGameScreenProps) {
  const preview = useMemo(() => getScheduledGamePreview(careerSave), [careerSave]);
  const selectedTeam = useMemo(() => getSelectedTeamFromCareerSave(careerSave), [careerSave]);
  const completedGame = useMemo(() => getCompletedGameResultForWeek(careerSave, careerSave.state.week), [careerSave]);

  const [quarter, setQuarter] = useState(completedGame ? 4 : 1);
  const [clock, setClock] = useState(completedGame ? '00:00' : '10:00');
  const [usScore, setUsScore] = useState(() => { if (!completedGame||!selectedTeam) return 0; return completedGame.homeTeamId===selectedTeam.id ? completedGame.homeScore : completedGame.awayScore; });
  const [oppScore, setOppScore] = useState(() => { if (!completedGame||!selectedTeam) return 0; return completedGame.homeTeamId===selectedTeam.id ? completedGame.awayScore : completedGame.homeScore; });
  const [feed, setFeed] = useState<PlayByPlayEvent[]>(completedGame?.playByPlay || []);
  const [feedIndex, setFeedIndex] = useState(-1);
  const [isRunning, setIsRunning] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [done, setDone] = useState(Boolean(completedGame));
  const [gameResult, setGameResult] = useState<SimpleScheduledGameResult|null>(completedGame||null);
  const [activeQuarter, setActiveQuarter] = useState<'all'|number>('all');
  const [speed, setSpeed] = useState<SpeedLabel>('Normal');
  const feedScrollRef = useRef<ScrollView>(null);

  const selectedTeamName = selectedTeam?.name || 'Selected Team';
  const opponentName = preview?.opponentTeamName || 'Opponent';
  const selectedTeamColor = selectedTeam?.primaryColor ?? C.accent;

  const yourDots = useRef<DotRef[]>(makeDotRefs(FORMATIONS.halfCourtSet.off));
  const oppDots = useRef<DotRef[]>(makeDotRefs(FORMATIONS.halfCourtSet.def));
  const ball = useRef<BallRef>(makeBallRef(0.5, 0.35));
  const rafId = useRef<ReturnType<typeof requestAnimationFrame>|null>(null);
  const [courtKey, setCourtKey] = useState(0);

  const rafLoop = useCallback(() => { tickRefs(yourDots.current, oppDots.current, ball.current); rafId.current = requestAnimationFrame(rafLoop); }, []);

  useEffect(() => {
    if (!done) { rafId.current = requestAnimationFrame(rafLoop); }
    return () => { if (rafId.current !== null) cancelAnimationFrame(rafId.current); };
  }, [done, rafLoop, courtKey]);

  function applyEventToCourt(event: PlayByPlayEvent, selectedTeamId: string, tickMs: number) {
    const fm = FORMATIONS[getFormationKey(event)] ?? FORMATIONS.halfCourtSet;
    const selectedOnOffense = event.teamId === selectedTeamId;
    const yourSpots = selectedOnOffense ? fm.off : fm.def;
    const oppSpots  = selectedOnOffense ? fm.def : fm.off;
    for (let i=0; i<yourDots.current.length; i+=1) { const s=yourSpots[i]??yourSpots[yourSpots.length-1]; yourDots.current[i].target={x:s.x*CW,y:s.y*CH}; }
    for (let i=0; i<oppDots.current.length; i+=1)  { const s=oppSpots[i]??oppSpots[oppSpots.length-1];   oppDots.current[i].target={x:s.x*CW,y:s.y*CH}; }
    const carrierIdx = typeof event.ballCarrierIndex==='number' ? event.ballCarrierIndex : 0;
    const offDots = selectedOnOffense ? yourDots.current : oppDots.current;
    const defDots = selectedOnOffense ? oppDots.current  : yourDots.current;
    const isShotEvent = event.action==='madeTwo'||event.action==='madeThree'||event.action==='missedTwo'||event.action==='missedThree';
    if (event.action==='steal')           { ball.current.fixedTarget=null; ball.current.trackedDot=defDots[carrierIdx]??defDots[0]; return; }
    if (event.action==='turnover')        { ball.current.fixedTarget=null; ball.current.trackedDot=offDots[carrierIdx]??offDots[0]; return; }
    if (event.action==='freeThrows')      { ball.current.fixedTarget={x:BX,y:PAINT_TOP}; ball.current.trackedDot=null; return; }
    if (event.action==='offensiveRebound'){ ball.current.fixedTarget=null; ball.current.trackedDot=offDots[carrierIdx]??offDots[0]; return; }
    if (event.action==='block'||(!isShotEvent&&event.action!=='offensiveRebound')) { ball.current.fixedTarget=null; ball.current.trackedDot=defDots[carrierIdx]??defDots[0]; return; }
    if (isShotEvent) {
      ball.current.fixedTarget=null; ball.current.trackedDot=offDots[carrierIdx]??offDots[0];
      const shotOrigin=getShotOriginPx(event); const shotResult=getShotResultPx(event.action);
      setTimeout(()=>{ ball.current.fixedTarget=shotOrigin; ball.current.trackedDot=null; }, Math.round(tickMs*0.28));
      setTimeout(()=>{ ball.current.fixedTarget=shotResult; }, Math.round(tickMs*0.58));
      return;
    }
    ball.current.fixedTarget=null; ball.current.trackedDot=offDots[0];
  }

  function applyPlayEvent(event: PlayByPlayEvent, selectedTeamId: string, gr: SimpleScheduledGameResult) {
    setQuarter(event.quarter); setClock(event.clock);
    const isHome = gr.homeTeamId===selectedTeamId;
    setUsScore(isHome ? event.homeScore : event.awayScore);
    setOppScore(isHome ? event.awayScore : event.homeScore);
    applyEventToCourt(event, selectedTeamId, SPEEDS[speed]);
  }

  function applyFinalScore(gr: SimpleScheduledGameResult, sid: string) {
    setQuarter(4); setClock('00:00');
    const isHome = gr.homeTeamId===sid;
    setUsScore(isHome ? gr.homeScore : gr.awayScore);
    setOppScore(isHome ? gr.awayScore : gr.homeScore);
    setDone(true); setIsRunning(false);
  }

  useEffect(() => {
    if (!isRunning||done||!feed.length||!gameResult||!selectedTeam) return;
    const timeout = setTimeout(() => {
      const nextIndex = feedIndex+1;
      if (nextIndex>=feed.length) { applyFinalScore(gameResult,selectedTeam.id); return; }
      setFeedIndex(nextIndex);
      applyPlayEvent(feed[nextIndex], selectedTeam.id, gameResult);
    }, SPEEDS[speed]);
    return () => clearTimeout(timeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, feed, feedIndex, gameResult, isRunning, speed]);

  async function ensureSimulationLoaded(skipToFinal=false) {
    if (gameResult&&selectedTeam) { if (skipToFinal) { applyFinalScore(gameResult,selectedTeam.id); } else { setIsRunning(true); } return; }
    setIsPreparing(true);
    const result = await onSimulateGame();
    setIsPreparing(false);
    if (!result.ok||!result.gameResult||!selectedTeam) return;
    yourDots.current=makeDotRefs(FORMATIONS.halfCourtSet.off);
    oppDots.current=makeDotRefs(FORMATIONS.halfCourtSet.def);
    ball.current=makeBallRef(0.5,0.35);
    setCourtKey((k)=>k+1);
    setGameResult(result.gameResult);
    setFeed(result.gameResult.playByPlay||[]);
    setFeedIndex(-1); setUsScore(0); setOppScore(0); setQuarter(1); setClock('10:00');
    if (skipToFinal) { applyFinalScore(result.gameResult,selectedTeam.id); return; }
    setDone(false); setIsRunning(true);
  }

  if (!preview||!selectedTeam) {
    return (
      <AppShell statusMessage={statusMessage}>
        <View style={styles.topBar}>
          <Pressable onPress={onBackToPrepareGame} style={styles.backBtn} accessibilityRole="button"><BackArrow /></Pressable>
          <View style={styles.topBarCenter}><Text style={styles.topBarEyebrow}>Week {careerSave.state.week}</Text><Text style={styles.topBarTitle}>Simulate</Text></View>
        </View>
        <View style={styles.emptyCard}><Text style={styles.emptyText}>No scheduled game is available to simulate.</Text></View>
      </AppShell>
    );
  }

  const visibleFeed = feed.slice(0, Math.max(feedIndex+1, done ? feed.length : 0));
  const quarters = done ? [...new Set(feed.map((e)=>e.quarter))].sort((a,b)=>a-b) : [];
  const displayFeed = (done&&activeQuarter!=='all' ? visibleFeed.filter((e)=>e.quarter===activeQuarter) : visibleFeed).slice().reverse();

  return (
    <AppShell statusMessage={statusMessage}>
      <View style={styles.topBar}>
        <Pressable onPress={onBackToPrepareGame} style={styles.backBtn} accessibilityRole="button"><BackArrow /></Pressable>
        <View style={styles.topBarCenter}>
          <Text style={styles.topBarEyebrow}>Q{quarter} · {clock}</Text>
          <Text style={styles.topBarTitle}>Simulate</Text>
        </View>
      </View>

      <View style={styles.scoreCard}>
        <View style={styles.scoreboard}>
          <SimSide name={selectedTeamName} color={selectedTeamColor} score={usScore} isLeading={usScore>=oppScore} />
          <View style={styles.centerClock}><Text style={styles.centerClockLabel}>Q{quarter}</Text><Text style={styles.centerClockValue}>{clock}</Text></View>
          <SimSide name={opponentName} color={C.bg3} score={oppScore} isLeading={oppScore>usScore} alignRight />
        </View>
        {!done ? (
          <View style={styles.courtWrap}>
            <View style={styles.courtLegend}>
              <View style={[styles.legendDot,{backgroundColor:selectedTeamColor}]} />
              <Text style={styles.legendText}>{selectedTeamName.slice(0,14)}</Text>
              <View style={[styles.legendDot,{backgroundColor:'#4a5a6e',marginLeft:10}]} />
              <Text style={styles.legendText}>{opponentName.slice(0,14)}</Text>
            </View>
            <CourtView key={courtKey} yourDots={yourDots.current} oppDots={oppDots.current} ball={ball.current} yourColor={selectedTeamColor} />
          </View>
        ) : null}
      </View>

      {!done ? (
        <View style={styles.controlCol}>
          <View style={styles.controlRow}>
            <Pressable onPress={()=>{ if(isRunning){setIsRunning(false);return;} void ensureSimulationLoaded(false); }} style={({pressed})=>[styles.primaryControl,pressed&&styles.pressed]} accessibilityRole="button" disabled={isPreparing}>
              <Text style={styles.primaryControlText}>{isPreparing?'Preparing...':isRunning?'Pause':gameResult?'Resume':'Start Simulation'}</Text>
            </Pressable>
            <Pressable onPress={()=>{ if(!isPreparing) void ensureSimulationLoaded(true); }} style={({pressed})=>[styles.secondaryControl,pressed&&styles.pressed]} accessibilityRole="button">
              <Text style={styles.secondaryControlText}>Skip Final</Text>
            </Pressable>
          </View>
          <View style={styles.speedRow}>
            <Text style={styles.speedLabel}>Speed</Text>
            <View style={styles.speedChips}>
              {(Object.keys(SPEEDS) as SpeedLabel[]).map((s)=>(
                <Pressable key={s} onPress={()=>setSpeed(s)} style={[styles.speedChip,speed===s&&styles.speedChipActive]}>
                  <Text style={[styles.speedChipText,speed===s&&styles.speedChipTextActive]}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.doneActions}>
          <Pressable onPress={onOpenPostGameRecap} style={({pressed})=>[styles.primaryControl,pressed&&styles.pressed]} accessibilityRole="button"><Text style={styles.primaryControlText}>View Recap</Text></Pressable>
          <Pressable onPress={onBackToWeeklySummary} style={({pressed})=>[styles.secondaryControlWide,pressed&&styles.pressed]} accessibilityRole="button"><Text style={styles.secondaryControlText}>Weekly Hub</Text></Pressable>
        </View>
      )}

      <View style={styles.feedCard}>
        <View style={styles.feedHeader}>
          <Text style={styles.feedTitle}>Play-By-Play</Text>
          {done&&quarters.length>0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quarterTabRow}>
              <Pressable onPress={()=>setActiveQuarter('all')} style={[styles.quarterChip,activeQuarter==='all'&&styles.quarterChipActive]}><Text style={[styles.quarterChipLabel,activeQuarter==='all'&&styles.quarterChipLabelActive]}>All</Text></Pressable>
              {quarters.map((q)=>(<Pressable key={q} onPress={()=>setActiveQuarter(q)} style={[styles.quarterChip,activeQuarter===q&&styles.quarterChipActive]}><Text style={[styles.quarterChipLabel,activeQuarter===q&&styles.quarterChipLabelActive]}>Q{q}</Text></Pressable>))}
            </ScrollView>
          ) : null}
        </View>
        <ScrollView ref={feedScrollRef} style={styles.feedScroll} showsVerticalScrollIndicator={false} nestedScrollEnabled>
          {displayFeed.length===0&&!done ? (<View style={styles.emptyFeed}><Text style={styles.emptyFeedText}>Start the simulation to see plays.</Text></View>) : null}
          {displayFeed.map((event,index)=>{
            const isUs = event.teamId===selectedTeam.id;
            return (
              <View key={`${event.quarter}_${event.clock}_${index}`} style={[styles.feedRow,index<displayFeed.length-1&&styles.feedDivider]}>
                <View style={[styles.feedBadge,{backgroundColor:isUs?C.accentSoft:C.bg3}]}><Text style={[styles.feedBadgeText,{color:isUs?C.accent:C.text1}]}>{event.pointsAdded?`+${event.pointsAdded}`:'•'}</Text></View>
                <Text style={styles.feedText}>{event.description.replace(/^Q\d\s\d{1,2}:\d{2}\s-\s/,'')}</Text>
                <Text style={styles.feedClock}>Q{event.quarter} {event.clock}</Text>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection:'row', alignItems:'center', paddingTop:8, paddingBottom:12, gap:12 },
  backBtn: { width:36, height:36, alignItems:'center', justifyContent:'center', backgroundColor:C.bg2, borderRadius:10 },
  topBarCenter: { flex:1 },
  topBarEyebrow: { color:C.text2, fontSize:10, fontWeight:'600', fontFamily:FONT_MONO, textTransform:'uppercase', letterSpacing:0.8, marginBottom:2 },
  topBarTitle: { color:C.text0, fontSize:20, fontWeight:'700', letterSpacing:-0.3 },
  scoreCard: { backgroundColor:C.bg1, borderRadius:18, borderWidth:1, borderColor:C.line, overflow:'hidden' },
  scoreboard: { flexDirection:'row', alignItems:'center', paddingHorizontal:16, paddingVertical:22 },
  courtWrap: { alignItems:'center', paddingBottom:14, gap:8 },
  courtLegend: { flexDirection:'row', alignItems:'center', gap:5 },
  legendDot: { width:8, height:8, borderRadius:4 },
  legendText: { color:C.text2, fontSize:10, fontFamily:FONT_MONO, fontWeight:'600' },
  simSide: { flex:1, flexDirection:'row', alignItems:'center', gap:10 },
  simSideReverse: { flexDirection:'row-reverse' },
  monogram: { width:34, height:34, borderRadius:10, alignItems:'center', justifyContent:'center' },
  monogramText: { color:C.text0, fontSize:11, fontWeight:'700', fontFamily:FONT_MONO, letterSpacing:0.5 },
  sideScore: { fontSize:30, fontWeight:'700', fontFamily:FONT_MONO, letterSpacing:-1, lineHeight:30 },
  sideCode: { color:C.text2, fontSize:10, fontWeight:'600', fontFamily:FONT_MONO, textTransform:'uppercase', letterSpacing:0.5, marginTop:4 },
  centerClock: { width:84, alignItems:'center' },
  centerClockLabel: { color:C.text2, fontSize:10, fontWeight:'700', fontFamily:FONT_MONO, textTransform:'uppercase', letterSpacing:1.1 },
  centerClockValue: { color:C.text0, fontSize:18, fontWeight:'700', fontFamily:FONT_MONO, marginTop:4 },
  controlCol: { gap:8 },
  controlRow: { flexDirection:'row', gap:8 },
  speedRow: { flexDirection:'row', alignItems:'center', gap:10 },
  speedLabel: { color:C.text2, fontSize:11, fontWeight:'700', fontFamily:FONT_MONO, textTransform:'uppercase', letterSpacing:0.6 },
  speedChips: { flexDirection:'row', gap:6 },
  speedChip: { paddingHorizontal:14, paddingVertical:6, borderRadius:20, backgroundColor:C.bg2, borderWidth:1, borderColor:C.line },
  speedChipActive: { backgroundColor:C.accent, borderColor:C.accent },
  speedChipText: { color:C.text2, fontSize:11, fontWeight:'700', fontFamily:FONT_MONO },
  speedChipTextActive: { color:C.bg0 },
  doneActions: { gap:8 },
  primaryControl: { flex:1, backgroundColor:C.accent, borderRadius:14, paddingVertical:15, alignItems:'center' },
  primaryControlText: { color:C.bg0, fontSize:14, fontWeight:'700' },
  secondaryControl: { width:108, backgroundColor:C.bg2, borderRadius:14, borderWidth:1, borderColor:C.lineStrong, paddingVertical:15, alignItems:'center' },
  secondaryControlWide: { backgroundColor:C.bg2, borderRadius:14, borderWidth:1, borderColor:C.lineStrong, paddingVertical:15, alignItems:'center' },
  secondaryControlText: { color:C.text0, fontSize:13, fontWeight:'600' },
  feedCard: { backgroundColor:C.bg1, borderRadius:18, borderWidth:1, borderColor:C.line, overflow:'hidden', height:380 },
  feedHeader: { paddingHorizontal:16, paddingTop:14, paddingBottom:10, borderBottomWidth:1, borderBottomColor:C.line, gap:10 },
  feedTitle: { color:C.text2, fontSize:11, fontWeight:'700', fontFamily:FONT_MONO, textTransform:'uppercase', letterSpacing:0.8 },
  quarterTabRow: { gap:6 },
  quarterChip: { paddingHorizontal:14, paddingVertical:6, borderRadius:20, backgroundColor:C.bg3, borderWidth:1, borderColor:C.line },
  quarterChipActive: { backgroundColor:C.accent, borderColor:C.accent },
  quarterChipLabel: { color:C.text2, fontSize:11, fontWeight:'700', fontFamily:FONT_MONO },
  quarterChipLabelActive: { color:C.bg0 },
  feedScroll: { flex:1 },
  emptyFeed: { paddingHorizontal:16, paddingVertical:20, alignItems:'center' },
  emptyFeedText: { color:C.text2, fontSize:13 },
  feedRow: { flexDirection:'row', alignItems:'center', gap:10, paddingHorizontal:14, paddingVertical:11 },
  feedDivider: { borderBottomWidth:1, borderBottomColor:C.line },
  feedBadge: { width:28, height:24, borderRadius:7, alignItems:'center', justifyContent:'center' },
  feedBadgeText: { fontSize:10, fontWeight:'700', fontFamily:FONT_MONO },
  feedText: { flex:1, color:C.text0, fontSize:13, lineHeight:18 },
  feedClock: { color:C.text2, fontSize:11, fontFamily:FONT_MONO },
  emptyCard: { backgroundColor:C.bg1, borderRadius:18, borderWidth:1, borderColor:C.line, padding:20 },
  emptyText: { color:C.text1, fontSize:13, lineHeight:19 },
  pressed: { opacity:0.78 },
});
