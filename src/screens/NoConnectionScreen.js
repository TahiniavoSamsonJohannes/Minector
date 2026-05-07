import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const NoConnectionScreen = ({ onRetry }) => {
  const openWifiSettings = () => {
    // Ouvre les paramètres réseau Android
    Linking.openSettings();
  };

  return (
    <View style={styles.container}>

      {/* Icône */}
      <View style={styles.iconCircle}>
        <Ionicons name="wifi-outline" size={56} color="#555" />
      </View>

      {/* Message */}
      <Text style={styles.title}>Données cellulaires désactivées</Text>
      <Text style={styles.description}>
        Veuillez activer vos données cellulaires ou vous connecter à un réseau
        Wi-Fi.
      </Text>

      {/* Boutons */}
      <TouchableOpacity style={styles.settingsBtn} onPress={openWifiSettings}>
        <Ionicons name="settings-outline" size={18} color="#0d1117" />
        <Text style={styles.settingsBtnText}>
          {" "}
          Ouvrir les paramètres réseau
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.retryBtn} onPress={onRetry}>
        <Ionicons name="reload-outline" size={18} color="#FFD700" />
        <Text style={styles.retryBtnText}> Réessayer</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0d1117",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 40,
  },
  appName: {
    color: "#FFD700",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 2,
  },
  iconCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#1a1a2e",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#555",
    marginBottom: 28,
  },
  title: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 16,
  },
  description: {
    color: "#888",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 36,
  },
  settingsBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFD700",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: "100%",
    marginBottom: 12,
  },
  settingsBtnText: {
    color: "#0d1117",
    fontSize: 15,
    fontWeight: "900",
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1a1a2e",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: "100%",
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  retryBtnText: {
    color: "#FFD700",
    fontSize: 15,
    fontWeight: "700",
  },
});

export default NoConnectionScreen;
