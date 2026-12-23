Small authorisation and authentication server

# Prerequisites

```
node >= v26
npm
```

# Getting started (dev environment setup)

Run Kea with

```shell
npm install
SESSION_SECRET=asdf npm run dev
```

To connect the license server with [huexolotl](https://github.com/crate-works/huexolotl/),

Modify Huexolotl's `.env` file with the following:

```sh
REMS_USER=admin@exmaple
REMS_ENDPOINT=localhost:3001
REMS_API_KEY=

OIDC_UPSTREAM_ISSUER=http://localhost:3001/oidc
OIDC_UPSTREAM_CLIENT_ID=authnz
OIDC_UPSTREAM_CLIENT_SECRET=authnz
```


## TODOs

- Licenses,
- resolve URIs to files that people can read
- API endpoint to grant a user a file

Password reset to generate a unique URL the admin can send to the user for them to choose their new password

<!-- TODO: write load test that creates like a thousand or such of users and licenses -->
<!-- TODO: bulk grant license flow (both multi license to one user; multi user to one license) -->

## Testing procedure

visit localhost:3000
attempt to visit /users and /licenses (should prompt for login)
login with admin:admin
create user
attempt to create user with the same details (should fail with 'user already exists')


