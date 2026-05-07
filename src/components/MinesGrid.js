import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const TOTAL_CELLS = 25;

/**
 * MinesGrid
 *
 * Props :
 * - recommendedCells : number[]          — cellules recommandées par le système
 * - bombCells        : number[]          — bombes sélectionnées par le joueur
 * - onBombToggle     : (index) => void   — toggle bombe
 * - selectionMode    : boolean           — true = joueur sélectionne les bombes
 * - maxBombs         : number            — nb max de bombes sélectionnables
 * - disabled         : boolean
 */
const MinesGrid = ({
  recommendedCells = [],
  bombCells = [],
  onBombToggle,
  selectionMode = false,
  maxBombs = 3,
  disabled = false,
}) => (
  <View style={styles.container}>
    {/* Bannière mode sélection */}
    {selectionMode && (
      <View style={styles.selectionBanner}>
        <Ionicons name="nuclear-outline" size={14} color="#FF9800" />
        <Text style={styles.selectionText}>
          {" "}
          Sélectionnez les bombes découvertes ({bombCells.length}/{maxBombs})
        </Text>
      </View>
    )}

    <View style={styles.grid}>
      {Array.from({ length: TOTAL_CELLS }, (_, index) => {
        // En mode sélection, la grille est vide (aucune cellule recommandée affichée)
        const isRecommended =
          !selectionMode && recommendedCells.includes(index);
        const isBomb = bombCells.includes(index);
        const isMaxReached = bombCells.length >= maxBombs && !isBomb;

        return (
          <TouchableOpacity
            key={index}
            style={[
              styles.cell,
              isRecommended && styles.cellRecommended,
              isBomb && styles.cellBomb,
              !isRecommended && !isBomb && styles.cellNeutral,
              isMaxReached && selectionMode && styles.cellDisabled,
            ]}
            onPress={() => {
              if (!selectionMode || disabled) return;
              // Bloquer si max atteint et cellule pas encore sélectionnée
              if (isMaxReached) return;
              onBombToggle?.(index);
            }}
            activeOpacity={selectionMode && !isMaxReached ? 0.6 : 1}
          >
            {isBomb ? (
              <Ionicons name="nuclear" size={20} color="#F44336" />
            ) : isRecommended ? (
              <Ionicons name="checkmark-circle" size={22} color="#4CAF50" />
            ) : (
              <Ionicons name="square-outline" size={18} color="#2d2d4e" />
            )}
          </TouchableOpacity>
        );
      })}
    </View>

    {/* Légende */}
    <View style={styles.legendRow}>
      {!selectionMode && recommendedCells.length > 0 && (
        <View style={styles.legendItem}>
          <Ionicons name="checkmark-circle" size={13} color="#4CAF50" />
          <Text style={styles.legendText}> À cliquer</Text>
        </View>
      )}
      {selectionMode && (
        <View style={styles.legendItem}>
          <Ionicons name="nuclear" size={13} color="#F44336" />
          <Text style={styles.legendText}> Bombe découverte</Text>
        </View>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { alignItems: "center", marginVertical: 12 },
  selectionBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2a1a00",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FF9800",
  },
  selectionText: { color: "#FF9800", fontSize: 12, fontWeight: "600" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: 275,
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  cell: {
    width: 47,
    height: 47,
    margin: 2,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  cellRecommended: {
    backgroundColor: "#1b4332",
    borderWidth: 2,
    borderColor: "#4CAF50",
  },
  cellBomb: {
    backgroundColor: "#3b0a0a",
    borderWidth: 2,
    borderColor: "#F44336",
  },
  cellNeutral: {
    backgroundColor: "#16213e",
    borderWidth: 1,
    borderColor: "#1a1a2e",
  },
  cellDisabled: {
    opacity: 0.35,
  },
  legendRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 8,
  },
  legendItem: { flexDirection: "row", alignItems: "center" },
  legendText: { color: "#888", fontSize: 11 },
});

export default MinesGrid;
