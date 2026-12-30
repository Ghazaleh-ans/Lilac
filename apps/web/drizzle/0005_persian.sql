ALTER TABLE "cards" DROP CONSTRAINT "cards_deck_id_front_unique";--> statement-breakpoint
ALTER TABLE "user" DROP CONSTRAINT "user_language_check";--> statement-breakpoint
CREATE UNIQUE INDEX "cards_deck_id_front_unique" ON "cards" USING btree ("deck_id",translate(front, 'يك', 'یک'));--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_language_check" CHECK (language in ('en', 'de', 'pt-BR', 'fa'));