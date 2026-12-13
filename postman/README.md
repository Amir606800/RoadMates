# Postman: admin login check

1. Import `RoadMates-Admin-Login.postman_collection.json` into Postman.
2. In the collection variables, enter `email` and `password` locally. Leave them out of exported/shared files.
3. Keep `api_base_url` as `http://localhost:8081/api/v1` when using the project's Docker Compose setup. If the Go backend is running directly on your host, use `http://localhost:8080/api/v1` instead.
4. Send **1. Admin login**. The response body and Postman test output show whether login succeeded and whether the account has the `admin` role. A failed assertion for “Account has admin role” means the credentials worked, but the account is not an administrator.
5. If login succeeds, send **2. Inspect current account and roles** to check the role returned by `/auth/me`.

The API does not have a separate admin login endpoint. The admin page signs in through `POST /api/v1/auth/login` and allows access only when `user.roles` includes `admin`. Admin credentials are provisioned at server startup from `ADMIN_EMAIL` and `ADMIN_PASSWORD`; setting those variables after an account has already been created does not automatically grant that account the admin role.

The collection sends the same `X-App-Version`, `X-Client`, and `X-Requested-With` headers as the web client. For HTTP 426, check that `app_version` meets the server's minimum supported app version. For HTTP 401, check the credentials and account status.
