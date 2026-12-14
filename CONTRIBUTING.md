# Contributing

Thanks for helping. Keep changes small and focused.

1. Use Node.js 20 or newer (`.nvmrc` pins 22). Run `npm ci` in the root (front end) and in `api/`.
2. Make your change on a branch and add tests next to the code: `src/**/*.test.ts(x)` (Vitest +
   Testing Library) for the front end, `api/test/*.test.js` (`node --test`) for the API.
3. Front end: `npm run check` (ESLint, Prettier check, TypeScript, tests) and `npm run build`.
   `npm run format` fixes formatting.
4. API: `cd api && npm test`. To include the MySQL tests, point the `SQL_*` variables at an
   empty test database and set `RUN_DB_TESTS=1` (the tests empty its tables).
5. Every SQL statement must use `?` placeholders; never build SQL from request input.
6. Open a pull request and fill in the template.

Never commit `.env` files or real passwords.
