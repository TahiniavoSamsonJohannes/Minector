import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  Animated,
  StatusBar,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Device from "expo-device";
import * as Clipboard from "expo-clipboard";
import {
  activateSubscription,
  generateMachineCode,
} from "../services/subscriptionManager";
import { getUser } from "../services/database";
import { useKeyboardAnimation } from "../hooks/useKeyboardAnimation";

const ActivationScreen = ({ onActivated, onGoToRegister }) => {
  const [subscriptionCode, setSubscriptionCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [machineCode, setMachineCode] = useState(null);
  const [copied, setCopied] = useState(false);
  const translateY = useKeyboardAnimation(60);

  useEffect(() => {
    loadMachineCode();
  }, []);

  const getDeviceId = () => {
    const brand = Device.brand || "unknown";
    const model = Device.modelName || "unknown";
    const os = Device.osVersion || "0";
    return `${brand}-${model}-${os}`.replace(/\s/g, "_");
  };

  const loadMachineCode = async () => {
    try {
      const user = await getUser();
      if (user) {
        const deviceId = getDeviceId();
        setMachineCode(generateMachineCode(user.name, deviceId));
      }
    } catch (e) {
      console.log("loadMachineCode error:", e);
    }
  };

  const handleCopy = async () => {
    if (!machineCode) return;

    await Clipboard.setStringAsync(machineCode);

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleContactAdmin = () => {
    const subject = encodeURIComponent("Demande d'abonnement Minector");
    const body = encodeURIComponent(
      `Bonjour,\n\nJe souhaite souscrire à un abonnement Minector.\n\nVoici mon code machine :\n${machineCode}\n\nMerci.`,
    );
    Linking.openURL(
      `mailto:minector471@gmail.com?subject=${subject}&body=${body}`,
    );
  };

  const handleActivate = async () => {
    if (!subscriptionCode.trim()) {
      Alert.alert("Erreur", "Veuillez entrer votre code d'abonnement.");
      return;
    }
    setLoading(true);
    try {
      const user = await getUser();
      const deviceId = getDeviceId();

      if (!user) {
        Alert.alert("Erreur", "Profil introuvable. Veuillez vous inscrire.");
        setLoading(false);
        return;
      }

      const result = await activateSubscription(
        subscriptionCode.trim(),
        user.name,
        deviceId,
      );

      if (result.success) {
        setTimeout(() => {
          Alert.alert("Succès", "Abonnement activé avec succès !", [
            { text: "Continuer", onPress: onActivated },
          ]);
        }, 3000);
      } else {
        setTimeout(() => {
          Alert.alert("Erreur d'activation", result.message);
        }, 3000);
      }
    } catch (e) {
      Alert.alert("Erreur", "Une erreur est survenue.");
    } finally {
      setTimeout(() => {
        setLoading(false);
      }, 3000);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <StatusBar backgroundColor="#0d1117" barStyle="light-content" />
      <Animated.View style={{ transform: [{ translateY }], width: "100%" }}>
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="flash" size={48} color="#FFD700" />
          <Text style={styles.appName}>Minector</Text>
          <Text style={styles.appTagline}>Activation de l'abonnement</Text>
        </View>

        {/* Section 1 : code machine */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="hardware-chip-outline" size={18} color="#FFD700" />
            <Text style={styles.sectionTitle}> ① Votre code machine</Text>
          </View>
          <Text style={styles.sectionDesc}>
            Envoyez ce code à l'administrateur pour recevoir votre code
            d'abonnement :
          </Text>

          <View style={styles.codeBox}>
            {machineCode ? (
              <Text style={styles.codeText} selectable>
                {machineCode}
              </Text>
            ) : (
              <ActivityIndicator color="#FFD700" />
            )}
          </View>

          <TouchableOpacity
            style={[styles.copyButton, copied && styles.copyButtonOk]}
            onPress={handleCopy}
            disabled={!machineCode}
          >
            <Ionicons
              name={copied ? "checkmark-done-outline" : "copy-outline"}
              size={16}
              color={copied ? "#4CAF50" : "#FFD700"}
            />
            <Text
              style={[styles.copyButtonText, copied && { color: "#4CAF50" }]}
            >
              {copied ? "  Copié !" : "  Copier le code"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Tarifs ── */}
        <View style={styles.pricingSection}>
          <View style={styles.sectionHeader}>
            <Ionicons name="pricetag-outline" size={18} color="#FFD700" />
            <Text style={styles.sectionTitle}> Tarifs d'abonnement</Text>
          </View>

          <View style={styles.pricingRow}>
            <View style={styles.pricingItem}>
              <Text style={styles.pricingDuration}>3 jours</Text>
              <Text style={styles.pricingPrice}>10 000 Ar</Text>
            </View>
            <View style={styles.pricingDivider} />
            <View style={styles.pricingItem}>
              <Text style={styles.pricingDuration}>7 jours</Text>
              <Text style={styles.pricingPrice}>30 000 Ar</Text>
              <View style={styles.popularBadge}>
                <Text style={styles.popularText}>Populaire</Text>
              </View>
            </View>
            <View style={styles.pricingDivider} />
            <View style={styles.pricingItem}>
              <Text style={styles.pricingDuration}>1 mois</Text>
              <Text style={styles.pricingPrice}>50 000 Ar</Text>
            </View>
          </View>

          {/* Bouton email */}
          <TouchableOpacity
            style={styles.emailBtn}
            onPress={handleContactAdmin}
          >
            <Ionicons name="mail-outline" size={18} color="#0d1117" />
            <Text style={styles.emailBtnText}>
              {" "}
              Envoyer une demande d'abonnement
            </Text>
          </TouchableOpacity>

          <Text style={styles.emailNote}>
            Votre code machine sera automatiquement inclus dans l'email.
          </Text>
        </View>

        {/* Séparateur */}
        <View style={styles.separator}>
          <View style={styles.separatorLine} />
          <Text style={styles.separatorText}>puis</Text>
          <View style={styles.separatorLine} />
        </View>

        {/* Section 2 : saisie code abonnement */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="key-outline" size={18} color="#FFD700" />
            <Text style={styles.sectionTitle}> ② Code d'abonnement</Text>
          </View>
          <Text style={styles.sectionDesc}>
            Collez ici le code reçu de l'administrateur :
          </Text>

          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={subscriptionCode}
              onChangeText={setSubscriptionCode}
              placeholder="Collez votre code ici..."
              placeholderTextColor="#555"
              multiline
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <TouchableOpacity
            style={styles.activateButton}
            onPress={handleActivate}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#0d1117" />
            ) : (
              <>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color="#0d1117"
                />
                <Text style={styles.activateButtonText}>
                  {" "}
                  Activer l'abonnement
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </Animated.View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#0d1117",
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginTop: 32,
    marginBottom: 28,
  },
  appName: {
    color: "#FFD700",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 2,
    marginTop: 6,
  },
  appTagline: {
    color: "#555",
    fontSize: 13,
    marginTop: 4,
    letterSpacing: 1,
  },
  section: {
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#2d2d4e",
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  sectionDesc: {
    color: "#888",
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 14,
  },
  codeBox: {
    backgroundColor: "#0d1117",
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: "#FFD700",
    marginBottom: 12,
    minHeight: 60,
    justifyContent: "center",
  },
  codeText: {
    color: "#FFD700",
    fontSize: 11,
    fontFamily: "monospace",
    lineHeight: 18,
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  copyButtonOk: {
    backgroundColor: "#1b4332",
    borderColor: "#4CAF50",
  },
  copyButtonText: {
    color: "#FFD700",
    fontSize: 14,
    fontWeight: "700",
  },
  separator: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#2d2d4e",
  },
  separatorText: {
    color: "#555",
    fontSize: 13,
    marginHorizontal: 12,
  },
  inputWrapper: {
    backgroundColor: "#0d1117",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d2d4e",
    marginBottom: 14,
  },
  input: {
    color: "#FFD700",
    fontSize: 12,
    fontFamily: "monospace",
    padding: 14,
    minHeight: 100,
    textAlignVertical: "top",
  },
  activateButton: {
    backgroundColor: "#FFD700",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  activateButtonText: {
    color: "#0d1117",
    fontSize: 15,
    fontWeight: "900",
  },
  backLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    padding: 8,
  },
  backLinkText: {
    color: "#555",
    fontSize: 13,
  },
  pricingSection: {
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#2d2d4e",
    marginBottom: 8,
  },
  pricingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    marginTop: 8,
  },
  pricingItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  pricingDuration: {
    color: "#888",
    fontSize: 12,
    fontWeight: "600",
  },
  pricingPrice: {
    color: "#FFD700",
    fontSize: 15,
    fontWeight: "900",
  },
  pricingDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#2d2d4e",
  },
  popularBadge: {
    backgroundColor: "#FFD700",
    borderRadius: 8,
    paddingVertical: 2,
    paddingHorizontal: 6,
    marginTop: 2,
  },
  popularText: {
    color: "#0d1117",
    fontSize: 9,
    fontWeight: "900",
  },
  emailBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFD700",
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 10,
  },
  emailBtnText: {
    maxWidth: "80%",
    color: "#0d1117",
    fontSize: 14,
    fontWeight: "900",
  },
  emailNote: {
    color: "#555",
    fontSize: 11,
    textAlign: "center",
  },
});

export default ActivationScreen;
