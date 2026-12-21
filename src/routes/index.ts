import Router, { RouterMiddleware } from "@koa/router";
import * as z from "zod";
import { Middleware } from "koa";
import koaBody from "koa-body";
import User, { UserType } from "../User";
import { userRouter } from "./user_router.ts"
import { licenseRouter } from "./license_router.ts"
import { applicationRouter } from "./application_router.ts"
import { interactionRouter } from "./interaction_router.ts"
import { AuthState, body, validate, LoginReq } from "./util.ts";
import License from "../License.ts";

const router = new Router<AuthState>();
router.get("/", async (ctx) => {
  return ctx.render("home");
});

// TODO: admin login validation
router.get("/login", async (ctx) => {
  return ctx.render("login/form",
    {
      forgotPasswordHelp: "Please contact the administrator to reset your password.",
      requestAccountHelp: "Please contact the administrator to request an account.",
    }
  );
});
router.post("/login", body, validate(LoginReq), async (ctx) => {
  const { username, password } = ctx.req.body as z.infer<typeof LoginReq>;
  const valid = await User.authenticate(username, password);
  if (valid) {
    ctx.session.currentUser = User.byUsername(username);
    return ctx.render("home");
  } else {
  }
});
router.get("/logout", async (ctx) => {
  ctx.session = null;
  return ctx.redirect("/");
});



router.get("/entitlements", body, async (ctx, _next) => {
  const apiKey = ctx.headers["x-rems-api-key"];
  const userId = ctx.headers["x-rems-user-id"];
  console.log(`entitlements for ${userId}`)
  // TODO: validate api key and user id etc etc

  if (apiKey) {
    throw new Error("api keys not implemented");
  }
  if (typeof userId !== "string") {
    ctx.body = "x-rems-user-id should be a string";
    return;
  }

  const licenses = License.forUser(userId);
  // TODO: error handling for licenses

  ctx.body = licenses.map((license) => ({
    resource: license.uri,
    user: {
      userid: userId,
      // TODO: actually put them there
      name: null,
      email: null,
      // TODO: check if we really need organizations
      organizations: [{ "organization/id": null }],
      "notification-email": null,
      "researcher-status-by": null,
    },
    "application-id": 0,
    start: "1970-01-01T00:00:00.000Z",
    end: "1970-01-01T00:00:00.000Z",
    mail: null,
  }));
});
router.get("/catalogue/application", async (ctx, _next) => {
  const licenseId = ctx.query["id"];

  // TODO: fetch real license etc etc
  // TODO: add and render error templates
  // Error page for if license doesn't exist
  if (!licenseId || typeof licenseId !== "string") {
    return ctx.render("application/not_found");
  }

  const results = License.get(licenseId);

  if (results.length < 1) {
    return ctx.render("application/not_found");
  } else if (results.length > 1) {
    // TODO: other error
    // just redirect maybe? depends how someone got to this page
  } else {
    return ctx.render("application/form", {
      license: results[0],
      question: null,
    });
  }
});


router
  .use(userRouter.routes())
  .use(licenseRouter.routes())
  .use(applicationRouter.routes())
  .use(interactionRouter.routes())

export default router;
