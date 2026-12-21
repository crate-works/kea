import sqlite from "node:sqlite";

const database = new sqlite.DatabaseSync("db.sqlite");

// Migration stuff
export function migrate() {
  const user_version = database.prepare("PRAGMA user_version").get()?.user_version

  if (!(typeof user_version === "number")) {
    throw new Error("database did not respond to `PRAGMA user_version`; this shouldn't be possible")
  }

  switch (user_version) {
    // DON'T modify migration code for old versions, only add new migrations on top
    case 0:
      database.exec(`
          CREATE TABLE users(
            id INTEGER PRIMARY KEY,
            username TEXT,
            full_name TEXT,
            password TEXT,
            is_admin INTEGER DEFAULT 0
          ) STRICT
        `);
      database.exec(`
          CREATE TABLE users_licenses(
            id INTEGER PRIMARY KEY,
            user_id INTEGER,
            license_id INTEGER
          ) STRICT
        `);
      database.exec(`
          CREATE TABLE licenses(
            id INTEGER PRIMARY KEY,
            uri TEXT,
            name TEXT
          ) STRICT
        `);
      database.exec(`
          CREATE TABLE applications(
            id INTEGER PRIMARY KEY,
            license_id INTEGER,
            user_id INTEGER,
            text TEXT
          ) STRICT
        `);
      database.prepare("PRAGMA user_version = 1").get()
      console.log('Database updated to version one')
    // We want falling through the switch's default to happen for unrecognised versions
    case 1: console.log('Database at latest version'); break;
    default:
      throw new Error(`Unrecognised database version (${user_version})`)
  }
}

// TODO: add stuff about migration and validation
export default database;
