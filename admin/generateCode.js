/**
 * 🔧 generateCode.js — Script Admin Node.js
 * Génère les codes d'abonnement (aligné avec l'app)
 *
 * Usage : node admin/generateCode.js
 */

const readline = require("readline");

const SECRET_KEY = "M1n3s_A551st_4nt_S3_cr3t!_K3y_MG";

// ---- Crypto (identique à l'app) ----

const strToBytes = (str) => {
  const bytes = [];
  for (let i = 0; i < str.length; i++) bytes.push(str.charCodeAt(i));
  return bytes;
};

const bytesToStr = (bytes) => bytes.map((b) => String.fromCharCode(b)).join("");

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

  return result.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
};

const fromBase64 = (str) => {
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

  return bytesToStr(bytes);
};

const xorEncrypt = (text, key) => {
  let result = "";
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(
      text.charCodeAt(i) ^ key.charCodeAt(i % key.length),
    );
  }
  return result;
};

const encrypt = (data) =>
  toBase64(xorEncrypt(JSON.stringify(data), SECRET_KEY));

const decrypt = (code) => {
  try {
    return JSON.parse(xorEncrypt(fromBase64(code.trim()), SECRET_KEY));
  } catch {
    return null;
  }
};

// ---- Helpers ----

const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

const DURATIONS = {
  0: { days: 0, minutes: 5, label: "TEST_5MIN" }, // ← test
  1: { days: 3, label: "3_JOURS" },
  2: { days: 7, label: "7_JOURS" },
  3: { days: 30, label: "1_MOIS" },
};

const addTime = (days, minutes = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setMinutes(d.getMinutes() + minutes);
  return d.toISOString();
};

// ---- CLI ----

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (q) => new Promise((res) => rl.question(q, res));

// ---- MAIN ----

(async () => {
  console.log("\n🔐 ===== GÉNÉRATEUR DE CODE ABONNEMENT =====\n");

  const machineCode = await ask("📋 Collez le code machine :\n> ");
  const data = decrypt(machineCode);

  // ❌ validation
  if (!data || data.type !== "MACHINE_CODE") {
    console.log("\n❌ Code machine invalide.\n");
    rl.close();
    return;
  }

  // ✅ infos utilisateur
  console.log(`\n✅ Utilisateur : ${data.name}`);
  console.log(`   Device ID   : ${data.deviceId}`);
  console.log(`   Créé le     : ${data.createdAt}\n`);

  // 🎯 choix durée
  const choice = await ask(
    "📅 Durée ?\n  0 → TEST 5 minutes\n  1 → 3 jours\n  2 → 7 jours\n  3 → 1 mois\n> ",
  );

  const selected = DURATIONS[choice.trim()];

  if (!selected) {
    console.log("\n❌ Choix invalide.\n");
    rl.close();
    return;
  }

  const now = new Date();

  // ✅ CODE FINAL
  const subscriptionCode = encrypt({
    type: "SUBSCRIPTION_CODE",
    deviceId: data.deviceId,
    issuedAt: now.toISOString(),
    expiresAt: addTime(selected.days, selected.minutes ?? 0),
    subscriptionType: selected.label,
  });

  // ✅ affichage
  console.log("\n✅ CODE ABONNEMENT :");
  console.log("─".repeat(60));
  console.log(subscriptionCode);
  console.log("─".repeat(60));

  console.log(
    `\n📅 Valide ${selected.days} jours — Envoyez ce code à l'utilisateur.\n`,
  );

  rl.close();
})();
