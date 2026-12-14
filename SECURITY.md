# Security

## Reporting a vulnerability

Please do not open a public issue for security problems. Report them privately through the
repository's **Security** tab ("Report a vulnerability") or contact the maintainer directly.
Only the latest code on the default branch is supported.

## Notes

- The API has **no login**. Run it on localhost or a private network, or put authentication
  in front of it before exposing it to the internet.
- Every SQL statement uses `?` placeholders; request input is never part of the SQL text.
- Database errors are logged on the server and never sent to the browser.
- Database credentials come from environment variables (`api/.env`, git-ignored). An older
  version of this repository committed `api/.env`; if that password is used anywhere, change it.
