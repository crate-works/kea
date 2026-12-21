import Router, { RouterMiddleware } from "@koa/router";
import * as z from "zod";

import Application, { ApplicationType } from "../Application";
import License, { LicenseType } from "../License";
import User, { UserType } from "../User";
import { body } from "./util"

const applicationRouter = new Router<{
  application: ApplicationType;
  license: LicenseType;
  user: UserType;
}>().param("id", function (applicationId, ctx, next) {
  const application = Application.byId(applicationId);
  if (!application) {
    ctx.throw("application not found");
  }

  const license = License.byId(application.license_id);
  if (!license) {
    ctx.response.status = 404;
    return ctx.render("error/404", { msg: "license not found" });
  }

  const user = User.byId(application.user_id);
  if (!user) {
    ctx.throw("User not found");
  }

  ctx.state.application = application;
  ctx.state.license = license;
  ctx.state.user = user;

  return next();
});

applicationRouter.get("/application", async function (ctx) {
  const licenseUri = ctx.query["id"];
  if (!licenseUri) {
    // TODO: also check license uri format
    ctx.response.status = 400;
    return ctx.render("error/400", { msg: `Did not provide license ID` });
  }
  const license = License.byUri(licenseUri as string);
  if (!license) {
    ctx.response.status = 404;
    return ctx.render("error/404", { msg: `License "${licenseUri}" not found` });
  }
  if (!ctx.session.currentUser) {
    // TODO: do a redirect or add a login form or something
    ctx.response.status = 401;
    return ctx.render("error/401");
  }
  let user = User.byId(ctx.session.currentUser.id);
  return ctx.render("application/form", { license, user });
});
applicationRouter.get("/application/:id", async function (ctx) {
  return ctx.render("application");
});

const CreateApplicationReq = z.object({
  licenseId: z.string(),
  applicationText: z.string(),
});
applicationRouter.post("/application/new", body, async function (ctx, next) {
  const { licenseId, applicationText } = ctx.req.body as z.infer<typeof CreateApplicationReq>;
  
  const userId = ctx.state.user?.id
  if (!userId) {
    return ctx.status = 401;
  }

  Application.create(userId, licenseId, applicationText)
})

export { applicationRouter }