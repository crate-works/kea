import Router, { RouterMiddleware } from "@koa/router";
import * as z from "zod";

import Application, { ApplicationType } from "../Application";
import License, { LicenseType } from "../License";
import User, { UserType } from "../User";
import { body, AuthState, admin, validate } from "./util"

// Obviously the types here are really ugly
const userRouter = new Router<
  AuthState & {
    user?: UserType;
    licenses?: LicenseType[];
    applications?: ({id: string, user_id: string, text: string} & LicenseType)[];
  }
>({ prefix: "/users"}).param("id", function (userId, ctx, next) {
  const user = User.byId(userId);
  if (!user) {
    ctx.throw("User not found");
  }
  ctx.state.user = user;
  ctx.state.licenses = User.licenses(userId);
  ctx.state.applications = User.applications(userId);
  return next();
});

userRouter.use(admin())

userRouter.get("/", async function (ctx) {
  const applications = Application.all()
  const users = User.all().map(user => {
    user.applications = applications.filter(application => application.user_id === user.id)
    return user
  });
  return ctx.render("user/list", { users });
});

const CreateUserReq = z.object({
  username: z.string(),
  full_name: z.string(),
});
userRouter.post("/", body, validate(CreateUserReq), async function (ctx) {
  const { username, full_name } = ctx.req.body as z.infer<typeof CreateUserReq>;
  const { changes, lastInsertRowid } = User.create(username, full_name);
  if (!lastInsertRowid || changes !== 1) {
    ctx.throw("something went wrong");
  }
  const user = User.byId(lastInsertRowid);

  if (!user) {
    ctx.throw("something else went wrong");
  }
  ctx.redirect(`/users/${user.id}`);
});
userRouter.get("/:id", async function (ctx) {
  return ctx.render("user");
});
const DeleteUserReq = z.object({
  _method: z.enum(["delete"]),
  id: z.number(),
});
const ChangeUserReq = z.object<UserType>()
userRouter.post("/:id", validate(DeleteUserReq.or(ChangeUserReq)), async function (ctx) {
  const body = ctx.req.body as z.infer<typeof DeleteUserReq> | z.infer<typeof ChangeUserReq>
  if ("_method" in body && body._method === "delete") {
    // TODO: delete
  } else {
    // TODO: handle details update
  }
});
// TODO: implement reset password
userRouter.get("/:id/reset-password", async function (ctx) {
  ctx.body = `https://`
});

export { userRouter }