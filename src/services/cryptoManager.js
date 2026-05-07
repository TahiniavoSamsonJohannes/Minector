/**
 * 🔐 cryptoManager.js
 * Algorithme XOR + Base64
 */

// Clé secrète — identique dans l'app ET dans le script admin
const SECRET_KEY = "M1n3s_A551st_4nt_S3_cr3t!_K3y_MG";

/**
 * Convertit une string en bytes (Uint8Array)
 */
const strToBytes = (str) => {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    bytes.push(str.charCodeAt(i));
  }
  return new Uint8Array(bytes);
};

/**
 * Convertit des bytes en string
 */
const bytesToStr = (bytes) => {
  let str = "";
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return str;
};

/**
 * Encode en Base64 URL-safe
 */
const toBase64 = (str) => {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let result = "";
  const bytes = strToBytes(str);
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i],
      b1 = bytes[i + 1] ?? 0,
      b2 = bytes[i + 2] ?? 0;
    result += chars[b0 >> 2];
    result += chars[((b0 & 3) << 4) | (b1 >> 4)];
    result += i + 1 < bytes.length ? chars[((b1 & 15) << 2) | (b2 >> 6)] : "=";
    result += i + 2 < bytes.length ? chars[b2 & 63] : "=";
  }
  // URL-safe
  return result.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
};

/**
 * Décode depuis Base64 URL-safe
 */
const fromBase64 = (str) => {
  // Restaurer Base64 standard
  let s = str.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";

  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = [];
  for (let i = 0; i < s.length; i += 4) {
    const b0 = chars.indexOf(s[i]);
    const b1 = chars.indexOf(s[i + 1]);
    const b2 = chars.indexOf(s[i + 2]);
    const b3 = chars.indexOf(s[i + 3]);
    bytes.push((b0 << 2) | (b1 >> 4));
    if (s[i + 2] !== "=") bytes.push(((b1 & 15) << 4) | (b2 >> 2));
    if (s[i + 3] !== "=") bytes.push(((b2 & 3) << 6) | b3);
  }
  return bytesToStr(new Uint8Array(bytes));
};

/**
 * XOR simple avec la clé (chiffrement symétrique léger)
 * Suffisant pour un usage offline avec clé partagée
 */
const xorEncrypt = (text, key) => {
  let result = "";
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(
      text.charCodeAt(i) ^ key.charCodeAt(i % key.length),
    );
  }
  return result;
};

/**
 * Chiffre un objet JSON → string Base64 URL-safe
 */
export const encryptData = (data) => {
  const json = JSON.stringify(data);
  const encrypted = xorEncrypt(json, SECRET_KEY);
  return toBase64(encrypted);
};

/**
 * Déchiffre une string Base64 URL-safe → objet JSON
 */
export const decryptData = (code) => {
  try {
    const decoded = fromBase64(code.trim());
    const decrypted = xorEncrypt(decoded, SECRET_KEY); // XOR est son propre inverse
    return JSON.parse(decrypted);
  } catch (e) {
    return null;
  }
};
