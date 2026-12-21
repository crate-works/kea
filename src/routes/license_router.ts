import Router, { RouterMiddleware } from "@koa/router";
import * as z from "zod";

import Application, { ApplicationType } from "../Application";
import License, { LicenseType } from "../License";
import User, { UserType } from "../User";
import { body, AuthState, unimplemented, validate } from "./util"

const licenseRouter = new Router<
  AuthState & {
    license: LicenseType;
    users: UserType[];
  }
>().param("id", function (licenseId, ctx, next) {
  const license = License.byId(licenseId);
  if (!license) {
    ctx.throw("License not found");
  } else {
    const users = License.users(licenseId);
  
    ctx.state.license = license;
    ctx.state.users = users || [];
  }

  return next();
});

licenseRouter.get("/licenses", async function (ctx) {
  const licenses = License.all();
  return ctx.render("license/list", { licenses });
});
licenseRouter.get("/licenses/:id", async function (ctx) {
  return ctx.render("license", ctx.state);
});
licenseRouter.get("/licenses/:id/grant", unimplemented);

const CreateLicenseReq = z.object({
  uri: z.string(),
  name: z.string(),
});
licenseRouter.post(
  "/licenses",
  body,
  validate(CreateLicenseReq),
  async function (ctx) {
    const { uri, name } = ctx.req.body as z.infer<typeof CreateLicenseReq>;
    const { changes, lastInsertRowid } = License.create(uri, name);

    const license = License.byId(lastInsertRowid);

    if (!license) {
      ctx.response.status = 500;
      return ctx.render("error/500");
    }
    ctx.redirect(`/licenses/${license.id}`);
  },
);

export { licenseRouter }