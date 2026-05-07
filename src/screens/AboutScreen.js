import React, { useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
  BackHandler,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const APP_VERSION = "4.7.3";

const InfoRow = ({ icon, label, value, color = "#fff" }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoLeft}>
      <Ionicons name={icon} size={16} color="#FFD700" />
      <Text style={styles.infoLabel}> {label}</Text>
    </View>
    <Text style={[styles.infoValue, { color }]}>{value}</Text>
  </View>
);

const Section = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </View>
);

const AboutScreen = ({ onBack }) => {
  const insets = useSafeAreaInsets();

  // Intercepter le bouton retour système
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        onBack();
        return true; // ← true = on gère l'événement, empêche le comportement par défaut
      },
    );

    return () => subscription.remove();
  }, []);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back-outline" size={22} color="#FFD700" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>À propos</Text>
        <View style={{ width: 30 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Logo */}
        <View style={styles.logoSection}>
          <View>
            <Image
              style={[{ width: 80, height: 80, resizeMode: "contain" }]}
              source={require("../../assets/logo.png")}
            />
          </View>
          <Text style={styles.appName}>Minector</Text>
          <Text style={styles.appTagline}>Assistant analytique Mines</Text>
          <View style={styles.versionBadge}>
            <Text style={styles.versionText}>v{APP_VERSION}</Text>
          </View>
        </View>

        {/* Infos app */}
        <Section title="Informations">
          <InfoRow
            icon="code-slash-outline"
            label="Version"
            value={APP_VERSION}
          />
          <InfoRow
            icon="shield-checkmark-outline"
            label="Abonnement"
            value="Par code sécurisé"
          />
        </Section>

        {/* Modes de jeu */}
        <Section title="Modes de jeu">
          <View style={styles.modeCard}>
            <View style={[styles.modeDot, { backgroundColor: "#4CAF50" }]} />
            <View style={styles.modeInfo}>
              <Text style={styles.modeName}>🛡️ SAFE</Text>
              <Text style={styles.modeDesc}>
                3 mines · 1 case · x1.10 max{"\n"}
                Mise = 1/4 du budget · Survie maximale
              </Text>
            </View>
          </View>
          <View style={styles.modeCard}>
            <View style={[styles.modeDot, { backgroundColor: "#FF9800" }]} />
            <View style={styles.modeInfo}>
              <Text style={styles.modeName}>⚖️ BALANCED</Text>
              <Text style={styles.modeDesc}>
                5 mines · 1 à 3 cases · x1.95 max{"\n"}
                Mise = 1/4 du budget · Équilibre risque / gain
              </Text>
            </View>
          </View>
          <View style={styles.modeCard}>
            <View style={[styles.modeDot, { backgroundColor: "#F44336" }]} />
            <View style={styles.modeInfo}>
              <Text style={styles.modeName}>🔥 AGGRESSIVE</Text>
              <Text style={styles.modeDesc}>
                10 mines · 1 case · x1.61 max{"\n"}
                Mise = 1/4 du budget · Gains rapides, risque élevé
              </Text>
            </View>
          </View>
        </Section>

        {/* Multiplicateurs */}
        <Section title="Tableau des multiplicateurs">
          <View style={styles.tableHeader}>
            <Text
              style={[styles.tableCell, styles.tableHeaderText, { flex: 2 }]}
            >
              Mode
            </Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>
              1 case
            </Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>
              2 cases
            </Text>
            <Text style={[styles.tableCell, styles.tableHeaderText]}>
              3 cases
            </Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={[styles.tableCell, { flex: 2, color: "#4CAF50" }]}>
              🛡️ SAFE
            </Text>
            <Text style={styles.tableCell}>x1.10</Text>
            <Text style={styles.tableCell}>x1.25</Text>
            <Text style={styles.tableCell}>x1.44</Text>
          </View>
          <View style={[styles.tableRow, styles.tableRowAlt]}>
            <Text style={[styles.tableCell, { flex: 2, color: "#FF9800" }]}>
              ⚖️ BALANCED
            </Text>
            <Text style={styles.tableCell}>x1.21</Text>
            <Text style={styles.tableCell}>x1.53</Text>
            <Text style={styles.tableCell}>x1.95</Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={[styles.tableCell, { flex: 2, color: "#F44336" }]}>
              🔥 AGGRESSIVE
            </Text>
            <Text style={styles.tableCell}>x1.61</Text>
            <Text style={styles.tableCell}>x2.77</Text>
            <Text style={styles.tableCell}>x4.90</Text>
          </View>
        </Section>

        {/* Règles bankroll */}
        <Section title="Règles bankroll">
          <View style={styles.ruleRow}>
            <Ionicons
              name="checkmark-circle-outline"
              size={16}
              color="#4CAF50"
            />
            <Text style={styles.ruleText}> Mise minimum : 400 Ar</Text>
          </View>
          <View style={styles.ruleRow}>
            <Ionicons
              name="checkmark-circle-outline"
              size={16}
              color="#4CAF50"
            />
            <Text style={styles.ruleText}>
              {" "}
              Jeu bloqué si bankroll {"<"} 400 Ar
            </Text>
          </View>
          <View style={styles.ruleRow}>
            <Ionicons
              name="checkmark-circle-outline"
              size={16}
              color="#4CAF50"
            />
            <Text style={styles.ruleText}>
              {" "}
              Mode SAFE forcé si budget / 4 {"<"} 400 Ar
            </Text>
          </View>
          <View style={styles.ruleRow}>
            <Ionicons
              name="checkmark-circle-outline"
              size={16}
              color="#4CAF50"
            />
            <Text style={styles.ruleText}>
              {" "}
              Budget fixable manuellement à tout moment
            </Text>
          </View>
        </Section>

        {/* Avertissement */}
        <View style={styles.disclaimer}>
          <Ionicons name="warning-outline" size={18} color="#FF9800" />
          <Text style={styles.disclaimerText}>
            Minector est un outil d'analyse statistique uniquement. Il ne
            garantit aucun gain et ne constitue pas un conseil financier. Jouez
            de manière responsable.
          </Text>
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0d1117" },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 12,
    backgroundColor: "#1a1a2e",
    borderBottomWidth: 1,
    borderBottomColor: "#2d2d4e",
  },
  backBtn: { padding: 4 },
  headerTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },

  // Logo
  logoSection: {
    alignItems: "center",
    paddingVertical: 32,
  },
  appName: {
    color: "#FFD700",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 2,
  },
  appTagline: {
    color: "#555",
    fontSize: 13,
    marginTop: 4,
    letterSpacing: 1,
  },
  versionBadge: {
    marginTop: 10,
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  versionText: { color: "#888", fontSize: 12 },

  // Sections
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#2d2d4e",
  },
  sectionTitle: {
    color: "#FFD700",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 14,
  },

  // Info rows
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#2d2d4e",
  },
  infoLeft: { flexDirection: "row", alignItems: "center" },
  infoLabel: { color: "#888", fontSize: 13 },
  infoValue: { fontSize: 13, fontWeight: "600" },

  // Mode cards
  modeCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#2d2d4e",
    gap: 12,
  },
  modeDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  modeInfo: { flex: 1 },
  modeName: { color: "#fff", fontSize: 13, fontWeight: "700", marginBottom: 2 },
  modeDesc: { color: "#888", fontSize: 12, lineHeight: 18 },

  // Tableau
  tableHeader: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#2d2d4e",
    marginBottom: 4,
  },
  tableHeaderText: { color: "#FFD700", fontWeight: "700" },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 8,
  },
  tableRowAlt: {
    backgroundColor: "#0d1117",
    borderRadius: 6,
    paddingHorizontal: 4,
  },
  tableCell: { flex: 1, color: "#aaa", fontSize: 12 },

  // Règles
  ruleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#2d2d4e",
  },
  ruleText: { color: "#ccc", fontSize: 13 },

  // Disclaimer
  disclaimer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: "#2a1a00",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#FF9800",
    gap: 10,
  },
  disclaimerText: {
    flex: 1,
    color: "#aaa",
    fontSize: 12,
    lineHeight: 20,
  },
});

export default AboutScreen;
