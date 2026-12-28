.PHONY: up down dev check secret

up: secret
	docker compose up --build

down:
	docker compose down

dev: secret apps/web/.env
	@cmp -s .env apps/web/.env || echo "Warning: apps/web/.env is different from .env. To use .env for both, first move any changes you want to keep into .env, because this command replaces the file: ln -sf ../../.env apps/web/.env"
	docker compose up -d --wait postgres mailpit
	npm install
	npm run db:migrate -w apps/web
	npm run dev -w apps/web

check:
	npm run lint -w apps/web
	npm run typecheck -w apps/web
	npm test -w apps/web

# These two run only when the file is missing, so they never replace your settings.
.env:
	cp .env.example .env

# A link, so the settings stay in one file. After the "|": a newer .env does not run this again.
apps/web/.env: | .env
	ln -s ../../.env apps/web/.env

# Adds the secret only when it's missing, also to a .env from before the app had logins.
secret: .env
	@grep -q '^BETTER_AUTH_SECRET=.' .env || { secret=$$(openssl rand -hex 32) && printf '\nBETTER_AUTH_SECRET=%s\n' "$$secret" >> .env; }
