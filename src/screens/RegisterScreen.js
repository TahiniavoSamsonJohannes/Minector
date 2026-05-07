import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  Animated,
  StatusBar,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";
import { getUser, saveUser } from "../services/database";
import { useKeyboardAnimation } from "../hooks/useKeyboardAnimation";
import { useNetworkCheck } from "../hooks/useNetworkCheck";
import NoConnectionScreen from "./NoConnectionScreen";

const RegisterScreen = ({ onRegistered }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const translateY = useKeyboardAnimation(-60);
  const { isConnected, retry } = useNetworkCheck();

  // ── Vérification réseau ──
  if (isConnected === null) {
    // En cours de vérification → loading
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

  if (isConnected === false) {
    return <NoConnectionScreen onRetry={retry} />;
  }

  const getDeviceId = () => {
    const brand = Device.brand || "unknown";
    const model = Device.modelName || "unknown";
    const os = Device.osVersion || "0";
    return `${brand}-${model}-${os}`.replace(/\s/g, "_");
  };

  const handleRegister = async () => {
    if (!username.trim()) {
      Alert.alert("Erreur", "Le nom d'utilisateur est requis.");
      return;
    }
    if (!password.trim()) {
      Alert.alert("Erreur", "Le mot de passe est requis.");
      return;
    }
    if (password.length < 4) {
      Alert.alert(
        "Erreur",
        "Le mot de passe doit contenir au moins 4 caractères.",
      );
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Erreur", "Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      const deviceId = getDeviceId();

      await saveUser(username.trim(), password, deviceId);
      await SecureStore.setItemAsync("registered", "true");
      console.log(await getUser());

      setTimeout(() => {
        onRegistered();
      }, 3000);
    } catch (e) {
      Alert.alert("Erreur", "Impossible de créer le profil.");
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
      <Animated.View
        style={{
          transform: [{ translateY }],
          width: "100%",
          alignItems: "center",
        }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Image style={[{ width: 80, height: 80, resizeMode: "contain"}]} source={require("../../assets/logo.png")} />
          <Text style={styles.appName}>Minector</Text>
          <Text style={styles.appTagline}>Assistant analytique Mines</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.formTitle}>Créer votre profil</Text>

          {/* Username */}
          <Text style={styles.label}>Nom d'utilisateur *</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="person-outline"
              size={18}
              color="#555"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="Votre nom..."
              placeholderTextColor="#555"
              autoCapitalize="words"
            />
          </View>

          {/* Password */}
          <Text style={styles.label}>Mot de passe *</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="lock-closed-outline"
              size={18}
              color="#555"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Votre mot de passe..."
              placeholderTextColor="#555"
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={18}
                color="#555"
              />
            </TouchableOpacity>
          </View>

          {/* Confirm Password */}
          <Text style={styles.label}>Confirmer le mot de passe *</Text>
          <View
            style={[
              styles.inputWrapper,
              confirmPassword.length > 0 && {
                borderColor:
                  confirmPassword === password ? "#4CAF50" : "#F44336",
              },
            ]}
          >
            <Ionicons
              name="lock-closed-outline"
              size={18}
              color="#555"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Répétez le mot de passe..."
              placeholderTextColor="#555"
              secureTextEntry={!showConfirm}
            />
            <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
              <Ionicons
                name={showConfirm ? "eye-off-outline" : "eye-outline"}
                size={18}
                color="#555"
              />
            </TouchableOpacity>
          </View>

          {/* Feedback correspondance */}
          {confirmPassword.length > 0 && (
            <View style={styles.matchRow}>
              <Ionicons
                name={
                  confirmPassword === password
                    ? "checkmark-circle"
                    : "close-circle"
                }
                size={14}
                color={confirmPassword === password ? "#4CAF50" : "#F44336"}
              />
              <Text
                style={[
                  styles.matchText,
                  {
                    color: confirmPassword === password ? "#4CAF50" : "#F44336",
                  },
                ]}
              >
                {confirmPassword === password
                  ? "  Les mots de passe correspondent"
                  : "  Les mots de passe ne correspondent pas"}
              </Text>
            </View>
          )}

          <Text style={styles.hint}>
            Vous utiliserez ce mot de passe à chaque connexion.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#0d1117" />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color="#0d1117"
                />
                <Text style={styles.buttonText}> Créer le profil</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </Animated.View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: "#0d1117",
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    flexGrow: 1,
    backgroundColor: "#0d1117",
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  appName: {
    color: "#FFD700",
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: 2,
    marginTop: 8,
  },
  appTagline: {
    color: "#555",
    fontSize: 13,
    marginTop: 4,
    letterSpacing: 1,
  },
  form: { width: "100%" },
  formTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 20,
    textAlign: "center",
  },
  label: {
    color: "#ccc",
    fontSize: 13,
    marginBottom: 6,
    marginTop: 14,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a2e",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2d2d4e",
    paddingHorizontal: 12,
  },
  inputIcon: { marginRight: 8 },
  input: {
    flex: 1,
    color: "#fff",
    fontSize: 15,
    paddingVertical: 14,
  },
  matchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  matchText: {
    fontSize: 12,
  },
  hint: {
    color: "#555",
    fontSize: 12,
    marginTop: 10,
    marginBottom: 4,
  },
  button: {
    backgroundColor: "#FFD700",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
    flexDirection: "row",
    justifyContent: "center",
  },
  buttonText: {
    color: "#0d1117",
    fontSize: 15,
    fontWeight: "800",
  },
});

export default RegisterScreen;
