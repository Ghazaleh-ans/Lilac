# Lilac rules

How Lilac decides when a word comes back, what you earn, and how decks and cards behave.

## The four ratings

After seeing the answer, you rate the card. The rating becomes the card's stage and sets its next review.

| Rating | Press it when | Next review |
|---|---|---|
| Easy | You knew it straight away. | Last interval × 3, at least 5 days |
| Good | You remembered it after a moment. | Last interval × 2, at least 2 days |
| Tricky | You only just remembered it. | Last interval × 0.5, at least 1 day |
| Hard | You didn't remember it. | The next day, and the interval is cut to 20% |

This table is a summary of [normal reviews](#normal-reviews). Intervals are rounded to whole days and never go above 180 days. The review right after a Hard uses different numbers: see [The day after a Hard](#the-day-after-a-hard).

## When a new day starts

A new day starts at midnight (00:00) in the user's own time zone.

- **What resets:** each deck's cards for the day, the daily goal and the daily flower start again.
- **Reviews:** intervals count calendar days, so a card that is due comes from 00:00 on that day.
- **Time zone:** it follows the device. When you open the app on a device with another time zone, Lilac saves the new one.
- **Studying past midnight:** each rating counts for the day it's given on, for the goal and for the streak.

## A study session

- **One deck:** a session is for one deck and has its cards that are ready when it starts. Leaving it ends the session. Rated cards stay rated, and coming back starts a new session with the rest.
- **Order:** Hard cards come first, then Tricky, Good and Easy. Cards of the same stage come in the order they were added.
- **Once per session:** each card appears once. Nothing repeats in the same session, not even a Hard card.
- **Words a day:** each deck has its own number, from 1 to 200, set in Edit deck. A deck you create starts at 25.
- **Reviews never wait:** every card that is due comes that day. If more are due than the deck's words a day, the number goes up for that day only.
- **New cards fill the free places:** if fewer reviews are due than the deck's words a day, new cards make up the difference, in the order they were added. The other new cards wait until the next day.
- **During the day:** cards you already practiced today keep their places, so new cards don't fill them again. Changing the words a day changes today's number at once, but every due card stays.
- **How new cards start:** a new card starts as Hard, so you see it early in the session. Its last interval counts as 0.

### Cards for the day

For a deck set to 25 words a day, with plenty of new cards waiting.

| Reviews due | New cards | Cards for the day |
|---:|---:|---:|
| 0 | 25 | 25 |
| 18 | 7 | 25 |
| 25 | 0 | 25 |
| 40 | 0 | 40 |

## Normal reviews

### Settings

| Setting | Easy | Good | Tricky | Hard |
|---|---:|---:|---:|---:|
| Multiply last interval by | 3 | 2 | 0.5 | 0.2 |
| Shortest interval (days) | 5 | 2 | 1 | 1 |
| Longest interval (days) | 180 | 180 | 180 | 180 |

To get the new interval:

1. Multiply the last interval by the number for the rating.
2. Round to whole days. A half day rounds up.
3. If the result is below the shortest interval, use the shortest. If it's above the longest, use the longest.

For Hard, this result is the card's shorter interval. The card itself always comes back the next day.

### Days until the next review

When the card is reviewed on time.

| Last interval (days) | Easy | Good | Tricky | Hard | Shorter interval after Hard |
|---:|---:|---:|---:|---:|---:|
| 0 (new word) | 5 | 2 | 1 | 1 | 1 |
| 5 | 15 | 10 | 3 | 1 | 1 |
| 15 | 45 | 30 | 8 | 1 | 3 |
| 30 | 90 | 60 | 15 | 1 | 6 |
| 45 | 135 | 90 | 23 | 1 | 9 |
| 90 | 180 | 180 | 45 | 1 | 18 |

### Same rating every time

Days until the next review, starting from a new word.

| Times in a row | Easy | Good |
|---:|---:|---:|
| 1 | 5 | 2 |
| 2 | 15 | 4 |
| 3 | 45 | 8 |
| 4 | 135 | 16 |
| 5 | 180 | 32 |

### Late reviews

- **Easy or Good:** the extra days count. The last interval is the number of days since the card was last reviewed.
- **Tricky or Hard:** the extra days don't count. The last interval stays as it was planned.
- **The day after a Hard:** the extra days never count, whichever button you press. The shorter interval is used.

Example: a card with a 10-day interval is reviewed 5 days late.

| Rating | Last interval used (days) | Next review (days) |
|---|---:|---:|
| Easy | 15 | 45 |
| Good | 15 | 30 |
| Tricky | 10 | 5 |
| Hard | 10 | 1 (shorter interval 2) |

## The day after a Hard

A card rated Hard comes back the next day. That one review uses its own numbers, and they apply to the shorter interval.

### Settings

| Setting | Easy | Good | Tricky | Hard again |
|---|---:|---:|---:|---:|
| Multiply shorter interval by | 1.5 | 1 | 0.5 | 0.2 |
| Shortest interval (days) | 5 | 2 | 1 | 1 |
| Longest interval (days) | 180 | 180 | 180 | 180 |

- **Easy, Good or Tricky:** the card goes back to the normal schedule, starting from its new interval.
- **Hard again:** the card comes back the next day again, and the shorter interval is cut to 20%. The numbers above then apply again.

### Days until the next review

| Interval before the Hard (days) | Shorter interval | Easy | Good | Tricky | Hard again | New shorter interval after Hard again |
|---:|---:|---:|---:|---:|---:|---:|
| 0 (new word) | 1 | 5 | 2 | 1 | 1 | 1 |
| 5 | 1 | 5 | 2 | 1 | 1 | 1 |
| 15 | 3 | 5 | 3 | 2 | 1 | 1 |
| 30 | 6 | 9 | 6 | 3 | 1 | 1 |
| 45 | 9 | 14 | 9 | 5 | 1 | 2 |
| 90 | 18 | 27 | 18 | 9 | 1 | 4 |

### Example

1. A word with a 30-day interval is rated Hard. It comes back tomorrow, and its interval is cut to 6 days.
2. Tomorrow it's rated Good. It comes back in 6 days.
3. Six days later it's rated Good again. It's on the normal schedule now, so it comes back in 12 days.

## Rewards

- **XP:** every rating earns 5 XP, whichever button you press.
- **Daily goal:** 10, 20 or 40 cards a day. A new account starts with 20. You can change it on Profile, and the new goal counts from today. The goal is separate from the decks' words a day and counts cards from all decks.
- **Fewer cards than the goal:** if all your decks together have fewer cards for the day than your goal, the goal is lowered to that number for the day. With a goal of 20 and 12 cards, it's 12. It follows your cards during the day, and cards you already rated today still count after you delete them. Past days keep the goal they had.
- **Daily flower:** each quarter of the daily goal opens one petal, and all four mean the goal is met. On a deck's page, the flower counts that deck's cards for the day instead.
- **Streak:** rating at least one card adds the day to your streak. A day with cards where you rate none ends it. A day with no cards leaves it as it is. Home shows 0 days as soon as a day with cards was missed. If you delete the cards after a missed day, Lilac can't see that the day had cards, so the streak goes on.
- **This week:** Home shows a flower for each day from Monday to Sunday, with the petals that the day opened. A day with a lucky flower shows five petals.
- **Lucky flower:** 8 cards in a row without a Hard, in one session, earns a five-petal flower. A session earns one lucky flower at most, and you keep it if you leave after the 8th card. A day needs 8 rated cards for each lucky flower, so if midnight comes during the run, you get the flower only after 8 rated cards on the new day, in the same session.
- **Finishing a deck for the day:** when you rate the last card and the deck has none left for today, you see one of five messages. It's the same for all decks, and the next day has another one.
- **Results:** a session that reaches its last card ends with your results: the lucky flower if you found one, how its cards ended up, the XP you earned, the XP left until the next level, today's goal and your days in a row. If the session reached a new level, [its page](#levels) follows. Leaving earlier shows none of these.

### Levels

Everyone starts at level 1. Going from level 1 to 2 takes 125 XP, and each level after that takes 75 XP more than the one before.

XP needed to leave a level = 125 + 75 × (level − 1)

- **A new level:** a session that reaches its last card and reached a new level ends with a page for it, after the results. If it reached two levels, the page shows the higher one. A level you reach in a session that you leave early isn't celebrated later.
- **The card on it:** your name, the level, your days in a row, the lucky flowers you found and how many words in all your decks are Good or Easy. The numbers are the same as on Profile.
- **Sharing it:** the page has buttons for LinkedIn, Instagram, Facebook and X, and one that copies a link. The link is always Lilac's own address, with nothing about you in it. LinkedIn and Facebook get only the link. X and the share menu of your device, which the Instagram button opens, also get a sentence in your language with your level and, from the second day, your days in a row. Without a share menu, Lilac tells you to take a screenshot of the card. Nothing goes to any of them before you press a button.
- **"Keep studying":** it works like "Start studying" on Home. When no cards are ready, it isn't there.

| Level | XP needed | Cards | Total XP since the start |
|---|---:|---:|---:|
| 1 to 2 | 125 | 25 | 125 |
| 2 to 3 | 200 | 40 | 325 |
| 3 to 4 | 275 | 55 | 600 |
| 4 to 5 | 350 | 70 | 950 |
| 5 to 6 | 425 | 85 | 1,375 |
| 6 to 7 | 500 | 100 | 1,875 |
| 10 to 11 | 800 | 160 | 4,625 |
| 20 to 21 | 1,550 | 310 | 16,750 |

## Decks and cards

### Decks

- A new deck needs only a name and one of six colors: Purple, Berry, Plum, Indigo, Cherry or Violet. The name can have up to 60 characters. The deck starts empty.
- Only you can open your decks. For anyone else, the page says that the deck isn't found.
- Home shows your newest deck first.
- A deck's page never shows what's on its cards. You see them only while studying and in Edit deck.
- Home shows how many cards are ready in each deck: the cards for the day that you haven't practiced yet. A deck without cards says "add some" instead.
- When cards are ready, Home says above the decks how many there are in all of them together, and how many of those are Hard, Tricky, Good and Easy. New cards count as Hard.
- "Start studying" on Home asks which deck to study and lists only the decks with ready cards. If only one deck has any, its session starts straight away.
- When no cards are ready, there is no "Start studying". Home then says "Finished for today", or helps you make your first deck or add your first cards.
- The page of a deck with cards shows how many of today's cards you practiced, as in "7 of 25 words practiced today". When none are left, it says "Finished for today".
- "Reviews coming up" shows seven days. Today's bar has all cards that are left today, new ones included. The other days have only reviews.
- "Good or Easy" is how known words are counted, as in "105 of 148 words are Good or Easy".
- In Edit deck you can change the name and the words a day. Done saves them. If you leave the page another way, nothing changes.
- Deleting a deck deletes its cards and progress. Your XP, streak and lucky flowers stay. The app asks first, and it can't be undone.

### Cards

- A card needs a front and a back. The example is optional. The front can have up to 500 characters.
- Each front is in a deck only once. Spaces around it don't count, and it doesn't matter in which of its two letter forms an "ü" is typed. The Arabic "ي" and "ك" count as the Persian "ی" and "ک", because they look almost the same. A card keeps the ones you typed.
- Add cards lists the cards you just added, and "Undo" removes one. "New deck" in its deck list makes a deck with your first card in it. That deck is Purple.
- While studying, the front shows only the word. The example appears with the answer.
- You can edit and delete cards in Edit deck. An edited card follows the same rules as a new one, and keeps its stage and its next review.
- Deleting a card happens at once. "Undo" brings back the last card you deleted, as it was, until you leave or reload the page. It's refused while another card in the deck has the same front.

### Importing a CSV

- One card per line: front, back, example. You can match the columns yourself.
- Commas, semicolons and tabs all work as separators. Accepted files are .csv, .tsv and .txt, with up to 5,000 lines and 2 MB. Older Excel files keep their ä, ö and ü.
- A first line with column names, such as "front, back, example", "Wort, Übersetzung", "frente, verso" or "رو, پشت", isn't a card. Lilac uses it to match the columns.
- You see every line and its result before anything is saved. A line is skipped if its front or back is empty, if its front has more than 500 characters, or if the front is already in the deck or earlier in the file. The other lines are still imported, in the order of the file.
- Importing the same file twice doesn't add its cards twice. With "New deck" in the deck list, the cards go into a new Purple deck.
- Imported cards start as Hard, like any new card.

## Your account

- **The account menu:** the round button with the first letter of your name on Home opens it. It has Profile and Log out. If logging out fails, Lilac says that you're still logged in.
- **Profile:** the account menu opens it. It shows your name and email, your level, your days in a row, the lucky flowers you found, and how many words in all your decks are Good or Easy. You can change your name, with up to 40 characters, your daily goal and the language there.
- **Confirming your email:** after you sign up, Lilac emails you a link. You can study straight away. A reminder stays at the top of the pages until you confirm, and it can send the link again.
- **Google:** you can sign up and log in with Google instead of a password. If your email already has an account, Google is added to it, but only after that email is confirmed. Until then, Lilac asks you to log in or reset your password first. Lilac keeps you logged in, as with "Keep me logged in".
- **A forgotten password:** Log in can email you a link to set a new one. The message is the same whether or not the email has an account.
- **After a new password:** the old one stops working, and you're logged out on all your devices. Your email also counts as confirmed, because the link came to your mailbox.
- **If someone else signed up with your email:** choose "Forgot your password?" on Log in and set a new password. The account is then yours, and the other person can't get in anymore. Decks they made stay in it.
- **Deleting your account:** "Delete account" on Profile deletes your name and email, your logins, decks, cards, XP, streak and lucky flowers, and logs you out on all your devices. The app asks first, and it can't be undone. You can sign up with the same email again, and you start empty.
- **Checking that it's you:** Lilac asks for your password before it deletes the account. If you only use Google and have no password, it emails you a link instead. Open it where you're logged in, and Lilac asks once more.
- **How long links work:** all links work for one hour. The links for a new password and for deleting your account also work only once.

## Languages

Lilac speaks English, German, Brazilian Portuguese and Persian.

- **Choosing one:** Profile, Log in and Sign up have a list of languages. Lilac saves the choice in your account and on the device, so it stays after you log out.
- **Choosing on Log in or Sign up:** Lilac opens in that language after you log in, and it replaces the one in your account.
- **Which one you see:** otherwise, the one in your account comes first, on every device. Without a login, it's the last one used on this device. If nobody chose one yet, Lilac follows the browser's list of languages, or takes English if it has none of them.
- **An account without a language** gets the one chosen on the device where you log in.
- **Regions don't count:** a browser in Portuguese from Portugal gets Brazilian Portuguese.
- **Emails** are in the language of your account. If it has none, they follow the device that asked for the email.
- **Numbers and the names of days** follow the language, as in "5,000", "5.000" and "۵٬۰۰۰". In Persian, the words a day can be typed in Persian or Latin digits.
- **Calendar:** Lilac shows no dates, only the names of days, so Persian needs no calendar of its own yet. "This week" goes from Monday to Sunday in every language. Persian shows the first letter of each day there and in "Reviews coming up", because its short names are too long for a phone.
- **From right to left:** in Persian, every page and email is laid out from right to left. Arrows that point back turn around. The flowers and the logo don't.
- **Your own text keeps its direction:** each front, back, example and deck name follows its own letters, in every language of Lilac. A card can have German on the front and Persian on the back.
- **Your words stay yours:** Lilac never translates or changes decks and cards. Only its own examples, such as the example CSV file, are different in each language.
