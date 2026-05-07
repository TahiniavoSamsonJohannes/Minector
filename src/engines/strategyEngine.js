import { getRecommendation, canPlay } from "./bankrollManager";
import { analyzeCombo, MULTIPLIERS, gridDistance } from "./probabilityEngine";

let engineState = {
  isFirstRound: true,
  lastRecommendedCell: null,
  balancedStreak: 2,
};

export const resetEngineState = () => {
  engineState = {
    isFirstRound: true,
    lastRecommendedCell: null,
    balancedStreak: 2,
  };
};

export const analyzeAndRecommend = (
  bankroll,
  mode,
  lastResult,
  bombCells = [],
  historyRounds = [],
) => {
  if (!canPlay(bankroll)) {
    return {
      blocked: true,
      message: `Bankroll insuffisante (${bankroll} Ar).\nMinimum requis : 400 Ar.\nVeuillez recharger votre bankroll.`,
    };
  }

  // Mise à jour streak BALANCED uniquement après le 1er tour
  if (!engineState.isFirstRound && lastResult !== null) {
    if (lastResult === "LOSE") {
      engineState.balancedStreak = 0;
    } else if (lastResult === "WIN") {
      engineState.balancedStreak = Math.min(2, engineState.balancedStreak + 1);
    }
  }

  // Snapshot AVANT modification
  const currentlyFirstRound = engineState.isFirstRound;

  const recommendation = getRecommendation(
    bankroll,
    mode,
    engineState.balancedStreak,
    currentlyFirstRound,
  );

  const analysis = analyzeCombo(
    recommendation.mode,
    recommendation.cells,
    recommendation.bet,
  );
  const trend = analyzeTrend(historyRounds.slice(0, 10));
  const confidenceScore = computeConfidenceScore(
    analysis.probability,
    trend,
    bankroll,
  );
  const tiers = MULTIPLIERS[recommendation.mode].cells;

  // ─── Calcul cellules recommandées ────────────────────────────────
  let recommendedCells;

  if (currentlyFirstRound || bombCells.length === 0) {
    // Tour 1 ou pas de bombes → 1 seule cellule aléatoire
    recommendedCells = generateRandomCells(1);
  } else {
    recommendedCells = computeRecommendedCells(
      recommendation.cells,
      bombCells,
      engineState.lastRecommendedCell,
    );
  }

  // Marquer fin du 1er tour APRÈS génération
  engineState.isFirstRound = false;
  engineState.lastRecommendedCell = recommendedCells[0] ?? null;

  return {
    blocked: false,
    ...recommendation,
    analysis,
    trend,
    confidenceScore,
    recommendedCells,
    tiers,
    advice: generateAdvice(confidenceScore, recommendation),
  };
};

// ─── Algorithme de recommandation ────────────────────────────────────

const computeRecommendedCells = (cellCount, bombCells, lastCell) => {
  if (cellCount === 1) {
    // CAS 1 (SAFE / AGGRESSIVE) :
    // Bombe la plus proche de la dernière cellule recommandée
    if (lastCell === null || bombCells.length === 0) {
      return generateRandomCells(1);
    }
    let closestBomb = bombCells[0];
    let minDist = Infinity;
    for (const bomb of bombCells) {
      const dist = gridDistance(lastCell, bomb);
      if (dist < minDist) {
        minDist = dist;
        closestBomb = bomb;
      }
    }
    return [closestBomb];
  } else {
    // CAS 2 (BALANCED multi-cellules) :
    // Choisir au hasard parmi les cellules bombes fournies
    const shuffled = [...bombCells];
    shuffleArray(shuffled);
    const selected = shuffled.slice(0, cellCount);

    // Si pas assez de bombes, compléter avec des cellules aléatoires
    if (selected.length < cellCount) {
      const used = new Set(selected);
      const randoms = generateRandomCells(cellCount - selected.length, used);
      selected.push(...randoms);
    }

    return selected;
  }
};

// ─── Helpers ─────────────────────────────────────────────────────────

const generateRandomCells = (count, excludeSet = new Set()) => {
  const available = Array.from({ length: 25 }, (_, i) => i).filter(
    (i) => !excludeSet.has(i),
  );
  shuffleArray(available);
  return available.slice(0, count);
};

const shuffleArray = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
};

const analyzeTrend = (rounds) => {
  if (rounds.length === 0)
    return { type: "NEUTRAL", wins: 0, losses: 0, ratio: 0 };
  const wins = rounds.filter((r) => r.result === "WIN").length;
  const losses = rounds.length - wins;
  const ratio = wins / rounds.length;
  return {
    type: ratio > 0.6 ? "POSITIVE" : ratio < 0.4 ? "NEGATIVE" : "NEUTRAL",
    wins,
    losses,
    ratio: parseFloat((ratio * 100).toFixed(1)),
  };
};

const computeConfidenceScore = (probability, trend, bankroll) => {
  let score = 0;
  score += probability * 50;
  if (trend.type === "POSITIVE") score += 30;
  else if (trend.type === "NEUTRAL") score += 15;
  if (bankroll >= 2000) score += 20;
  else if (bankroll >= 1000) score += 10;
  return Math.round(Math.min(100, score));
};

const generateAdvice = (score, recommendation) => {
  const { mines, cells, bet, multiplier, potentialGain } = recommendation;
  if (score >= 75)
    return `Conditions favorables. Jouez ${cells} case(s) avec ${mines} mine(s). Gain potentiel : ${potentialGain} Ar (x${multiplier}).`;
  if (score >= 50)
    return `Conditions modérées. Restez prudent, misez ${bet} Ar sur ${cells} case(s).`;
  return `Conditions défavorables. Réduisez le risque ou attendez une meilleure série.`;
};
