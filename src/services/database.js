import * as SQLite from "expo-sqlite";

let db;

export const openDatabase = async () => {
  if (db) return db;
  db = await SQLite.openDatabaseAsync("minector.db");
  await createTables();
  return db;
};

const createTables = async () => {
  const database = await openDatabase();
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS user (
      id INTEGER PRIMARY KEY,
      name TEXT,
      password TEXT,
      deviceId TEXT,
      bankroll REAL,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS rounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bet REAL,
      mines INTEGER,
      cells INTEGER,
      mode TEXT,
      result TEXT,
      bankrollBefore REAL,
      bankrollAfter REAL,
      probability REAL,
      createdAt TEXT
    );
  `);
};

export const saveUser = async (name, password, deviceId) => {
  const database = await openDatabase();
  await database.runAsync(
    `INSERT OR REPLACE INTO user (id, name, password, deviceId, bankroll, createdAt)
     VALUES (1, ?, ?, ?, 5000, ?)`,
    [name, password, deviceId, new Date().toISOString()],
  );
};

export const getUser = async () => {
  const database = await openDatabase();
  return await database.getFirstAsync("SELECT * FROM user WHERE id = 1");
};

export const updateBankroll = async (amount) => {
  const database = await openDatabase();
  await database.runAsync("UPDATE user SET bankroll = ? WHERE id = 1", [
    amount,
  ]);
};

export const saveRound = async (r) => {
  const database = await openDatabase();
  await database.runAsync(
    `INSERT INTO rounds (bet, mines, cells, mode, result, bankrollBefore, bankrollAfter, probability, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      r.bet,
      r.mines,
      r.cells,
      r.mode,
      r.result,
      r.bankrollBefore,
      r.bankrollAfter,
      r.probability,
      new Date().toISOString(),
    ],
  );
};

// Tous les rounds (historique complet)
export const getRounds = async () => {
  const database = await openDatabase();
  return await database.getAllAsync(
    "SELECT * FROM rounds ORDER BY createdAt DESC LIMIT 50",
  );
};

// Rounds du jour uniquement → pour le chart quotidien
export const getTodayRounds = async () => {
  const database = await openDatabase();
  const today = new Date().toISOString().split("T")[0]; // "YYYY-MM-DD"
  return await database.getAllAsync(
    `SELECT * FROM rounds
     WHERE createdAt LIKE ?
     ORDER BY createdAt ASC`,
    [`${today}%`],
  );
};

export const resetDatabase = async () => {
  const database = await openDatabase();
  await database.execAsync(
    "DROP TABLE IF EXISTS user; DROP TABLE IF EXISTS rounds;",
  );
  db = null;
  await openDatabase();
};
