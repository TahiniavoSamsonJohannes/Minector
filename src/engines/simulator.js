import { calculateProbability, getMultiplicator } from "./probabilityEngine";

const simulateRound = (mode, cells) => {
  const p = calculateProbability(mode, cells);
  return Math.random() < p;
};

export const runMonteCarlo = (
  mode,
  cells,
  bet,
  bankrollStart = 2000,
  rounds = 10000,
) => {
  let wins = 0;
  let losses = 0;
  let bankroll = bankrollStart;

  const multiplier = getMultiplicator(mode, cells);
  const winAmount = bet * multiplier;

  for (let i = 0; i < rounds; i++) {
    if (bankroll < bet) {
      bankroll = bankrollStart;
      losses++;
      continue;
    }

    if (simulateRound(mode, cells)) {
      wins++;
      bankroll += winAmount - bet;
    } else {
      losses++;
      bankroll -= bet;
    }
  }

  return {
    rounds,
    wins,
    losses,
    winRate: Number(((wins / rounds) * 100).toFixed(2)),
    finalBankroll: Math.round(bankroll),
  };
};
