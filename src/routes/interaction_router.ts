import Router from "@koa/router";
import * as z from "zod";

import User from "../User";
import { body, LoginReq } from "./util";
import { provider } from "../oidc_provider";
import assert from "assert";

const interactionRouter = new Router();
interactionRouter.get("/interaction/:uid", async function (ctx, _next) {
  const {
    uid, prompt, params: _params, session: _session,
  } = await provider.interactionDetails(ctx.req, ctx.res);
  switch (prompt.name) {
    case 'login':
      return ctx.render('login/oidc_form', {
        uid,
        forgotPasswordHelp: "Please contact the administrator to reset your password.",
        requestAccountHelp: "Please contact the administrator to request an account.",
      })
    case 'consent':
      return ctx.render('consent', {
        uid,
        forgotPasswordHelp: "Please contact the administrator to reset your password.",
        requestAccountHelp: "Please contact the administrator to request an account.",
      })
  }
})
interactionRouter.post("/interaction/:uid/login", body, async function (ctx, _next) {
    const { uid, prompt: { name } } = await provider.interactionDetails(ctx.req, ctx.res);
    const { username, password: password } = ctx.req.body as z.infer<typeof LoginReq>;

    assert.equal(name, 'login')

    assert.equal(User.byUsername(username).username, username);
    const valid = await User.authenticate(username, password);

    if (!valid) {
      ctx.status = 401
      return ctx.render('login/oidc_form', {
        uid,
        forgotPasswordHelp: "Please contact the administrator to reset your password.",
        requestAccountHelp: "Please contact the administrator to request an account.",
        errorMessage: "Incorrect username or password"
      })
    }

    const result = {
      login: {
        accountId: username
      }
    }

    return provider.interactionFinished(ctx.req, ctx.res, result, {
      mergeWithLastSubmission: false,
    })
  })
interactionRouter.post('/interaction/:uid/confirm', body, async function (ctx, _next) {
    const interactionDetails = await provider.interactionDetails(ctx.req, ctx.res);
    const { prompt: { name, details }, params, session: { accountId } } = interactionDetails;
    assert.equal(name, 'consent');

    let { grantId } = interactionDetails;
    let grant;

    if (grantId) {
      // we'll be modifying existing grant in existing session
      grant = await provider.Grant.find(grantId);
    } else {
      // we're establishing a new grant
      grant = new provider.Grant({
        accountId,
        clientId: params.client_id,
      });
    }

    if (details.missingOIDCScope) {
      grant.addOIDCScope(details.missingOIDCScope.join(' '));
    }
    if (details.missingOIDCClaims) {
      grant.addOIDCClaims(details.missingOIDCClaims);
    }
    if (details.missingResourceScopes) {
      for (const [indicator, scope] of Object.entries(details.missingResourceScopes)) {
        grant.addResourceScope(indicator, scope.join(' '));
      }
    }
    if (details.rar) {
      for (const rar of details.rar) {
        grant.addRar(rar);
      }
    }

    grantId = await grant.save();

    const consent = {};
    if (!interactionDetails.grantId) {
      // we don't have to pass grantId to consent, we're just modifying existing one
      consent.grantId = grantId;
    }

    const result = { consent };
    return provider.interactionFinished(ctx.req, ctx.res, result, {
      mergeWithLastSubmission: true,
    });
  })

export { interactionRouter }