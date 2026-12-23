import * as z from "zod";

import { database } from "./database";

const schema = z.object({
  id: z.number(),
  user_id: z.number(),
  license_id: z.number(),
  text: z.string().nullable(),
});

export type ApplicationType = z.infer<typeof schema>;


function all() {
  return z.array(schema).parse(database
    .prepare(
      `
    SELECT * from applications
  `,
    )
    .all());
}


function create(userId: number, licenseId: string, text: string | null = null) {
  return database
    .prepare(
      `
      INSERT INTO applications (user_id, license_id, text) VALUES (?, ?, ?)
    `,
    )
    .run(userId, licenseId, text);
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

export default {
  all,
  create,
  byId,
  licenses,
  schema,
};
