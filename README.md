<p align="center">
  <img src="docs/images/banner.png" alt="Lilac. Every card opens one petal at a time." width="100%">
</p>

Lilac is a flashcard app for learning a language, a few words a day. You say how well you remembered a word, and Lilac picks the day you see it next. Words you find hard come back soon, and words you know well leave you alone for longer.

It's named after the flower. A lilac floret has four petals, and each card in Lilac has four stages. As you learn a word, its petals open.

To see the design, look at the pictures in [docs/images](docs/images). The [design file](docs/design/Lilac-flashcards.html) has every page: download it and open it in a browser. How everything works is in the [rules](docs/rules/lilac-rules.md).

## Where it stands

Lilac is still being built, so most of the design isn't in the app yet.

**What works now**

- You can sign up, log in and log out with an email and a password, or with Google if you add your own keys. Lilac sends you links to confirm your email and to set a new password.
- You can create a deck, find it on Home, open its page and add cards one by one or from a CSV file. You can edit and delete its cards, change the deck's name and words a day, or delete the deck. Its page shows how many cards are waiting today, the reviews of the next days and how many words you know. "Study" goes through today's cards, and each rating picks the day you see the word next. When a deck is finished for today, you see a kind message and your results. Eight cards in a row without a Hard earn a lucky flower. Home adds up the cards that are ready in all your decks, and "Start studying" there leads to a session. Every rating earns XP and counts for the daily goal and the streak. Home shows your level, today's flower, the flowers of this week and your days in a row. Your profile shows what you have reached so far, and you can change your name and daily goal there.
- Lilac speaks English, German and Brazilian Portuguese. It follows your browser until you choose one on Log in, Sign up or your profile. Your choice stays with your account and on the device, also after you log out.
- One command starts the app and its database with Docker.
- The [database](docs/database/lilac-schema.md) is designed and tested.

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

Lilac doesn't send real emails until you tell it how. [Mailpit](https://mailpit.axllent.org) catches them, and you can read them at <http://localhost:8025>. To send real ones, set `SMTP_URL` and `EMAIL_FROM` in `.env` with the details from your email provider.

### Log in with Google

Without Google keys, Lilac hides the Google buttons. To get keys:

1. Open the [Google Cloud console](https://console.cloud.google.com) and create a project.
2. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview) and choose **Get started**. Enter a name for the app and your email, and choose **External** as the audience.
3. Under **Audience**, add your own Google address as a test user. While the app is in testing, only test users can log in.
4. Under **Clients**, create a client of the type **Web application**. Under **Authorized redirect URIs**, add `http://localhost:3000/api/auth/callback/google`. With another `APP_PORT`, use that port.
5. Copy the client ID and the client secret into `.env` straight away, because Google shows the secret only once:

```bash
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
```

Then start Lilac again. Keep the secret private.

If you remove the keys later, people who only used Google can still get in. On Log in, "Forgot your password?" sends them a link to set a password for the same account.

### Work on the code

You need [Node.js](https://nodejs.org) 22.18 or newer. Docker runs only the database and Mailpit. If you changed the password or `POSTGRES_PORT` in `.env`, change `DATABASE_URL` there too. `apps/web/.env` is a link to that file, so the settings stay in one place.

```bash
cp -n .env.example .env
grep -q '^BETTER_AUTH_SECRET=.' .env || { secret=$(openssl rand -hex 32) && printf '\nBETTER_AUTH_SECRET=%s\n' "$secret" >> .env; }
ln -sf ../../.env apps/web/.env
docker compose up -d --wait postgres mailpit
npm install
npm run db:migrate -w apps/web
npm run dev -w apps/web
```

To run the tests, use `npm test -w apps/web`. They don't need the database.

The browser tests build the app and open it at phone and desktop size. They use a database of their own, `lilac_e2e`, and create it if it's missing. With the database and Mailpit running, use:

```bash
npx playwright install chromium
npm run test:e2e -w apps/web
```

GitHub runs all of these checks on every pull request, and also builds the Docker image.

### Shorter commands

If you have `make`, these do the same:

| Command | What it does |
|---|---|
| `make up` | Creates `.env` and its secret if they're missing, then builds and starts everything with Docker |
| `make down` | Stops everything and keeps your data |
| `make dev` | Creates the settings files if they're missing, then starts the database, Mailpit, the migrations and the app for working on the code |
| `make check` | Runs lint, the type check and the tests. Run `npm install` first |
