export const MULTIPLIERS = {
  SAFE: {
    mines: 3,
    cells: [
      { count: 1, multiplier: 1.1 },
      { count: 2, multiplier: 1.25 },
      { count: 3, multiplier: 1.44 },
    ],
  },
  BALANCED: {
    mines: 5,
    cells: [
      { count: 1, multiplier: 1.21 },
      { count: 2, multiplier: 1.53 },
      { count: 3, multiplier: 1.95 },
    ],
  },
  AGGRESSIVE: {
    mines: 10,
    cells: [
      { count: 1, multiplier: 1.61 },
      { count: 2, multiplier: 2.77 },
      { count: 3, multiplier: 4.9 },
    ],
  },
};

export const getMultiplier = (mode, cellCount) => {
  const config = MULTIPLIERS[mode];
  if (!config) return 1;
  const entry = config.cells.find((c) => c.count === cellCount);
  return entry ? entry.multiplier : 1;
};

export const getMineCount = (mode) => MULTIPLIERS[mode]?.mines ?? 1;
export const getMaxCells = (mode) => MULTIPLIERS[mode]?.cells.length ?? 1;

export const calculateProbability = (mode, cellCount) => {
  const TOTAL = 25;
  const mines = getMineCount(mode);
  let prob = 1;
  for (let i = 0; i < cellCount; i++) {
    prob *= (TOTAL - mines - i) / (TOTAL - i);
  }
  return parseFloat(prob.toFixed(4));
};

export const calculatePotentialGain = (bet, multiplier) =>
  parseFloat((bet * multiplier).toFixed(0));

export const analyzeCombo = (mode, cellCount, bet) => {
  const multiplier = getMultiplier(mode, cellCount);
  const probability = calculateProbability(mode, cellCount);
  const grossGain = calculatePotentialGain(bet, multiplier);
  const netGain = grossGain - bet;
  const expectedValue = probability * netGain - (1 - probability) * bet;
  return {
    mode,
    cellCount,
    mines: getMineCount(mode),
    multiplier,
    probability,
    grossGain,
    netGain: parseFloat(netGain.toFixed(0)),
    expectedValue: parseFloat(expectedValue.toFixed(0)),
  };
};

export const indexToCoord = (index) => ({
  row: Math.floor(index / 5),
  col: index % 5,
});

export const coordToIndex = (row, col) => row * 5 + col;

export const gridDistance = (indexA, indexB) => {
  const a = indexToCoord(indexA);
  const b = indexToCoord(indexB);
  return Math.sqrt(Math.pow(a.row - b.row, 2) + Math.pow(a.col - b.col, 2));
};

export const getAdjacentCells = (index) => {
  const { row, col } = indexToCoord(index);
  const candidates = [
    { row: row - 1, col },
    { row: row + 1, col },
    { row, col: col - 1 },
    { row, col: col + 1 },
  ];
  return candidates
    .filter((c) => c.row >= 0 && c.row < 5 && c.col >= 0 && c.col < 5)
    .map((c) => coordToIndex(c.row, c.col));
};
