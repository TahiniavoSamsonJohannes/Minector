import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MODES } from "../engines/bankrollManager";

const StrategyPanel = ({ data }) => {
  if (!data || data.blocked) return null;

  const {
    mode,
    mines,
    cells,
    bet,
    confidenceScore,
    advice,
    tiers,
    potentialGain,
    warning,
  } = data;
  const modeConfig = MODES[mode];
  const color = modeConfig?.color || "#4CAF50";
  const scoreColor =
    confidenceScore >= 75
      ? "#4CAF50"
      : confidenceScore >= 50
        ? "#FF9800"
        : "#F44336";

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Recommandation</Text>

      {warning && (
        <View style={styles.warningBox}>
          <Ionicons name="warning-outline" size={14} color="#FF9800" />
          <Text style={styles.warningText}>{warning}</Text>
        </View>
      )}

      <View style={[styles.adviceBox, { borderLeftColor: color }]}>
        <Text style={styles.adviceText}>{advice}</Text>
      </View>

      <View style={styles.statsGrid}>
        <StatItem
          icon="nuclear-outline"
          label="Mines"
          value={mines}
          color={color}
        />
        <StatItem
          icon="apps-outline"
          label="Cases"
          value={cells}
          color={color}
        />
        <StatItem
          icon="cash-outline"
          label="Mise"
          value={`${bet} Ar`}
          color="#fff"
        />
        <StatItem
          icon="trending-up-outline"
          label="Gain potentiel"
          value={`${potentialGain} Ar`}
          color="#FFD700"
        />
      </View>

      <View style={styles.tiersContainer}>
        <Text style={styles.tiersTitle}>Paliers {mode}</Text>
        <View style={styles.tiers}>
          {tiers.map((t, i) => (
            <View
              key={i}
              style={[
                styles.tierItem,
                i + 1 === cells && {
                  backgroundColor: color + "22",
                  borderColor: color,
                },
              ]}
            >
              <Text style={styles.tierCells}>
                {t.count} case{t.count > 1 ? "s" : ""}
              </Text>
              <Text style={[styles.tierMultiplier, { color }]}>
                x{t.multiplier}
              </Text>
              <Text style={styles.tierGain}>
                +{Math.round(bet * t.multiplier - bet)} Ar
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.scoreRow}>
        <Text style={styles.scoreLabel}>Confiance</Text>
        <View style={styles.scoreBar}>
          <View
            style={[
              styles.scoreFill,
              { width: `${confidenceScore}%`, backgroundColor: scoreColor },
            ]}
          />
        </View>
        <Text style={[styles.scoreValue, { color: scoreColor }]}>
          {confidenceScore}/100
        </Text>
      </View>
    </View>
  );
};

const StatItem = ({ icon, label, value, color }) => (
  <View style={styles.statItem}>
    <Ionicons name={icon} size={18} color={color} />
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    margin: 16,
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  title: { color: "#fff", fontSize: 16, fontWeight: "700", marginBottom: 12 },
  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#3b2a00",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#FF9800",
  },
  warningText: { color: "#FF9800", fontSize: 12, flex: 1 },
  adviceBox: {
    backgroundColor: "#0d1b2a",
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    borderLeftWidth: 3,
  },
  adviceText: { color: "#ccc", fontSize: 13, lineHeight: 20 },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  statItem: {
    width: "48%",
    backgroundColor: "#0d1b2a",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginBottom: 8,
    gap: 4,
  },
  statValue: { fontSize: 16, fontWeight: "700" },
  statLabel: { color: "#888", fontSize: 11 },
  tiersContainer: { marginBottom: 14 },
  tiersTitle: {
    color: "#888",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  tiers: { flexDirection: "row", gap: 6 },
  tierItem: {
    flex: 1,
    backgroundColor: "#0d1b2a",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  tierCells: { color: "#888", fontSize: 10, marginBottom: 4 },
  tierMultiplier: { fontSize: 16, fontWeight: "800" },
  tierGain: { color: "#aaa", fontSize: 10, marginTop: 2 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  scoreLabel: { color: "#888", fontSize: 12, width: 70 },
  scoreBar: {
    flex: 1,
    height: 8,
    backgroundColor: "#0d1b2a",
    borderRadius: 4,
    overflow: "hidden",
  },
  scoreFill: { height: "100%", borderRadius: 4 },
  scoreValue: {
    fontSize: 12,
    fontWeight: "700",
    width: 55,
    textAlign: "right",
  },
});

export default StrategyPanel;
