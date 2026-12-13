# History of Informatics TCG

Interactive, web-based **Trading Card Game** for university teaching (TU Wien). Students compete in teams (max. 5 people), combine computer science pioneers from their decks, and aim to match the required attribute scores (*Theorie, Software, Hardware, Design, Vision*) of historical milestone challenges as closely as possible.

* **Student Client:** `https://floxe.github.io/Informatik-TCG/student.html`
* **Beamer / Lecturer View:** `https://floxe.github.io/Informatik-TCG/beamer.html`

---

## Project Structure

The project is built with pure HTML, CSS, and Vanilla JavaScript without a build step (external libraries such as Firebase v8 and QRCode.js are loaded via CDN):

| File | Description |
| :--- | :--- |
| `student.html` | Mobile-first web app for students: 3D card carousel, private attribute guesses/notes on the card back, shared team pool (PIN/QR), 1-on-1 card trading, QR device transfer, and interactive booster packs (including a Top-3 Premium Edition). |
| `beamer.html` | Lecture hall display for instructors: password unlock, challenge selector & editor, countdown timer, live leaderboard (*Heute* / *Global*), animated award ceremony, and empirical time-to-submit analytics (CSV/JSON export). |
| `cards.js` | Public card metadata (`TCG_CARDS` & `TCG_ATTRIBUTES`) containing names, portraits, short biographies, and Wikipedia links — intentionally **excluding** secret attribute scores. |
| `backend.js` | Encapsulates all read, write, and real-time listener operations for the Firebase Realtime Database via the global `TCGBackend` object. |

---

## Firebase Data Model

The backend runs on **Firebase Realtime Database** (`informatik-tcg-default-rtdb.europe-west1.firebasedatabase.app`, Project ID: `informatik-tcg`).

```text
informatik-tcg-default-rtdb
├── admin_secrets/
│   └── <password>/                  # Protected admin node (see Security Concept below)
│       ├── cardStats/<cardKey>      # Secret attribute scores (1–5) per category
│       └── rounds/<roundId>         # Challenges (title, desc, targetStats)
│
├── gameState/                       # Global round state (synchronizes all clients live)
│   ├── roundId, sessionId, roundTitle
│   ├── status                       # "waiting" | "active" | "ended"
│   └── startedAt, durationSeconds, endedAt, ceremonyFinishedAt
│
├── users/<uid>/                     # Persistent player profiles (UID stored in localStorage)
│   ├── name                         # Nickname (max. 20 characters)
│   ├── deck/                        # Array of unlocked cardKeys
│   ├── notes/<cardKey>              # Private score guesses (1–5) & personal notes
│   └── claimedBoosters/<sessionId>  # Prevents claiming the same booster pack twice
│
├── rooms/<4-digit-PIN>/             # Temporary team rooms per session
│   ├── info                         # name, leaderId, roundId, sessionId
│   ├── members/<uid>                # name, cards, isLeader, sessionId
│   └── submittedRounds/<roundId>    # Stores sessionId once a solution is submitted
│
├── leaderboard/<roundId>/<teamPin>  # Team submissions for the active round
├── roundResults/<roundId>/<teamPin> # Calculated ranks & error scores (for Top-3 boosters)
├── semesterScores/<teamPin>         # Cumulative cross-session team scores
├── roundAnalytics/<sessionId>       # Submission timing statistics for teaching evaluation
│
├── trades/<4-digit-PIN>             # Temporary 1-on-1 trade offers (with optional notes)
└── deviceTransfers/<4-digit-PIN>    # Temporary tokens for QR-code device migration
