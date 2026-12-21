import * as z from "zod";
import Router, { RouterMiddleware } from "@koa/router";
import koaBody from "koa-body";
import { Middleware } from "koa";
import { UserType } from "../User";

export function validate<T>(schema: z.ZodType<T>): RouterMiddleware {
  return async (ctx, next) => {
    const { data, error, success } = schema.safeParse(ctx.req.body);
    if (error) {
      ctx.status = 400;
      // TODO: make this error nicer
      ctx.body = {
        error: error.message,
      };
      return;
    }
    // TODO: can we type this?
    ctx.req.body = data;
    return next();
  };
}


export async function unimplemented(ctx: {
  response: { status: number };
  render: (arg0: string) => any;
}) {
  ctx.response.status = 501;
  return ctx.render("error/501");
}


export function admin(): Middleware {
   return async (ctx, next) => {
     if (!ctx.session.currentUser) {
       ctx.status = 401
      return ctx.render("error/401")
    } else if (!ctx.session.currentUser.is_admin) {
      ctx.status = 403
      return ctx.render("error/403")
    } else {
      return next()
    }
  }
}

export const body = koaBody({
  text: false,
  json: false,
  patchNode: true,
  patchKoa: true,
});

export type AuthState = {
  session: {
    currentUser?: UserType;
  } | null;
};

export const LoginReq = z.object({
  username: z.string(),
  password: z.string(),
});
