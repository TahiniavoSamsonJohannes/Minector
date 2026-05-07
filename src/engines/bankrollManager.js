import { getMultiplier } from "./probabilityEngine";

export const MIN_BET = 400;

export const MODES = {
  SAFE: {
    label: "SAFE",
    icon: "shield",
    color: "#4CAF50",
    mines: 3,
    maxCells: 1,
    description: "3 mines — 1 case — mise 1/4 du budget",
  },
  BALANCED: {
    label: "BALANCED",
    icon: "scale",
    color: "#FF9800",
    mines: 5,
    maxCells: 3,
    description: "5 mines — 1 à 3 cases — mise 1/4 du budget",
  },
  AGGRESSIVE: {
    label: "AGGRESSIVE",
    icon: "flame",
    color: "#F44336",
    mines: 10,
    maxCells: 1,
    description: "10 mines — 1 case — mise 1/4 du budget",
  },
};

export const canPlay = (bankroll) => bankroll >= MIN_BET;

/**
 * Mise = floor(budget / 4 / 100) * 100, minimum 400 Ar
 * Arrondie à la centaine inférieure
 */
export const calculateBet = (bankroll) => {
  if (bankroll < MIN_BET) return 0;
  const raw = Math.floor(bankroll / 4 / 100) * 100;
  return Math.max(MIN_BET, raw);
};

/**
 * Détermine le mode effectif :
 * Si budget/4 < 400 → force SAFE quel que soit le mode choisi
 */
export const getEffectiveMode = (bankroll, mode) => {
  if (bankroll / 4 < MIN_BET) return "SAFE";
  return mode;
};

/**
 * Nombre de cellules recommandées pour BALANCED selon historique des bombes
 * - Démarre à 3
 * - Si bombe touchée → retombe à 1
 * - Remonte de 1 à chaque tour sans bombe touchée
 */
export const getBalancedCellCount = (balancedStreak) => {
  if (balancedStreak <= 0) return 1;
  if (balancedStreak === 1) return 2;
  return 3;
};

export const getRecommendation = (bankroll, mode, balancedStreak = 2) => {
  if (!canPlay(bankroll)) {
    return {
      blocked: true,
      message: `Bankroll insuffisante (${bankroll} Ar).\nMinimum requis : ${MIN_BET} Ar.`,
      bet: 0,
      cells: 0,
      mines: 0,
    };
  }

  const effectiveMode = getEffectiveMode(bankroll, mode);
  const mines = MODES[effectiveMode].mines;
  const bet = calculateBet(bankroll);

  let cells;
  if (effectiveMode === "BALANCED") {
    cells = getBalancedCellCount(balancedStreak);
  } else {
    // SAFE et AGGRESSIVE → toujours 1 cellule
    cells = 1;
  }

  const multiplier = getMultiplier(effectiveMode, cells);

  return {
    blocked: false,
    mode: effectiveMode,
    modeForced: effectiveMode !== mode,
    mines,
    cells,
    bet,
    multiplier,
    potentialGain: parseFloat((bet * multiplier).toFixed(0)),
    warning:
      effectiveMode !== mode
        ? "⚠️ Mode SAFE activé automatiquement (budget insuffisant)"
        : null,
  };
};

export const updateBankrollAfterRound = (bankroll, bet, result, multiplier) => {
  if (result === "WIN")
    return parseFloat((bankroll + bet * multiplier - bet).toFixed(0));
  return Math.max(0, bankroll - bet);
};
