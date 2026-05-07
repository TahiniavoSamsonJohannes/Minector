import React from "react";
import { View, Text, StyleSheet, ScrollView, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LineChart } from "react-native-chart-kit";

const { width } = Dimensions.get("window");

// Espacement fixe entre chaque point en pixels
const POINT_SPACING = 48;

const BankrollChart = ({ rounds }) => {
  if (!rounds || rounds.length < 2) {
    return (
      <View style={styles.placeholder}>
        <Ionicons name="stats-chart-outline" size={32} color="#555" />
        <Text style={styles.placeholderText}>
          Le graphique s'affichera après 2 rounds joués
        </Text>
      </View>
    );
  }

  const data = [...rounds].map((r) => r.bankrollAfter ?? 0);
  const labels = data.map((_, i) => (i % 5 === 0 ? `R${i + 1}` : ""));

  // Largeur dynamique : chaque point occupe POINT_SPACING px
  // Au minimum la largeur de l'écran
  const chartWidth = Math.max(width - 32, data.length * POINT_SPACING);

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Ionicons name="stats-chart-outline" size={16} color="#FFD700" />
        <Text style={styles.title}> Évolution de la bankroll</Text>
      </View>

      <View style={styles.chartWrapper}>
        {/* Scroll horizontal pour garder l'espacement fixe */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 16 }}
          // Positionné au bout (dernier point = le plus récent)
          onContentSizeChange={(contentWidth) => {}}
          ref={(ref) => {
            if (ref) {
              // Auto-scroll vers la droite (données les plus récentes)
              setTimeout(() => ref.scrollToEnd({ animated: false }), 100);
            }
          }}
        >
          <LineChart
            data={{ labels, datasets: [{ data, strokeWidth: 2 }] }}
            width={chartWidth}
            height={180}
            chartConfig={{
              backgroundColor: "#1a1a2e",
              backgroundGradientFrom: "#1a1a2e",
              backgroundGradientTo: "#16213e",
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(255, 215, 0, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(150, 150, 150, ${opacity})`,
              propsForDots: {
                r: "4",
                strokeWidth: "2",
                stroke: "#FFD700",
                fill: "#0d1117",
              },
              propsForBackgroundLines: {
                stroke: "#2d2d4e",
                strokeDasharray: "4",
              },
            }}
            bezier
            style={styles.chart}
            withInnerLines={true}
            withOuterLines={false}
            withVerticalLines={false}
          />
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    marginHorizontal: 16,
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  chartWrapper: {
    borderRadius: 10,
    overflow: "hidden",
  },
  chart: {
    borderRadius: 10,
  },
  placeholder: {
    margin: 16,
    padding: 24,
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2d2d4e",
    borderStyle: "dashed",
    gap: 8,
  },
  placeholderText: {
    color: "#888",
    fontSize: 13,
    textAlign: "center",
  },
});

export default BankrollChart;
