import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  TextInput,
  Platform,
  Animated,
  Easing,
  BackHandler,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer } from "expo-audio";
import { StatusBar } from "expo-status-bar";
import * as Haptics from "expo-haptics";
import {
  analyzeAndRecommend,
  resetEngineState,
} from "../engines/strategyEngine";
import { getMineCount } from "../engines/probabilityEngine";
import {
  updateBankrollAfterRound,
  MODES,
  canPlay,
} from "../engines/bankrollManager";
import { getMultiplier } from "../engines/probabilityEngine";
import {
  getUser,
  updateBankroll,
  saveRound,
  getRounds,
  getTodayRounds,
} from "../services/database";
import { checkSubscription } from "../services/subscriptionManager";
import MinesGrid from "../components/MinesGrid";
import StrategyPanel from "../components/StrategyPanel";
import BankrollChart from "../components/BankrollChart";
import AboutScreen from "./AboutScreen";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Countdown ───────────────────────────────────────────────────────
const Countdown = ({ expiresAt, onExpired }) => {
  const [timeLeft, setTimeLeft] = useState("");
  const hasExpiredRef = useRef(false); // ← évite d'afficher l'alerte plusieurs fois

  useEffect(() => {
    const tick = () => {
      const diff = new Date(expiresAt) - new Date();

      if (diff <= 0 && !hasExpiredRef.current) {
        hasExpiredRef.current = true;
        setTimeLeft("Expiré");
        // Alerte avant redirection
        Alert.alert(
          "Abonnement expiré",
          "Votre abonnement a expiré. Veuillez contacter l'administrateur pour renouveler votre abonnement.",
          [{ text: "Renouveler", onPress: onExpired }],
        );
        return;
      }

      const s = Math.floor(diff / 1000);
      const pad = (n) => String(n).padStart(2, "0");
      setTimeLeft(
        `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`,
      );
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const isUrgent = new Date(expiresAt) - new Date() < 86400000;

  return (
    <View style={[styles.countdownBox, isUrgent && styles.countdownUrgent]}>
      <Ionicons
        name="time-outline"
        size={13}
        color={isUrgent ? "#F44336" : "#FFD700"}
      />
      <Text
        style={[styles.countdownText, isUrgent && styles.countdownTextUrgent]}
      >
        {" "}
        {timeLeft}
      </Text>
    </View>
  );
};

// ─── HistoryTable ─────────────────────────────────────────────────────
const HistoryTable = ({ rounds }) => {
  const columns = [
    { key: "mode", label: "Mode", width: 90 },
    { key: "bet", label: "Mise", width: 80 },
    { key: "mines", label: "Mines", width: 60 },
    { key: "cells", label: "Cases", width: 60 },
    { key: "result", label: "Résultat", width: 80 },
    { key: "bankrollAfter", label: "Bankroll", width: 100 },
  ];

  return (
    <View style={styles.tableWrapper}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <View style={styles.tableHeader}>
            {columns.map((col) => (
              <Text
                key={col.key}
                style={[styles.tableHeaderCell, { width: col.width }]}
              >
                {col.label}
              </Text>
            ))}
          </View>
          <ScrollView
            style={styles.tableBody}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
          >
            {rounds.map((r, i) => (
              <View
                key={i}
                style={[styles.tableRow, i % 2 === 0 && styles.tableRowAlt]}
              >
                <Text
                  style={[
                    styles.tableCell,
                    { width: columns[0].width, color: "#aaa" },
                  ]}
                >
                  {r.mode}
                </Text>
                <Text
                  style={[
                    styles.tableCell,
                    { width: columns[1].width, color: "#FFD700" },
                  ]}
                >
                  {r.bet} Ar
                </Text>
                <Text
                  style={[
                    styles.tableCell,
                    { width: columns[2].width, color: "#aaa" },
                  ]}
                >
                  {r.mines}
                </Text>
                <Text
                  style={[
                    styles.tableCell,
                    { width: columns[3].width, color: "#aaa" },
                  ]}
                >
                  {r.cells}
                </Text>
                <Text
                  style={[
                    styles.tableCell,
                    { width: columns[4].width },
                    r.result === "WIN" ? styles.winText : styles.loseText,
                  ]}
                >
                  {r.result === "WIN" ? "✓ WIN" : "✗ LOSE"}
                </Text>
                <Text
                  style={[
                    styles.tableCell,
                    { width: columns[5].width, color: "#fff" },
                  ]}
                >
                  {Number(r.bankrollAfter).toLocaleString()} Ar
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
};

// ─── HomeScreen ───────────────────────────────────────────────────────
const HomeScreen = ({ onExpired, onLogout }) => {
  const [user, setUser] = useState(null);
  const [bankroll, setBankroll] = useState(0);
  const [mode, setMode] = useState("BALANCED");
  const [lastResult, setLastResult] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [daysLeft, setDaysLeft] = useState(0);
  const [expiresAt, setExpiresAt] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addAmount, setAddAmount] = useState("");
  const [showAbout, setShowAbout] = useState(false);
  const insets = useSafeAreaInsets();
  const [todayRounds, setTodayRounds] = useState([]);
  const [displayCells, setDisplayCells] = useState([]);
  const spinValue = useRef(new Animated.Value(0)).current;
  const stopSpinValue = useRef(new Animated.Value(0)).current; // ← rotation icône ARRÊTER
  const stopSpinAnim = useRef(null);
  const [bombCells, setBombCells] = useState([]); // bombes indiquées par le joueur
  const [pendingResult, setPendingResult] = useState(null); // résultat en attente de confirmation
  const [maxBombs, setMaxBombs] = useState(3);
  // 'idle'         → bouton Lancer visible
  // 'launching'    → spinner, bouton Arrêter visible (1er lancement)
  // 'running'      → WIN/LOSE visibles
  // 'selecting'    → sélection bombes
  // 'transitioning'→ spinner entre deux tours
  const [sessionState, setSessionState] = useState("idle");

  const startStopSpin = () => {
    stopSpinValue.setValue(0);
    stopSpinAnim.current = Animated.loop(
      Animated.timing(stopSpinValue, {
        toValue: 1,
        duration: 2000, // rotation lente — 2s par tour
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    stopSpinAnim.current.start();
  };

  const stopStopSpin = () => {
    stopSpinAnim.current?.stop();
    stopSpinValue.setValue(0);
  };

  // Ajouter dans HomeScreen, dans le useEffect principal
  useEffect(() => {
    loadData();
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        Alert.alert(
          "Quitter Minector",
          "Voulez-vous vous déconnecter et quitter l'application ?",
          [
            {
              text: "Annuler",
              style: "cancel",
              onPress: () => null,
            },
            {
              text: "Déconnecter et quitter",
              style: "destructive",
              onPress: () => {
                onLogout(); // ← déconnexion
                BackHandler.exitApp(); // ← ferme l'app
              },
            },
          ],
        );
        return true; // ← consomme l'événement, empêche le comportement par défaut
      },
    );

    return () => backHandler.remove();
  }, []);

  useEffect(() => {
    if (user) {
      setAnalysisData(analyzeAndRecommend(bankroll, mode, lastResult, rounds));
    }
  }, [bankroll, mode, lastResult, user]);

  // Relancer l'analyse quand le mode change pendant une session active
  useEffect(() => {
    if (sessionState === "idle") return;

    const effectiveMode = bankroll / 4 < 400 ? "SAFE" : mode;
    const newMaxBombs = getMineCount(effectiveMode);
    setMaxBombs(newMaxBombs);

    if (sessionState === "selecting") {
      setBombCells((prev) => prev.slice(0, newMaxBombs));
      return;
    }

    if (sessionState === "running") {
      stopStopSpin();
      setSessionState("transitioning");
      setDisplayCells([]);

      spinValue.setValue(0);
      Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 600,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ).start();

      setTimeout(() => {
        const freshAnalysis = analyzeAndRecommend(
          bankroll,
          mode,
          lastResult,
          [],
          rounds,
        );
        setAnalysisData(freshAnalysis);
        setDisplayCells(freshAnalysis.recommendedCells ?? []);
        setMaxBombs(getMineCount(freshAnalysis.mode ?? mode));
        spinValue.stopAnimation();
        startStopSpin();
        setSessionState("running");
      }, 1500);
    }
  }, [mode]);

  const handleLaunch = () => {
    // Arrêter si session active
    if (sessionState !== "idle") {
      stopStopSpin();
      setSessionState("idle");
      setDisplayCells([]);
      setBombCells([]);
      setPendingResult(null);
      resetEngineState();
      return;
    }

    // Lancer — immédiatement en "launching" avant tout re-render
    setSessionState("launching");
    setDisplayCells([]);
    setBombCells([]);
    setPendingResult(null);
    resetEngineState();

    spinValue.setValue(0);
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();

    setTimeout(() => {
      const freshAnalysis = analyzeAndRecommend(
        bankroll,
        mode,
        null,
        [],
        rounds,
      );
      setAnalysisData(freshAnalysis);
      setDisplayCells(freshAnalysis.recommendedCells ?? []);
      setMaxBombs(getMineCount(freshAnalysis.mode ?? mode));
      spinValue.stopAnimation();
      startStopSpin();
      setSessionState("running"); // ← un seul setState final
    }, 1500);
  };

  // Charger le son de cloche et du click
  const winPlayer = useAudioPlayer(require("../../assets/sounds/win.mp3"));
  const selectPlayer = useAudioPlayer(
    require("../../assets/sounds/select.mp3"),
  );

  const playWinSound = async () => {
    try {
      winPlayer.seekTo(0);
      winPlayer.play();
    } catch (e) {
      console.log("Sound play error:", e);
    }
  };

  const triggerLoseVibration = async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch (e) {
      console.log("Haptics error:", e);
    }
  };

  const loadData = async () => {
    const sub = await checkSubscription();
    if (!sub.active) {
      onExpired();
      return;
    }

    const userData = await getUser();
    const roundsData = await getRounds();
    const todayRoundsData = await getTodayRounds();

    setUser(userData);
    setBankroll(userData?.bankroll || 0);
    setDaysLeft(sub.daysLeft);
    setExpiresAt(sub.expiresAt);
    setRounds(roundsData);
    setTodayRounds(todayRoundsData);
    setSessionState("idle"); // ← reset à l'ouverture
  };

  const handleResult = async (result) => {
    if (sessionState !== "running") return;
    if (!canPlay(bankroll)) {
      Alert.alert(
        "Bankroll insuffisante",
        "Vous ne pouvez pas jouer avec moins de 400 Ar.",
      );
      return;
    }

    // Son immédiat
    if (result === "WIN") {
      await playWinSound();
    } else {
      await triggerLoseVibration();
    }

    // Passer en sélection bombes — un seul setState
    setPendingResult(result);
    setDisplayCells([]);
    setBombCells([]);
    setSessionState("selecting");
  };

  const processResult = async () => {
    if (pendingResult === null) return;

    const result = pendingResult;
    const bombs = [...bombCells];

    const multiplier = getMultiplier(analysisData.mode, analysisData.cells);
    const newBankroll = updateBankrollAfterRound(
      bankroll,
      analysisData.bet,
      result,
      multiplier,
    );

    await saveRound({
      bet: analysisData.bet,
      mines: analysisData.mines,
      cells: analysisData.cells,
      mode: analysisData.mode,
      result,
      probability: analysisData.analysis?.probability ?? 0,
      bankrollBefore: bankroll,
      bankrollAfter: newBankroll,
    });

    await updateBankroll(newBankroll);
    setBankroll(newBankroll);
    setLastResult(result);
    setBombCells([]);
    setPendingResult(null);

    const updatedRounds = await getRounds();
    const updatedTodayRounds = await getTodayRounds();
    setRounds(updatedRounds);
    setTodayRounds(updatedTodayRounds);

    if (newBankroll === 0) {
      Alert.alert(
        "Bankroll épuisée",
        "Votre bankroll est à 0. Fixez un nouveau budget pour continuer.",
      );
      stopStopSpin();
      setDisplayCells([]);
      resetEngineState();
      setSessionState("idle");
      return;
    }

    // Transition immédiate — un seul setState AVANT l'async
    stopStopSpin();
    setSessionState("transitioning");
    setDisplayCells([]);

    spinValue.setValue(0);
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();

    setTimeout(() => {
      const freshAnalysis = analyzeAndRecommend(
        newBankroll,
        mode,
        result,
        bombs,
        updatedRounds,
      );
      setAnalysisData(freshAnalysis);
      setDisplayCells(freshAnalysis.recommendedCells ?? []);
      setMaxBombs(getMineCount(freshAnalysis.mode ?? mode));
      spinValue.stopAnimation();
      startStopSpin();
      setSessionState("running"); // ← un seul setState final
    }, 1500);
  };

  const handleSetBudget = async () => {
    const amount = parseFloat(addAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert("Erreur", "Montant invalide.");
      return;
    }
    // Remplace la bankroll — ne s'additionne pas
    await updateBankroll(amount);
    setBankroll(amount);
    setShowAddModal(false);
    setAddAmount("");
  };

  const wins = rounds.filter((r) => r.result === "WIN").length;
  const winRate =
    rounds.length > 0 ? ((wins / rounds.length) * 100).toFixed(0) : null;

  // ── About screen ──
  if (showAbout) {
    return <AboutScreen onBack={() => setShowAbout(false)} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#0d1117" }}>
      <ScrollView style={styles.container}>
        <StatusBar backgroundColor="#0d1117" style="light" />

        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Image
              style={[{ width: 25, height: 25, resizeMode: "contain" }]}
              source={require("../../assets/logo.png")}
            />
            <Text style={styles.appName}> Minector</Text>
          </View>
          <View style={styles.headerRight}>
            {expiresAt && (
              <Countdown expiresAt={expiresAt} onExpired={onExpired} />
            )}
            <TouchableOpacity
              onPress={() => setShowAbout(true)}
              style={styles.iconBtn}
            >
              <Ionicons
                name="information-circle-outline"
                size={22}
                color="#555"
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={onLogout} style={styles.iconBtn}>
              <Ionicons name="log-out-outline" size={20} color="#555" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Bankroll card ── */}
        <View style={styles.bankrollCard}>
          <View style={styles.bankrollTop}>
            <View>
              <Text style={styles.username}>
                <Ionicons name="person-circle-outline" size={14} color="#888" />{" "}
                {user?.name}
              </Text>
              <Text style={styles.subscription}>
                <Ionicons name="calendar-outline" size={12} color="#555" />{" "}
                {daysLeft} jour{daysLeft > 1 ? "s" : ""} restant
                {daysLeft > 1 ? "s" : ""}
              </Text>
            </View>
            {winRate !== null && (
              <View style={styles.winRateBadge}>
                <Text style={styles.winRateValue}>{winRate}%</Text>
                <Text style={styles.winRateLabel}>réussite</Text>
              </View>
            )}
          </View>

          <Text style={styles.bankrollAmount}>
            {bankroll.toLocaleString()}{" "}
            <Text style={styles.bankrollCurrency}>Ar</Text>
          </Text>

          {!canPlay(bankroll) && (
            <View style={styles.blockedBanner}>
              <Ionicons name="warning-outline" size={14} color="#F44336" />
              <Text style={styles.blockedBannerText}>
                {" "}
                Bankroll insuffisante — minimum 400 Ar
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.addFundsBtn}
            onPress={() => setShowAddModal(true)}
          >
            <Ionicons name="wallet-outline" size={16} color="#0d1117" />
            <Text style={styles.addFundsText}> Fixer le budget</Text>
          </TouchableOpacity>
        </View>

        {/* ── Mode selector ── */}
        <View style={styles.modeRow}>
          {Object.values(MODES).map((m) => (
            <TouchableOpacity
              key={m.label}
              style={[
                styles.modeBtn,
                mode === m.label && {
                  backgroundColor: m.color + "22",
                  borderColor: m.color,
                },
              ]}
              onPress={() => setMode(m.label)}
            >
              <Ionicons
                name={m.icon}
                size={20}
                color={mode === m.label ? m.color : "#555"}
              />
              <Text
                style={[
                  styles.modeLabel,
                  mode === m.label && { color: m.color },
                ]}
              >
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Strategy panel ── */}
        {analysisData && !analysisData.blocked && (
          <StrategyPanel data={analysisData} />
        )}

        {/* ── Blocked ── */}
        {analysisData?.blocked && (
          <View style={styles.blockedCard}>
            <Ionicons name="ban-outline" size={32} color="#F44336" />
            <Text style={styles.blockedCardText}>{analysisData.message}</Text>
          </View>
        )}

        {/* ── Grid ── */}
        {analysisData && !analysisData.blocked && (
          <>
            <MinesGrid
              recommendedCells={displayCells}
              bombCells={bombCells}
              onBombToggle={async (index) => {
                try {
                  selectPlayer.seekTo(0);
                  selectPlayer.play();
                } catch (e) {}
                setBombCells((prev) =>
                  prev.includes(index)
                    ? prev.filter((c) => c !== index)
                    : [...prev, index],
                );
              }}
              selectionMode={sessionState === "selecting"}
              maxBombs={maxBombs}
              disabled={
                sessionState !== "running" && sessionState !== "selecting"
              }
            />

            {/* Sélection bombes */}
            {sessionState === "selecting" && (
              <View style={styles.bombSection}>
                <Text style={styles.bombSectionTitle}>
                  Tour précédent :{" "}
                  {pendingResult === "WIN" ? "✓ Gagné" : "✗ Perdu"}
                </Text>
                <Text style={styles.bombSectionSubtitle}>
                  Sélectionnez exactement {maxBombs} bombe
                  {maxBombs > 1 ? "s" : ""} découverte
                  {maxBombs > 1 ? "s" : ""} ({bombCells.length}/{maxBombs})
                </Text>
                <TouchableOpacity
                  style={[
                    styles.bombConfirmBtn,
                    bombCells.length !== maxBombs && styles.disabledBtn,
                  ]}
                  onPress={processResult}
                  disabled={bombCells.length !== maxBombs}
                >
                  <Text style={styles.bombConfirmBtnText}>Confirmer</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Bouton LANCER — uniquement si idle */}
            {sessionState === "idle" && (
              <TouchableOpacity
                style={[
                  styles.launchBtn,
                  analysisData?.blocked && styles.disabledBtn,
                ]}
                onPress={handleLaunch}
                disabled={analysisData?.blocked}
              >
                <Ionicons name="flash" size={20} color="#0d1117" />
                <Text style={styles.launchBtnText}> Lancer l'analyse</Text>
              </TouchableOpacity>
            )}

            {/* Boutons WIN / LOSE — uniquement si running */}
            {sessionState === "running" && (
              <View style={styles.resultButtons}>
                <TouchableOpacity
                  style={[
                    styles.resultBtn,
                    styles.winBtn,
                    (!canPlay(bankroll) || analysisData?.blocked) &&
                      styles.disabledBtn,
                  ]}
                  onPress={() => handleResult("WIN")}
                  disabled={!canPlay(bankroll) || analysisData?.blocked}
                >
                  <Ionicons name="checkmark-circle" size={22} color="#4CAF50" />
                  <Text style={styles.resultBtnText}>WIN</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.resultBtn,
                    styles.loseBtn,
                    (!canPlay(bankroll) || analysisData?.blocked) &&
                      styles.disabledBtn,
                  ]}
                  onPress={() => handleResult("LOSE")}
                  disabled={!canPlay(bankroll) || analysisData?.blocked}
                >
                  <Ionicons name="close-circle" size={22} color="#F44336" />
                  <Text style={styles.resultBtnText}>LOSE</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Bouton ARRÊTER — tout sauf idle */}
            {sessionState !== "idle" && (
              <TouchableOpacity
                style={[
                  styles.stopBtn,
                  (sessionState === "launching" ||
                    sessionState === "transitioning") &&
                    styles.stopBtnLoading,
                ]}
                onPress={handleLaunch}
                disabled={
                  sessionState === "launching" ||
                  sessionState === "transitioning"
                }
              >
                {sessionState === "launching" ||
                sessionState === "transitioning" ? (
                  <Animated.View
                    style={{
                      transform: [
                        {
                          rotate: spinValue.interpolate({
                            inputRange: [0, 1],
                            outputRange: ["0deg", "360deg"],
                          }),
                        },
                      ],
                    }}
                  >
                    <Ionicons name="reload-outline" size={18} color="#555" />
                  </Animated.View>
                ) : (
                  <Animated.View
                    style={{
                      transform: [
                        {
                          rotate: stopSpinValue.interpolate({
                            inputRange: [0, 1],
                            outputRange: ["0deg", "360deg"],
                          }),
                        },
                      ],
                    }}
                  >
                    <Ionicons
                      name="stop-circle-outline"
                      size={18}
                      color="#888"
                    />
                  </Animated.View>
                )}
                <Text style={styles.stopBtnText}>
                  {sessionState === "launching" ||
                  sessionState === "transitioning"
                    ? "  Analyse en cours..."
                    : "  Arrêter"}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {/* ── Last result ── */}
        {lastResult && (
          <View style={styles.lastResultRow}>
            <Ionicons
              name={lastResult === "WIN" ? "trending-up" : "trending-down"}
              size={16}
              color={lastResult === "WIN" ? "#4CAF50" : "#F44336"}
            />
            <Text
              style={[
                styles.lastResultText,
                { color: lastResult === "WIN" ? "#4CAF50" : "#F44336" },
              ]}
            >
              {" "}
              Dernier résultat : {lastResult === "WIN" ? "Gagné" : "Perdu"}
            </Text>
          </View>
        )}

        {/* ── Chart ── */}
        <BankrollChart rounds={todayRounds} />

        {/* ── History ── */}
        {rounds.length > 0 && (
          <View style={styles.historyCard}>
            <View style={styles.historyTitleRow}>
              <Ionicons name="list-outline" size={16} color="#FFD700" />
              <Text style={styles.historyTitle}> Historique des rounds</Text>
            </View>
            <HistoryTable rounds={rounds} />
          </View>
        )}

        {/* ── Modal ajout fonds ── */}
        <Modal visible={showAddModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Fixer le budget</Text>
              <Text style={styles.modalSubtitle}>
                Le montant saisi remplacera votre bankroll actuelle.
              </Text>
              <View style={styles.modalInputWrapper}>
                <Ionicons
                  name="wallet-outline"
                  size={18}
                  color="#555"
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  style={styles.modalInput}
                  value={addAmount}
                  onChangeText={setAddAmount}
                  placeholder="Montant en Ar..."
                  placeholderTextColor="#555"
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => {
                    setShowAddModal(false);
                    setAddAmount("");
                  }}
                >
                  <Text style={styles.modalCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalConfirmBtn}
                  onPress={handleSetBudget}
                >
                  <Text style={styles.modalConfirmText}>Confirmer</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Fake navbar background */}
      <View style={{ height: insets.bottom, backgroundColor: "#0d1117" }} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0d1117" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 12,
    backgroundColor: "#1a1a2e",
    borderBottomWidth: 1,
    borderBottomColor: "#2d2d4e",
  },
  headerLeft: { flexDirection: "row", alignItems: "center" },
  appName: {
    color: "#FFD700",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1,
  },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: { padding: 4 },
  logoutBtn: { padding: 4 },
  countdownBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0d1117",
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  countdownUrgent: { borderColor: "#F44336", backgroundColor: "#3b0a0a" },
  countdownText: {
    color: "#FFD700",
    fontSize: 12,
    fontFamily: "monospace",
    fontWeight: "700",
  },
  countdownTextUrgent: { color: "#F44336" },
  bankrollCard: {
    margin: 16,
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  bankrollTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  username: { color: "#fff", fontSize: 14, fontWeight: "700" },
  subscription: { color: "#888", fontSize: 12, marginTop: 2 },
  winRateBadge: {
    alignItems: "center",
    backgroundColor: "#0d1117",
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  winRateValue: { color: "#4CAF50", fontSize: 20, fontWeight: "900" },
  winRateLabel: { color: "#555", fontSize: 10 },
  bankrollAmount: {
    color: "#FFD700",
    fontSize: 38,
    fontWeight: "900",
    marginBottom: 12,
  },
  bankrollCurrency: { fontSize: 20, color: "#888" },
  blockedBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#3b0a0a",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  blockedBannerText: { color: "#F44336", fontSize: 12 },
  addFundsBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFD700",
    borderRadius: 10,
    paddingVertical: 10,
  },
  addFundsText: { color: "#0d1117", fontWeight: "800", fontSize: 13 },
  modeRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 8,
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d2d4e",
    gap: 4,
  },
  modeLabel: { color: "#555", fontSize: 10, fontWeight: "700" },
  blockedCard: {
    margin: 16,
    backgroundColor: "#3b0a0a",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#F44336",
  },
  blockedCardText: {
    color: "#F44336",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
  },
  resultButtons: { flexDirection: "row", margin: 16, gap: 12 },
  resultBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    paddingVertical: 18,
    gap: 8,
  },
  winBtn: {
    backgroundColor: "#1b4332",
    borderWidth: 2,
    borderColor: "#4CAF50",
  },
  loseBtn: {
    backgroundColor: "#3b0a0a",
    borderWidth: 2,
    borderColor: "#F44336",
  },
  disabledBtn: { opacity: 0.4 },
  resultBtnText: { color: "#fff", fontSize: 18, fontWeight: "800" },
  lastResultRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: 8,
  },
  lastResultText: { fontSize: 14, fontWeight: "600" },
  historyCard: {
    margin: 16,
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  historyTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  historyTitle: { color: "#fff", fontSize: 14, fontWeight: "700" },
  tableWrapper: {
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#0d1117",
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    color: "#FFD700",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  tableBody: { maxHeight: 220 },
  tableRow: { flexDirection: "row", paddingVertical: 10, paddingHorizontal: 8 },
  tableRowAlt: { backgroundColor: "#0d1117" },
  tableCell: { fontSize: 12 },
  winText: { color: "#4CAF50", fontWeight: "700" },
  loseText: { color: "#F44336", fontWeight: "700" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalBox: {
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 24,
    width: "100%",
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  modalTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 16,
  },
  modalInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0d1117",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d2d4e",
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  modalInput: { flex: 1, color: "#fff", fontSize: 16, paddingVertical: 14 },
  modalButtons: { flexDirection: "row", gap: 12 },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: "#0d1117",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  modalCancelText: { color: "#888", fontWeight: "600" },
  modalConfirmBtn: {
    flex: 1,
    backgroundColor: "#FFD700",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
  },
  modalConfirmText: { color: "#0d1117", fontWeight: "900" },
  launchBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    margin: 16,
    backgroundColor: "#FFD700",
    borderRadius: 14,
    paddingVertical: 18,
  },
  launchBtnText: {
    color: "#0d1117",
    fontSize: 16,
    fontWeight: "900",
  },
  stopBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  stopBtnText: {
    color: "#888",
    fontSize: 14,
    fontWeight: "600",
  },
  bombSection: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: "#1a1a2e",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#FF9800",
    gap: 10,
  },
  bombSectionTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  bombSectionSubtitle: {
    color: "#888",
    fontSize: 12,
    lineHeight: 18,
  },
  bombConfirmBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFD700",
    borderRadius: 10,
    paddingVertical: 14,
  },
  bombConfirmBtnText: {
    color: "#0d1117",
    fontSize: 15,
    fontWeight: "900",
  },
  stopBtnLoading: {
    opacity: 0.5,
    borderColor: "#1a1a2e",
  },
  modalSubtitle: {
    color: "#888",
    fontSize: 12,
    marginBottom: 16,
    lineHeight: 18,
  },
});

export default HomeScreen;
