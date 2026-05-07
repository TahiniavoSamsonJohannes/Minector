import * as SecureStore from "expo-secure-store";
import { encryptData, decryptData } from "./cryptoManager";

const KEY = "subscription";

export const generateMachineCode = (name, deviceId) => {
  return encryptData({
    name,
    deviceId,
    type: "MACHINE_CODE",
    createdAt: new Date().toISOString(),
  });
};

export const activateSubscription = async (code, name, deviceId) => {
  const data = decryptData(code);

  if (!data) return { success: false, message: "Code invalide." };
  if (data.type !== "SUBSCRIPTION_CODE")
    return { success: false, message: "Type de code incorrect." };
  if (data.deviceId !== deviceId)
    return { success: false, message: "Appareil incorrect." };

  const now = new Date();
  // ✅ utilise expiresAt (champ généré par l'admin)
  const exp = new Date(data.expiresAt);
  if (now > exp) return { success: false, message: "Code expiré." };

  await SecureStore.setItemAsync(KEY, JSON.stringify(data));
  return { success: true };
};

export const checkSubscription = async () => {
  const raw = await SecureStore.getItemAsync(KEY);
  if (!raw) return { active: false, daysLeft: 0, expiresAt: null };

  const data = JSON.parse(raw);
  const now = new Date();
  // ✅ utilise expiresAt (champ du code admin)
  const exp = new Date(data.expiresAt);

  if (now >= exp) return { active: false, daysLeft: 0, expiresAt: null };

  const msLeft = exp - now;
  const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));

  return {
    active: true,
    daysLeft,
    expiresAt: data.expiresAt, // ← pour le countdown
  };
};

export const clearSubscription = async () => {
  await SecureStore.deleteItemAsync(KEY);
};
