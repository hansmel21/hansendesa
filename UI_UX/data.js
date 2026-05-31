// Mock data for the prototype. Treated as static — no engine, no persistence.
(function () {
  const POS = ['PG', 'SG', 'SF', 'PF', 'C'];

  const roster = [
    { id: 'p1',  pos: 'PG', name: 'Marcos Vega',     ovr: 84, pot: 87, age: 27, role: 'Starter',   mins: 31, ppg: 16.2, rpg: 3.4, apg: 6.8, form: 'hot',  trend: '+3' },
    { id: 'p2',  pos: 'SG', name: 'Theo Brassard',   ovr: 79, pot: 82, age: 24, role: 'Starter',   mins: 28, ppg: 14.1, rpg: 2.6, apg: 2.9, form: 'warm', trend: '+1' },
    { id: 'p3',  pos: 'SF', name: 'Adama Diop',      ovr: 81, pot: 84, age: 26, role: 'Starter',   mins: 29, ppg: 12.3, rpg: 5.8, apg: 1.9, form: 'warm', trend: '+1' },
    { id: 'p4',  pos: 'PF', name: 'Iván Castaño',    ovr: 77, pot: 80, age: 29, role: 'Starter',   mins: 27, ppg: 10.4, rpg: 7.2, apg: 1.3, form: 'cold', trend: '−2' },
    { id: 'p5',  pos: 'C',  name: 'Nikola Tešić',    ovr: 80, pot: 82, age: 28, role: 'Starter',   mins: 26, ppg: 11.0, rpg: 8.6, apg: 1.1, form: 'warm', trend: '+0' },
    { id: 'p6',  pos: 'PG', name: 'Luca Romero',     ovr: 71, pot: 80, age: 21, role: 'Bench',     mins: 17, ppg:  6.4, rpg: 1.5, apg: 3.1, form: 'hot',  trend: '+4' },
    { id: 'p7',  pos: 'SG', name: 'Pau Garreta',     ovr: 74, pot: 76, age: 30, role: 'Bench',     mins: 19, ppg:  7.8, rpg: 2.1, apg: 1.6, form: 'warm', trend: '+1' },
    { id: 'p8',  pos: 'SF', name: 'Karim El Idrissi', ovr: 72, pot: 79, age: 23, role: 'Bench',    mins: 16, ppg:  5.5, rpg: 3.2, apg: 0.9, form: 'cold', trend: '−1' },
    { id: 'p9',  pos: 'PF', name: 'Branko Ilić',     ovr: 75, pot: 77, age: 31, role: 'Bench',     mins: 14, ppg:  4.3, rpg: 4.9, apg: 0.6, form: 'warm', trend: '+0' },
    { id: 'p10', pos: 'C',  name: 'Daouda Sangaré',  ovr: 70, pot: 84, age: 20, role: 'Bench',     mins: 11, ppg:  3.7, rpg: 4.2, apg: 0.3, form: 'hot',  trend: '+3' },
    { id: 'p11', pos: 'PG', name: 'Mateo Aranda',    ovr: 64, pot: 72, age: 19, role: 'Deep',      mins:  5, ppg:  1.2, rpg: 0.4, apg: 0.8, form: 'cold', trend: '−1' },
    { id: 'p12', pos: 'SF', name: 'Joaquín Ríos',    ovr: 66, pot: 70, age: 25, role: 'Deep',      mins:  4, ppg:  0.8, rpg: 0.7, apg: 0.2, form: 'warm', trend: '+0' },
  ];

  const schedule = [
    { wk: 1, opp: 'GIR', home: true,  result: 'W', score: '78–69' },
    { wk: 2, opp: 'VAL', home: false, result: 'L', score: '71–84' },
    { wk: 3, opp: 'MUR', home: true,  result: 'W', score: '82–76' },
    { wk: 4, opp: 'JOV', home: true,  result: null },
    { wk: 5, opp: 'TEN', home: false, result: null },
    { wk: 6, opp: 'BAR', home: false, result: null },
    { wk: 7, opp: 'OBR', home: true,  result: null },
  ];

  const leagueTable = [
    { team: 'MAD', w: 3, l: 0, pd: '+34' },
    { team: 'BAR', w: 3, l: 0, pd: '+22' },
    { team: 'VAL', w: 3, l: 0, pd: '+19' },
    { team: 'UNI', w: 2, l: 1, pd: '+11' },
    { team: 'TEN', w: 2, l: 1, pd: '+8'  },
    { team: 'GRA', w: 2, l: 1, pd: '+4'  },  // us
    { team: 'BAS', w: 2, l: 1, pd: '+3'  },
    { team: 'JOV', w: 2, l: 1, pd: '+1'  },
    { team: 'GIR', w: 1, l: 2, pd: '−5'  },
    { team: 'MUR', w: 1, l: 2, pd: '−6'  },
    { team: 'GCA', w: 1, l: 2, pd: '−9'  },
    { team: 'ZAR', w: 1, l: 2, pd: '−10' },
    { team: 'BIL', w: 0, l: 3, pd: '−18' },
    { team: 'OBR', w: 0, l: 3, pd: '−23' },
  ];

  const scouts = [
    { id: 's1', name: 'Ander Bilbao',   level: 4, region: 'Spain & Portugal', spec: 'Youth',         off: 78, def: 71, eff: 82, pot: 85, badges: ['Local Eye', 'Junior Circuits'], status: 'Deployed' },
    { id: 's2', name: 'Théa Mercier',   level: 3, region: 'France & Benelux', spec: 'Wings',         off: 74, def: 80, eff: 70, pot: 72, badges: ['Combine Veteran'],              status: 'Available' },
    { id: 's3', name: 'Goran Petrov',   level: 5, region: 'Balkans',          spec: 'Bigs',          off: 70, def: 86, eff: 80, pot: 80, badges: ['Adriatic Network', 'Patient'], status: 'Deployed' },
    { id: 's4', name: 'Olu Adesanya',   level: 2, region: 'West Africa',      spec: 'Hidden Gems',   off: 68, def: 65, eff: 90, pot: 88, badges: ['Long Range'],                   status: 'Available' },
    { id: 's5', name: 'Carla Espinosa', level: 3, region: 'South America',    spec: 'Guards',        off: 81, def: 70, eff: 74, pot: 79, badges: ['Spanish League Memory'],        status: 'Returning' },
  ];

  const assignments = [
    { id: 'a1', scout: 'Ander Bilbao',  brief: 'Youth prospects · Spain U18',     region: 'Spain',   progress: 0.62, eta: '2 wks' },
    { id: 'a2', scout: 'Goran Petrov',  brief: 'High-potential centers · ABA',    region: 'Balkans', progress: 0.34, eta: '5 wks' },
    { id: 'a3', scout: 'Carla Espinosa', brief: 'Returning · 2 reports queued',   region: 'S.Am.',   progress: 0.94, eta: '3 days' },
  ];

  const discovered = [
    { id: 'd1', name: 'Tomás Quiroga',    age: 18, country: 'ARG', pos: 'PG', ovrRange: '70–78', potRange: '85–92', conf: 'Medium', league: 'Liga U18',          scout: 'Carla',  fit: 'High',   newSince: 'today' },
    { id: 'd2', name: 'Marko Babić',      age: 19, country: 'CRO', pos: 'C',  ovrRange: '74–80', potRange: '82–87', conf: 'High',   league: 'ABA 2',             scout: 'Goran',  fit: 'High',   newSince: '2d' },
    { id: 'd3', name: 'Sergio Aliaga',    age: 17, country: 'ESP', pos: 'SF', ovrRange: '66–74', potRange: '80–88', conf: 'Low',    league: 'Spain U18',         scout: 'Ander',  fit: 'Medium', newSince: '4d' },
    { id: 'd4', name: 'Étienne Lefèvre',  age: 22, country: 'FRA', pos: 'SG', ovrRange: '75–79', potRange: '78–82', conf: 'High',   league: 'Pro B',             scout: 'Théa',   fit: 'Medium', newSince: '1w' },
    { id: 'd5', name: 'Ousmane Kanté',    age: 20, country: 'SEN', pos: 'PF', ovrRange: '68–76', potRange: '84–90', conf: 'Low',    league: 'African Cup',       scout: 'Olu',    fit: 'Low',    newSince: '1w' },
    { id: 'd6', name: 'Petr Hradecký',    age: 24, country: 'CZE', pos: 'C',  ovrRange: '76–80', potRange: '78–81', conf: 'High',   league: 'NBL',               scout: 'Théa',   fit: 'High',   newSince: '2w' },
  ];

  const board = [
    { id: 'b1', name: 'Marko Babić',   pos: 'C',  ovr: '74–80', priority: 'A', need: 'Backup C',       interest: 0.7, status: 'Pursuit · Wk2' },
    { id: 'b2', name: 'Tomás Quiroga', pos: 'PG', ovr: '70–78', priority: 'B', need: 'Future starter', interest: 0.4, status: 'Watching' },
    { id: 'b3', name: 'Petr Hradecký', pos: 'C',  ovr: '76–80', priority: 'B', need: 'Backup C',       interest: 0.5, status: 'Reports In' },
  ];

  const offers = [
    { id: 'o1', target: 'Marko Babić',   stage: 'Negotiating', salary: '€420k', length: '2y', confidence: 'Medium', updated: '1d' },
    { id: 'o2', target: 'Petr Hradecký', stage: 'Queued',      salary: '€360k', length: '1y', confidence: 'High',   updated: '3d' },
  ];

  const career = {
    coach: 'Hans Henriquez',
    team: 'GRA',
    season: 1,
    week: 4,
    jobSecurity: 'Stable',
    boardGoal: 'Avoid Relegation',
  };

  window.DATA = { POS, roster, schedule, leagueTable, scouts, assignments, discovered, board, offers, career };
})();
