# Lilac database

The tables and how they connect. The source is [schema.ts](../../apps/web/src/db/schema.ts): update this diagram when it changes.

```mermaid
erDiagram
    user ||--o{ decks : owns
    decks ||--o{ cards : contains
    user ||--o{ study_days : "studies on"
    user ||--o{ session : "is logged in with"
    user ||--o{ account : "signs in with"

    user {
        text id PK
        text name
        text email UK
        boolean email_verified
        text image "optional"
        smallint daily_goal "10, 20 or 40"
        text time_zone "decides when a new day starts"
        text language "optional, en, de, pt-BR or fa"
        timestamp created_at
        timestamp updated_at
    }

    decks {
        uuid id PK
        text user_id FK
        text name "up to 60 characters"
        text color "one of six"
        smallint words_a_day "1 to 200, starts at 25"
        timestamptz created_at
    }

    cards {
        uuid id PK
        uuid deck_id FK
        text front "unique in its deck, Arabic ي and ك count as ی and ک"
        text back
        text example "optional"
        stage stage "hard, tricky, good or easy"
        smallint interval_days "last interval, 0 for a new card"
        date last_reviewed_on "empty for a new card"
        date due_on "worked out by the database"
        bigint added_order "order of new cards"
        timestamptz created_at
    }

    study_days {
        text user_id PK, FK
        date day PK
        integer cards_rated "5 XP each"
        smallint goal "that day's goal"
        smallint lucky_flowers
        integer streak
    }

    session {
        text id PK
        text user_id FK
        text token UK
        timestamp expires_at
        text ip_address "optional"
        text user_agent "optional"
        timestamp created_at
        timestamp updated_at
    }

    account {
        text id PK
        text user_id FK
        text provider_id "email or Google"
        text account_id
        text password "hashed, email login only"
        text access_token "optional"
        text refresh_token "optional"
        text id_token "optional"
        timestamp access_token_expires_at "optional"
        timestamp refresh_token_expires_at "optional"
        text scope "optional"
        timestamp created_at
        timestamp updated_at
    }

    %% Links to set a new password or delete the account, and logins with Google that are under way. It has no foreign key to user.
    verification {
        text id PK
        text identifier
        text value
        timestamp expires_at
        timestamp created_at
        timestamp updated_at
    }
```
