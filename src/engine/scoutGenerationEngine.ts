import type { CareerSave } from '../models/CareerSave';
import type { Scout } from '../models/Scout';
import { stableInt } from '../utils/random';

const FIRST_NAMES = ['Marcos', 'Ines', 'Luca', 'Rafa', 'Nadia', 'Pavel', 'Noel', 'Toni', 'Ivan', 'Mila'] as const;
const LAST_NAMES = ['Serrano', 'Costa', 'Petrov', 'Ribas', 'Navic', 'Dominguez', 'Vega', 'Ruiz', 'Kovac', 'Mendez'] as const;
const REGION_GROUPS = [
  'Spain Primary League',
  'Spain Secondary League',
  'Europe',
  'South America',
  'North America',
  'Africa',
  'Asia',
  'Youth Academies',
  'International Tournaments',
] as const;

function createScout(seed: string, index: number): Scout {
  const firstName = FIRST_NAMES[stableInt(`${seed}:first`, 0, FIRST_NAMES.length - 1)];
  const lastName = LAST_NAMES[stableInt(`${seed}:last`, 0, LAST_NAMES.length - 1)];
  const level = stableInt(`${seed}:level`, 1, 4);
  const offense = stableInt(`${seed}:offense`, 58, 84);
  const defense = stableInt(`${seed}:defense`, 58, 84);
  const efficiency = stableInt(`${seed}:efficiency`, 56, 86);
  const potential = stableInt(`${seed}:potential`, 58, 88);
  const consistency = stableInt(`${seed}:consistency`, 52, 86);
  const influence = stableInt(`${seed}:influence`, 54, 84);
  const regionalKnowledge = [
    REGION_GROUPS[stableInt(`${seed}:regionA`, 0, REGION_GROUPS.length - 1)],
    REGION_GROUPS[stableInt(`${seed}:regionB`, 0, REGION_GROUPS.length - 1)],
  ].filter((value, idx, list) => list.indexOf(value) === idx);

  return {
    id: `scout_${index}_${firstName.toLowerCase()}_${lastName.toLowerCase()}`,
    name: `${firstName} ${lastName}`,
    level,
    stats: {
      offense,
      defense,
      efficiency,
      potential,
      consistency,
      influence,
    },
    archetype: potential >= 80 ? 'Prospect Finder' : efficiency >= 78 ? 'Closer' : defense >= offense ? 'Defensive Eye' : 'Offensive Eye',
    badges: [
      { name: efficiency >= 78 ? 'Fast Reports' : 'Steady Evaluator', category: 'efficiency' },
      { name: potential >= 80 ? 'Upside Hunter' : 'Reliable Grades', category: 'discovery' },
    ],
    cost: stableInt(`${seed}:cost`, 90000, 260000),
    yearsContract: stableInt(`${seed}:years`, 1, 3),
    regionalKnowledge,
    discoveryAbility: stableInt(`${seed}:discovery`, 56, 88),
  };
}

export function getAvailableScoutCandidates(careerSave: CareerSave, count = 4): Scout[] {
  const hiredIds = new Set((careerSave.state.recruitingAgents || []).map((agent) => agent.id));
  const seasonSeed = `${careerSave.id}:${careerSave.state.season}:scouts`;
  return Array.from({ length: count }, (_, index) => createScout(`${seasonSeed}:${index}`, index + 1))
    .filter((scout) => !hiredIds.has(scout.id));
}
