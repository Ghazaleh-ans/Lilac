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

## A study session

- **Order:** Hard cards come first, then Tricky, Good and Easy.
- **Once per session:** each card appears once. Nothing repeats in the same session, not even a Hard card.
- **Words a day:** each deck has its own number, from 1 to 200, set in Edit deck. Once you reach it, the other words that are ready wait until the next day. A deck you create starts at 25.
- **New cards:** a new card starts as Hard, so you see it first. Its last interval counts as 0.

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
- **Daily flower:** your goal is 10, 20 or 40 cards a day, chosen at sign-up. Each quarter of it opens one petal, and all four mean the goal is met. On a deck's page, the flower counts that deck's words a day instead.
- **Lucky flower:** 8 cards in a row without a Hard, in one session, earns a five-petal flower.
- **Finishing a deck for the day:** you see one of five messages, a different one each day, and then your results.

## Decks and cards

### Decks

- A new deck needs only a name and one of six colors: Purple, Berry, Plum, Indigo, Cherry or Violet. It starts empty.
- A deck's page never shows what's on its cards. You see them only while studying and in Edit deck.
- "Good or Easy" is how known words are counted, as in "105 of 148 words are Good or Easy".
- Deleting a deck deletes its cards and progress. The app asks first, and it can't be undone.

### Cards

- A card needs a front and a back. The example is optional.
- While studying, the front shows only the word. The example appears with the answer.
- Editing a card keeps its stage.
- Deleting a card happens at once and can be undone.

### Importing a CSV

- One card per line: front, back, example. You can match the columns yourself.
- Commas, semicolons and tabs all work as separators. Accepted files are .csv, .tsv and .txt.
- A line is skipped if its front or back is empty, or if the front is already in the deck or earlier in the file. The other lines are still imported.
- Imported cards start as Hard, like any new card.

## Not decided yet

- Does the daily goal stay separate from the decks' words a day, or is it their sum?
- What daily goal does someone get who signs up with Google?
- How much XP does each level need? The design only shows 500 XP from level 6 to 7.
- What keeps a streak going: meeting the daily goal, or studying at least one card?
- If a card is reviewed late, do the extra days count towards its last interval?
- When more cards are ready than the deck's words a day, which ones wait?
