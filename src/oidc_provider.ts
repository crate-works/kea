import type Koa from "koa";

import oidc from "oidc-provider";
import providerConfig from "./provider_configuration";

// TODO: get post and host from config
export const provider: any = new oidc("http://localhost:3001/oidc", {
  ...providerConfig,
  async loadExistingGrant(ctx: Koa.Context) {
    const grantId =
      ctx.oidc.result?.consent?.grantId ||
      ctx.oidc.session.grantIdFor(ctx.oidc.client.clientId);

    if (grantId) {
      const existing = await ctx.oidc.provider.Grant.find(grantId);

      if (ctx.oidc.account && existing.exp < ctx.oidc.session.exp) {
        existing.exp = ctx.oidc.session.exp;

        await existing.save();
      }
      return existing
    }

    const grant = new ctx.oidc.provider.Grant({
      clientId: ctx.oidc.client.clientId,
      accountId: ctx.oidc.session.accountId,
    });

    grant.addOIDCScope("openid email profile");
    grant.addOIDCClaims(["full_name"]);
    await grant.save();
    return grant;
  },
});
