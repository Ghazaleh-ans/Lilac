<p align="center">
  <img src="docs/images/banner.png" alt="Lilac. Every card opens one petal at a time." width="100%">
</p>

Lilac is a flashcard app for learning a language, a few words a day. You say how well you remembered a word, and Lilac picks the day you see it next. Words you find hard come back soon, and words you know well leave you alone for longer.

It's named after the flower. A lilac floret has four petals, and each card in Lilac has four stages. As you learn a word, its petals open.

To see the design, download the [design file](docs/design/Lilac-flashcards.html), which has every page, and open it in a browser. How everything works is in the [rules](docs/rules/lilac-rules.md), and the tables are in the [database diagram](docs/database/lilac-schema.md).

## Where it stands

Every page of the design works, on phone and desktop. Lilac isn't online yet, but you can run it on your own computer.

**What works now**

- **Your account:** sign up, log in and log out with an email and a password, or with Google if you add your own keys. On Home, the round button with the first letter of your name opens a menu with Profile and Log out. Lilac sends you links to confirm your email and to set a new password.
- **Decks and cards:** create a deck and add cards one by one or from a CSV file. A card can mix languages that are written in different directions, such as German and Persian. You can edit and delete cards, change a deck's name and words a day, or delete the deck. Its page shows how many cards are waiting today, the reviews of the next days and how many words you know.
- **Studying:** go through today's cards from Home or from a deck's page. Each rating picks the day you see the word next. When a deck is finished for today, you see a kind message and your results.
- **Rewards:** every rating earns XP and counts for the daily goal and the streak. Eight cards in a row without a Hard earn a lucky flower. Home shows your level, today's flower, the flowers of this week and your days in a row. A session that reaches a new level ends with a page that celebrates it, and you can share the level on LinkedIn, Instagram, Facebook and X or copy a link to Lilac. Until Lilac is online, that link works only on your own computer.
- **Profile:** see what you have reached so far, and change your name, daily goal and language. You can also delete your account with everything in it.
- **Languages:** Lilac speaks English, German, Brazilian Portuguese and Persian, with every page laid out from right to left in Persian. It follows your browser until you choose one on Log in, Sign up or Profile. Your choice stays with your account and on the device, also after you log out.

**What comes next** is putting Lilac online, then help from AI. The plan is in the [milestones](https://github.com/Ghazaleh-ans/Lilac/milestones).

## Run it yourself

You need [Docker](https://docs.docker.com/get-docker/). In the project folder:

```bash
cp -n .env.example .env
grep -q '^BETTER_AUTH_SECRET=.' .env || { secret=$(openssl rand -hex 32) && printf '\nBETTER_AUTH_SECRET=%s\n' "$secret" >> .env; }
docker compose up
```

Then open <http://localhost:3000>. Your data is still there after `docker compose down`. After you get new code, run `docker compose up --build`. If it says that `BETTER_AUTH_SECRET` is missing, run the second command above first.

If your Lilac is from before it spoke Persian, a deck can have the same front twice, once with the Arabic "ي" or "ك" and once with the Persian "ی" or "ک". The new version doesn't start with those. Find them before you get the new code, and delete one of each in the app:

```bash
docker compose exec postgres psql -U lilac -c "select decks.name, array_agg(front) from cards join decks on decks.id = deck_id group by decks.id, translate(front, 'يك', 'یک') having count(*) > 1"
```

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
