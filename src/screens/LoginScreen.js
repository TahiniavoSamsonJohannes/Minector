import React, { useState } from "react";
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
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getUser } from "../services/database";
import { checkSubscription } from "../services/subscriptionManager";
import { useKeyboardAnimation } from "../hooks/useKeyboardAnimation";
import * as SecureStore from "expo-secure-store";
import { useNetworkCheck } from "../hooks/useNetworkCheck";
import NoConnectionScreen from "./NoConnectionScreen";

const LoginScreen = ({ onLoginSuccess, onGoToActivation }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const translateY = useKeyboardAnimation(-120);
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

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs.");
      return;
    }
    setLoading(true);
    try {
      const user = await getUser();

      if (
        !user ||
        user.name !== username.trim() ||
        user.password !== password
      ) {
        setTimeout(() => {
          Alert.alert("Erreur", "Nom d'utilisateur ou mot de passe incorrect.");
          setLoading(false);
        }, 3000);
        return;
      }

      const sub = await checkSubscription();
      if (!sub.active) {
        setTimeout(() => {
          onGoToActivation();
        }, 3000);
      } else {
        setTimeout(() => {
          onLoginSuccess(user);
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
          <Text style={styles.formTitle}>Connexion</Text>

          {/* Username */}
          <Text style={styles.label}>Nom d'utilisateur</Text>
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
          <Text style={styles.label}>Mot de passe</Text>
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

          {/* Bouton connexion */}
          <TouchableOpacity
            style={styles.loginButton}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#0d1117" />
            ) : (
              <>
                <Ionicons name="flash" size={18} color="#0d1117" />
                <Text style={styles.loginButtonText}> Se connecter</Text>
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
    paddingTop: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  appName: {
    color: "#FFD700",
    fontSize: 36,
    fontWeight: "900",
    letterSpacing: 3,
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
  loginButton: {
    backgroundColor: "#FFD700",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 28,
    flexDirection: "row",
    justifyContent: "center",
  },
  loginButtonText: {
    color: "#0d1117",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1,
  },
  links: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#1a1a2e",
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
  },
  linkText: {
    color: "#555",
    fontSize: 12,
  },
});

export default LoginScreen;
