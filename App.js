import React, { useState, useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import * as SecureStore from "expo-secure-store";
import { openDatabase, resetDatabase } from "./src/services/database";
import RegisterScreen from "./src/screens/RegisterScreen";
import LoginScreen from "./src/screens/LoginScreen";
import ActivationScreen from "./src/screens/ActivationScreen";
import HomeScreen from "./src/screens/HomeScreen";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function App() {
  const [screen, setScreen] = useState("loading");
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    initialize();
  }, []);

  const initialize = async () => {
    // await resetDatabase();
    // await SecureStore.deleteItemAsync("subscription");
    // await SecureStore.deleteItemAsync("registered");
    // return;
    await openDatabase();
    const registered = await SecureStore.getItemAsync("registered");
    // Toujours passer par login à chaque ouverture
    setScreen(registered ? "login" : "register");
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    loadScreen("home", 2000);
  };

  const loadScreen = (screen, duration = 3000) => {
    setScreen("loading");
    setTimeout(() => {
      setScreen(screen);
    }, duration);
  };

  if (screen === "loading") {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

  if (screen === "register") {
    return (
      <RegisterScreen
        // Après inscription → login
        onRegistered={() => loadScreen("login")}
      />
    );
  }

  if (screen === "login") {
    return (
      <LoginScreen
        onLoginSuccess={handleLoginSuccess}
        onGoToActivation={() => loadScreen("activation")}
      />
    );
  }

  if (screen === "activation") {
    return (
      <ActivationScreen
        // Après activation → home
        onActivated={() => loadScreen("home")}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <HomeScreen
        user={currentUser}
        onExpired={() => loadScreen("activation")}
        onLogout={() => loadScreen("login")}
      />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: "#0d1117",
    justifyContent: "center",
    alignItems: "center",
  },
});
