<p align="center">
  <img src="docs/images/banner.png" alt="Lilac. Every card opens one petal at a time." width="100%">
</p>

Lilac is a flashcard app for learning a language, a few words a day. You say how well you remembered a word, and Lilac picks the day you see it next. Words you find hard come back soon, and words you know well leave you alone for longer.

It's named after the flower. A lilac floret has four petals, and each card in Lilac has four stages. As you learn a word, its petals open.

To see the design, look at the pictures in [docs/images](docs/images). The [design file](docs/design/Lilac-flashcards.html) has every page: download it and open it in a browser. How everything works is in the [rules](docs/rules/lilac-rules.md).

## Where it stands

Lilac is still being built, so most of the design isn't in the app yet.

**What works now**

- You can sign up, log in and log out with an email and a password. Home only shows your name for now.
- One command starts the app and its database with Docker.
- The [database](docs/database/lilac-schema.md) is designed and tested. The app uses only its login tables so far.

**What comes next** is in the [milestones](https://github.com/Ghazaleh-ans/Lilac/milestones).

## Run it yourself

You need [Docker](https://docs.docker.com/get-docker/). In the project folder:

```bash
cp -n .env.example .env
grep -q '^BETTER_AUTH_SECRET=.' .env || { secret=$(openssl rand -hex 32) && printf '\nBETTER_AUTH_SECRET=%s\n' "$secret" >> .env; }
docker compose up
```

Then open <http://localhost:3000>. Your data is still there after `docker compose down`. After you get new code, run `docker compose up --build`. If it says that `BETTER_AUTH_SECRET` is missing, run the second command above first.

The settings are in `.env`. The second command adds `BETTER_AUTH_SECRET`, a random text that protects the logins. Keep it private, and don't change it later, because that logs everyone out. If port 3000 or 5432 is already in use, change `APP_PORT` or `POSTGRES_PORT` there. With another `APP_PORT`, open that port in the browser instead of 3000.

### Put it online

**Wait with this until [#32](https://github.com/Ghazaleh-ans/Lilac/issues/32) is done.** Until then, someone can sign up with another person's email address and keep them out.

You need a Linux server with Docker 28 or newer, because older versions can let others on the same network reach the app without the proxy. You also need a domain name.

1. Point the domain's `A` record to the server, and open ports 80 and 443. Don't add an `AAAA` record, because all IPv6 visitors would share one login limit.
2. Create `.env` with the first two commands from [Run it yourself](#run-it-yourself). Before the first start, choose your own `POSTGRES_PASSWORD` there.
3. In `.env`, remove the `#` before these two settings and use your own address, with `https://` and without a `/` at the end:

   ```bash
   COMPOSE_PROFILES=online
   BETTER_AUTH_URL=https://lilac.example.com
   ```

4. Run `docker compose up --build -d`.

This also starts [Caddy](https://caddyserver.com), a proxy that gets the https certificate and renews it. Visitors can reach Lilac only through it. It also gives each visitor their own login limit, so don't put another proxy or a CDN in front of it: everyone would share one limit again.

### Work on the code

You need [Node.js](https://nodejs.org) 22.18 or newer. Docker runs only the database. If you changed the password or `POSTGRES_PORT` in `.env`, change `DATABASE_URL` there too. `apps/web/.env` is a link to that file, so the settings stay in one place.

```bash
cp -n .env.example .env
grep -q '^BETTER_AUTH_SECRET=.' .env || { secret=$(openssl rand -hex 32) && printf '\nBETTER_AUTH_SECRET=%s\n' "$secret" >> .env; }
ln -sf ../../.env apps/web/.env
docker compose up -d --wait postgres
npm install
npm run db:migrate -w apps/web
npm run dev -w apps/web
```

To run the tests, use `npm test -w apps/web`. They don't need the database.

The browser tests build the app and open it at phone and desktop size. They add test accounts to your database. With the database running, use:

```bash
npx playwright install chromium
npm run test:e2e -w apps/web
```

GitHub runs all of these checks on every pull request. It also builds the Docker image and tests the login limit through the proxy.

### Shorter commands

If you have `make`, these do the same:

| Command | What it does |
|---|---|
| `make up` | Creates `.env` and its secret if they're missing, then builds and starts everything with Docker |
| `make down` | Stops everything and keeps your data |
| `make dev` | Creates the settings files if they're missing, then starts the database, the migrations and the app for working on the code |
| `make check` | Runs lint, the type check and the tests. Run `npm install` first |
