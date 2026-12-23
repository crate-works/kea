import { database } from "./database";
import * as z from "zod";
import User from "./User";

const schema = z.object({
  id: z.number(),
  uri: z.string(),
  name: z.string(),
});

export type LicenseType = z.infer<typeof schema>;

function byId(id: string | number | bigint) {
  return schema.optional().parse(
    database
      .prepare(
        `
      SELECT * from licenses
      WHERE id = ?
    `,
      )
      .get(id),
  );
}
function byUri(uri: string) {
  return schema.optional().parse(
    database
      .prepare(
        `
      SELECT * from licenses
      WHERE uri = ?
    `,
      )
      .get(uri),
  );
}

function users(licenseId: string) {
  const results = database
    .prepare(
      `
    SELECT u.* FROM users u
    RIGHT JOIN users_licenses ul
    ON ul.user_id = u.id
    WHERE ul.license_id = ?
  `,
    )
    .all(licenseId);
  return z.array(User.schema).parse(results);
}

function forUser(username: string) {
  // TODO: handle auth
  return database
    .prepare(
      `
    SELECT * FROM users_licenses ul
    JOIN licenses l ON ul.license_id = l.id
    JOIN users u ON u.id = ul.user_id
    WHERE u.username = ?
  `,
    )
    .all(username);
}

function deleteForUser(username: string, licenseId: string) {
  return database
    .prepare(
      `
    DELETE ul FROM users_licenses ul
    JOIN licenses l on ul.license_id = l.id
    JOIN users u on ul.username = u.username
    WHERE u.username = ? AND ul.license_id = ?
  `,
    )
    .run(username, licenseId);
}

function addForUser(username: string, licenseId: string) {
  // TODO: need some validation of licenseId
  // TODO: need to verify that the user exists
  // TODO: also that the user doesn't already have this license

  return database
    .prepare(
      `
    INSERT INTO users_licenses ul (username, license_id)
    VALUES (?, ?)
  `,
    )
    .run(username, licenseId);
}

export function all(): LicenseType[] {
  const schema = z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      uri: z.string(),
    }),
  );

  return schema.parse(database.prepare(`SELECT * FROM licenses`).all());
}

function create(uri: string, name: string) {
  return database
    .prepare(
      `
    INSERT INTO licenses (uri, name)
    VALUES (?, ?)
  `,
    )
    .run(uri, name);
}

function drop(uri: string) {
  return database
    .prepare(
      `
    DELETE FROM licenses WHERE id = ?
  `,
    )
    .run(uri);
}

function get(uri: string) {
  return database
    .prepare(
      `
    SELECT * FROM licenses
    WHERE uri = ?
  `,
    )
    .all(uri);
}

export default {
  all,
  byId,
  byUri,
  users,
  forUser,
  deleteForUser,
  addForUser,
  create,
  drop,
  get,
};
