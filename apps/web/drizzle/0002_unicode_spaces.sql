-- Fails on a database that isn't UTF-8, where cards_front_check would reject every card.
SELECT 'a' IS NFC NORMALIZED;--> statement-breakpoint
ALTER TABLE "cards" DROP CONSTRAINT "cards_front_check";--> statement-breakpoint
ALTER TABLE "cards" DROP CONSTRAINT "cards_back_check";--> statement-breakpoint
ALTER TABLE "decks" DROP CONSTRAINT "decks_name_check";--> statement-breakpoint
ALTER TABLE "cards" ADD CONSTRAINT "cards_front_check" CHECK (front ~ '^[^\t-\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff](.*[^\t-\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff])?$' and front is nfc normalized and length(front) <= 500);--> statement-breakpoint
ALTER TABLE "cards" ADD CONSTRAINT "cards_back_check" CHECK (back ~ '[^\t-\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]');--> statement-breakpoint
ALTER TABLE "decks" ADD CONSTRAINT "decks_name_check" CHECK (name ~ '[^\t-\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]' and length(name) <= 60);