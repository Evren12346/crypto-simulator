# Crypto Simulator

Crypto Simulator is a hacker-themed crash trading game inspired by roulette_game.

## Standard Run (Local Workspace)

From this folder:

```bash
npm install
./launch.sh
```

Manual desktop launch equivalent:

```bash
npm run desktop
```

## Quick Start

### macOS

```bash
brew install node
git clone https://github.com/Evren12346/crypto-simulator.git
cd crypto-simulator && npm install && npm start
```

### Linux

```bash
sudo apt update && sudo apt install -y nodejs npm
git clone https://github.com/Evren12346/crypto-simulator.git
cd crypto-simulator && npm install && npm start
```

### Windows (PowerShell)

```powershell
winget install OpenJS.NodeJS.LTS
git clone https://github.com/Evren12346/crypto-simulator.git
cd crypto-simulator; npm install; npm start
```

## How it works

1. Enter your position size.
2. Inject capital to open the trade.
3. Multiplier pumps in real time.
4. Extract position before the rug pull.
5. If the rug pull hits first, the position is liquidated.

## Features

- Desktop app via Electron
- Real-time multiplier loop
- Extraction timing gameplay
- Quick-bet controls
- Persistent balance and session stats
- Round history panel
- Hacker-style synth sound effects (toggleable)
- Live market-news events that temporarily shift crash odds
- Market intensity presets (Safe, Normal, Chaos)
- Auto-unlock wallet checkpoints with restart-to-checkpoint runs
- Checkpoint tier presets (Conservative, Standard, Aggressive)

## Install

### 1) Clone the repository

```bash
git clone https://github.com/Evren12346/crypto-simulator.git
cd crypto-simulator
```

### 2) Install Node.js and npm

#### macOS

Install Homebrew if needed, then:

```bash
brew install node
```

Verify:

```bash
node -v
npm -v
```

#### Linux (generic)

Install Node.js and npm using your distro package manager.

Debian/Ubuntu example:

```bash
sudo apt update
sudo apt install -y nodejs npm
```

Fedora example:

```bash
sudo dnf install -y nodejs npm
```

Arch example:

```bash
sudo pacman -S --noconfirm nodejs npm
```

Verify:

```bash
node -v
npm -v
```

#### Windows

PowerShell (winget):

```powershell
winget install OpenJS.NodeJS.LTS
```

Then open a new terminal and verify:

```powershell
node -v
npm -v
```

### 3) Install dependencies

```bash
npm install
```

### 4) Start the app

```bash
npm start
```

## Balancing notes

Rug-pull points are sampled from weighted ranges in game.js:

- 45%: 1.05x to 1.9x
- 33%: 1.9x to 3.0x
- 16%: 3.0x to 5.0x
- 6%: 5.0x to 9.0x

Market-news events can temporarily move these weights up/down for 2-4 trades.

Use the Market selector in the header:

- Safe: fewer events and softer odds shifts
- Normal: baseline behavior
- Chaos: more events and stronger odds shifts

Tune ranges and event shifts to make the market easier or harsher.
