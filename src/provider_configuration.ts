import { type Configuration } from "oidc-provider";
import { findAccount } from "../authentication.js";

import _SqliteAdapter from "./sqlite_adapter.js";

function _pkceRequired(_a: any, _b: any) {
  return false;
}

// TODO: custom error page
export default {
  findAccount,
  // refer to the documentation for other available configuration
  // TODO: sqlite adapter
  // adapter: SqliteAdapter,
  clients: [
    {
      // TODO: get id and secret from env
      client_id: "authnz",
      client_secret: "authnz",
      redirect_uris: [
        "http://localhost:8080/oauth/callback",
      ],
      response_types: ["code", "id_token", "code id_token"],
      grant_types: ["authorization_code", "refresh_token"],
      token_endpoint_auth_method: "client_secret_basic",
      claims_supported: [ ]
    },
  ],
  // claims: {
  //   openid: ['sub']
  // },
  // TODO:
  // jwks,
  clientBasedCORS() {
    return true;
  },
  interactions: {
    url(_ctx: any, interaction: { uid: any }) {
      return `/interaction/${interaction.uid}`;
    },
  },
  features: {
    devInteractions: { enabled: false },
  },
} as Configuration;
