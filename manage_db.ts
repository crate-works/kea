// TODO: remove this file in favour of database.ts
import sqlite from "node:sqlite";
import bcrypt from "bcrypt";

const saltRounds = 10;

export const database = new sqlite.DatabaseSync("db.sqlite");

for (const table of ["users", "users_licenses", "licenses", "applications", "oidc"]) {
  database.exec(`DROP TABLE IF EXISTS ${table}`);
}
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
  // TODO: we're not using this yet
database.exec(`
    CREATE TABLE oidc(
      id TEXT PRIMARY KEY,
      payload TEXT
    ) STRICT
  `);

async function newLicense(
  license: {uri: string, name: string}
) {
  database.prepare(
    "INSERT INTO licenses (uri, name) VALUES (?, ?)",
  ).run(license.uri, license.name);
}

type User = {username: string, plaintext_password: string, licenses: number[], full_name: string, is_admin: number, applications?: {license: number, text?: string}[]}

async function newUser(
  user: User
) {
  const hashed_password = await bcrypt.hash(user.plaintext_password, saltRounds);
  const { lastInsertRowid: user_id } = database.prepare(
    "INSERT INTO users (username, password, full_name, is_admin) VALUES (?, ?, ?, ?)",
  ).run(user.username, hashed_password, user.full_name, user.is_admin || 0);
  console.log(user_id)
  user.applications?.forEach(({license, text}) => {
    database.prepare(
      "INSERT INTO applications (license_id, user_id, text) VALUES (?, ?, ?)"
    ).run(license, user_id, text || null);
  })
  user.licenses.map(license_id => {
    database.prepare(
      "INSERT INTO users_licenses (user_id, license_id) VALUES (?, ?)"
    ).run(user_id, license_id)
  })
}

const licenses = [
  {uri: "https://example.org/A", name: "Example License A"},
  {uri: "https://example.org/B", name: "Example License B"},
  {uri: "https://example.org/C", name: "Example License C"},
].map(newLicense)

const users = [
  {
    username: "admin@example.org",
    plaintext_password: "admin",
    full_name: "Administrator",
    is_admin: 1,
    licenses: [1, 2, 3],
  },
  {
    username: "jlocke@example.org",
    plaintext_password: "jlocke",
    full_name: "John Locke",
    licenses: [1],
    applications: [
      { license: 1, text: "Pretty please" },
    ],
  },
  {
    username: "dhume@example.org",
    plaintext_password: "dhume",
    full_name: "David Hume",
    licenses: [1, 2],
    applications: [
      { license: 1, text: "I'd like to access this data." },
    ],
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
    applications: [
      { license: 1, text: "Plleeeeeaaasssse" },
      { license: 2 }
    ],
  },
].map(newUser)