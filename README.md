Small authorisation and authentication server

```shell
npm install
node ./seed.ts
SESSION_SECRET=asdf npm run dev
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


