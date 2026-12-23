import crypto from "node:crypto";
import * as z from "zod";
import bcrypt from "bcrypt";

import { database } from "./database";
import { ApplicationType } from "./Application";

const schema = z.object({
  id: z.number(),
  is_admin: z.number().transform(value => {
    if (value === 1) {
      return true
    } else {
      return false
    }
  }),
  username: z.string(),
  full_name: z.string(),
  applications: z.array(z.object<ApplicationType>()).optional(),
});

export type UserType = z.infer<typeof schema>;

function all() {
  return z.array(schema).parse(database
      .prepare(
        `
    SELECT * from users
  `,
      )
    .all());
}

async function create(user: {
  username: string;
  plaintext_password: string;
  licenses: number[];
  full_name: string;
  is_admin?: number;
  applications?: { license: number; text?: string }[];
}) {
  const saltRounds = 10;

  const hashed_password = await bcrypt.hash(
    user.plaintext_password,
    saltRounds,
  );
  const api_key = crypto.randomUUID();
  return database
    .prepare(
      `
    INSERT INTO users (username, password, full_name, is_admin, api_key) VALUES (?, ?, ?, ?, ?)
  `,
    )
    .run(
      user.username,
      hashed_password,
      user.full_name,
      user.is_admin || 0,
      api_key,
    );
}

function byId(id: string | number | bigint) {
  return schema.parse(
    database
      .prepare(
        `
    SELECT * from users
    WHERE id = ?
  `,
      )
      .get(id),
  );
}

function byUsername(username: string) {
  return schema.parse(
    database
      .prepare(
        `
    SELECT * from users
    WHERE username = ?
  `,
      )
      .get(username),
  );
}

function licenses(userId: string) {
  const schema = z.array(
    z.object({
      id: z.number(),
      uri: z.string(),
      name: z.string(),
    }),
  );

  return schema.parse(
    database
      .prepare(
        `
      SELECT * FROM users_licenses ul
      JOIN licenses l ON ul.license_id = l.id
      WHERE ul.user_id = ?
    `,
      )
      .all(userId),
  );
}

function applications(userId: string) {
  const schema = z.array(
    z.object({
      id: z.number(),
      user_id: z.number(),
      text: z.string().nullable(),
      name: z.string(),
      uri: z.string(),
    }),
  );

  return schema.parse(
    database
      .prepare(
        `
      SELECT * FROM applications a
      JOIN licenses l ON a.license_id = l.id
      WHERE a.user_id = ?
    `,
      )
      .all(userId),
  );
}

/**
 * 
 * @param username 
 * @param providedApiKey 
 * @param adminOnly (default `true`) refuse to validate non-admin API keys
 * @returns 
 */
function validateApiKey(username: string, providedApiKey: string, adminOnly = true) {
  const user = database.prepare(
    "SELECT is_admin, api_key from users where username = ?"
  ).get(username)
  if (providedApiKey) {
    if (adminOnly && !user?.is_admin) {
      return false
    }
    return user?.api_key === providedApiKey
  }
  return false
}

async function authenticate(username: string, password: string) {
  const query = database.prepare(
    "SELECT password FROM users WHERE username = ?",
  );

  const users = query.all(username);

  if (users.length > 1) {
    throw new Error(`More than 1 '${username}' user found`);
  }
  if (users.length < 1) {
    throw new Error(`User '${username}' not found`);
  }

  if (typeof users[0].password === "string") {
    return bcrypt.compare(password, users[0].password);
  } else {
    return false;
  }
}

export default {
  all,
  create,
  byId,
  byUsername,
  licenses,
  applications,
  schema,
  authenticate,
  validateApiKey
};
