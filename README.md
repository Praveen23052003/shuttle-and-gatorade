# 🏸 Shuttle & Gatorade

> **A Mobile-First Badminton Match & Gatorade Bet Tracker**  
> Built with Vite, React 19, TypeScript, and Tailwind CSS. Designed for **zero-config static deployment on Vercel** with **zero external databases**.

---

## ⚡ Key Features

1. **Vibrant Badminton Court & Gatorade Dark Theme**:
   - Deep court slate background (`#0b1410` / `#111f1a`) with electric Gatorade lime (`#a3e635`) and neon orange (`#fb923c`) accents.
   - Court boundary markings and high-contrast typography.
   - Mobile-first touch targets (`min-h-[44px]`) and responsive bottom navigation.

2. **Smart 1-to-1 Betting Logic**:
   - **Default — Strict Slot-to-Slot Mode**: Team A Slot 1 bets against Team B Slot 1; Team A Slot 2 bets against Team B Slot 2.
   - **Optional Toggle — Pool Mode**: Losers owe stake each to winning team collectively.
   - **Shuffle Teams**: One-click random team generator across active players.
   - **Interactive Stepper**: Adjustable stake per player (default `1` Gatorade).
   - Optional score inputs and match notes.

3. **Smart Ledger & Reciprocal Net Debt Simplification**:
   - Reciprocal debts between players automatically net to zero or minimum positive balance.
   - **Pairwise Ledger**: `"Player X owes Player Y: N Gatorade(s)"` with quick `-1` or full settlement.
   - **Player Standings**: Leaderboard tracking To Give, To Receive, Net Balance (`+` / `-`), Matches, Wins, and Win %.

4. **Match History & Undo**:
   - Chronological match feed with badges, scores, and generated debts.
   - **"Undo Last Match"** cleanly reverses the most recent game and recalculates balances.

5. **Zero-DB Notepad Backup & Storage Management**:
   - **Storage Meter**: Live `localStorage` (`shuttle_gatorade_v1`) usage indicator in KB and item counts.
   - **Download Notepad Backup (`.txt`)**: Human-readable plain text export + embedded JSON restore payload.
   - **Download Raw JSON (`.json`)**: Full state export.
   - **Copy for WhatsApp**: Formatted, emoji-clean ledger message ready to paste into group chats.
   - **Restore from File**: Schema-validated restore from `.txt` or `.json` backups.
   - **Clear Settled History Only**: Frees space while preserving active players and unpaid debts.
   - **Clear All Data & Fresh Season**: Safe full reset with confirmation.

---

## 🚀 Running Locally

```bash
# Install dependencies
npm install

# Start Vite development server
npm run dev

# Build for production
npm run build
```

---

## ☁️ Deploying to Vercel

This app is 100% static with no server or API keys required:

```bash
# Using Vercel CLI
npx vercel
```
Or link the repository to [Vercel](https://vercel.com) — zero configuration needed (`vercel.json` already included).
