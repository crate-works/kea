import sqlite from "node:sqlite";
import User from "./User";
import License from "./License";

export const database = new sqlite.DatabaseSync("db.sqlite", { open: false })

// Migration stuff
export function migrate() {
  console.log('Running migrations')

  const user_version = database
    .prepare("PRAGMA user_version")
    .get()?.user_version;

  if (!(typeof user_version === "number")) {
    throw new Error(
      "database did not respond to `PRAGMA user_version`; this shouldn't be possible",
    );
  }

  switch (user_version) {
    // DON'T modify migration code for old versions, only add new migrations on top
    case 0:
      database.exec(`
          CREATE TABLE users(
            id INTEGER PRIMARY KEY,
            username TEXT UNIQUE,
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
      database.prepare("PRAGMA user_version = 1").get();
      console.log("Database updated to version one");
    // We want falling through the switch's default to happen for unrecognised versions
    case 1:
      database.exec(`
          ALTER TABLE users ADD COLUMN api_key TEXT
        `);
      database.prepare("PRAGMA user_version = 2").get();
      console.log("Database updated to version two");
    case 2:
      console.log("Database at latest version");
      break;
    default:
      throw new Error(`Unrecognised database version (${user_version})`);
  }
}

export function seed() {
  migrate()
  const licenses = [
    { uri: "https://example.org/A", name: "Example License A" },
    { uri: "https://example.org/B", name: "Example License B" },
    { uri: "https://example.org/C", name: "Example License C" },
    {
      uri: "https://www.ldaca.edu.au/licenses/gcsae/transcripts/v1/",
      name: "LDaCA GCSAE",
    },
  ];
  for (const {uri, name} of licenses) {
    License.create(uri, name);
  }
  const users = [
    {
      username: "admin@example.org",
      plaintext_password: "admin",
      full_name: "Administrator",
      is_admin: 1,
      licenses: [1, 2, 3, 4],
    },
    {
      username: "jlocke@example.org",
      plaintext_password: "jlocke",
      full_name: "John Locke",
      licenses: [1],
      applications: [{ license: 1, text: "Pretty please" }],
    },
    {
      username: "dhume@example.org",
      plaintext_password: "dhume",
      full_name: "David Hume",
      licenses: [1, 2],
      applications: [{ license: 1, text: "I'd like to access this data." }],
    },
    {
      username: "rdescartes@example.org",
      plaintext_password: "rdescartes",
      full_name: "Renée Descartes",
      licenses: [1, 2, 3],
    },
    {
      username: "ikant@example.org",
      plaintext_password: "ikant",
      full_name: "Immanuel Kant",
      licenses: [3],
      applications: [{ license: 1, text: "Plleeeeeaaasssse" }, { license: 2 }],
    },
  ];
  for (const user of users) {
    User.create(user);
  }
}