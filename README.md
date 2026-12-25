<p align="center">
  <img src="docs/images/banner.png" alt="Lilac. Every card opens one petal at a time." width="100%">
</p>

Lilac is a flashcard app for learning a language, a few words a day. You say how well you remembered a word, and Lilac picks the day you see it next. Words you find hard come back soon, and words you know well leave you alone for longer.

It's named after the flower. A lilac floret has four petals, and each card in Lilac has four stages. As you learn a word, its petals open.

![The home page: 42 cards are ready, today's flower has one petal open, and four decks are shown as lilac blossoms.](docs/images/home.png)

## How it works

1. **Look at the word** and try to remember what it means.
2. **Show the answer.** If the card has an example sentence, it appears too.
3. **Say how it went.** Pick one of four buttons. Each one tells you when the card would come back.

![A study session: the card shows die Entscheidung, the decision, with an example sentence and the buttons Hard, Tricky, Good and Easy.](docs/images/study.png)

| Stage | Pick it when | A new word comes back in | Later on, it comes back |
|:--|:--|:--|:--|
| <img src="docs/images/stage-hard.png" alt="Hard" height="28"> | You didn't remember it | 1 day | the next day, and its wait is cut to a fifth |
| <img src="docs/images/stage-tricky.png" alt="Tricky" height="28"> | You only just remembered it | 1 day | after half the last wait |
| <img src="docs/images/stage-good.png" alt="Good" height="28"> | You remembered it after a moment | 2 days | after twice the last wait |
| <img src="docs/images/stage-easy.png" alt="Easy" height="28"> | You knew it straight away | 5 days | after three times the last wait |

The hard ones come first in every session, while you're fresh. Each card comes up once, and no word ever waits longer than 180 days.

The table is the short version. The review right after a Hard has its own, gentler numbers: a Good then keeps the shortened wait instead of doubling it. The [full rules](docs/rules/lilac-rules.md) cover that, along with rounding, shortest waits and late reviews.

## Your decks

Keep a deck for each thing you're learning. Its blossom shows how far you are: the more petals are open, the more words you know. You choose how many words a day each deck gives you, and you can see how many reviews are coming up this week.

![A deck page: 105 of 148 words are Good or Easy, 7 of 25 words are practiced today, and a chart shows the reviews for the next seven days.](docs/images/deck.png)

Add cards one by one, or bring a whole word list from a CSV file. Lilac shows you every line before it imports anything, and skips words you already have.

![Importing a word list: six cards are ready, one is already in the deck and one has an empty back.](docs/images/import.png)

## Small rewards

- **A flower a day.** Each quarter of your daily goal opens a petal. Four petals, and you're done for today.
- **A streak.** One card is enough to keep it going. Days without any cards don't break it.
- **Levels.** Every card you rate earns the same XP, whichever button you press, so there's no reason to pretend a word was easy.
- **A lucky flower.** Lilacs have four petals, but a rare one grows five. It turns up when you go 8 cards in a row without a Hard in one session.

![The results page after a session with a five-petal lucky flower.](docs/images/lucky-flower.png)

## On your phone too

Every page has a layout for the phone and one for the desktop.

<p align="center">
  <img src="docs/images/phone-home.png" alt="Home on a phone" width="24%">
  <img src="docs/images/phone-question.png" alt="A question on a phone" width="24%">
  <img src="docs/images/phone-answer.png" alt="An answer on a phone" width="24%">
  <img src="docs/images/phone-finished.png" alt="A deck finished for today on a phone" width="24%">
</p>

## Where it stands

Lilac is still being built. The pictures on this page come from its design, and the names and numbers in them are examples.
