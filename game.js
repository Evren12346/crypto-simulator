class CryptoSimulatorGame {
  constructor() {
    this.balance = 100;
    this.topBalance = 100;
    this.rounds = 0;
    this.wins = 0;
    this.losses = 0;
    this.streak = 0;
    this.checkpointProfiles = {
      conservative: [200, 350, 550, 850, 1300, 2000, 3200],
      standard: [150, 250, 400, 650, 1000, 1500, 2500],
      aggressive: [130, 200, 300, 450, 700, 1100, 1800]
    };
    this.checkpointProfile = 'standard';
    this.checkpointMilestones = this.checkpointProfiles[this.checkpointProfile];
    this.checkpointIndex = 0;
    this.lastCheckpoint = 100;

    this.currentBet = 0;
    this.currentMultiplier = 1.0;
    this.crashPoint = 0;
    this.roundActive = false;
    this.roundTimer = null;
    this.lastCrash = '-';

    this.history = [];
    this.newsFeed = [];

    this.soundEnabled = true;
    this.audioContext = null;
    this.marketIntensity = 'normal';

    this.activeEvent = null;
    this.marketEvents = [
      {
        id: 'whale-accumulation',
        name: 'Whale Accumulation',
        detail: 'On-chain data shows major wallets buying dips. Pump odds increased.',
        shift: [-0.08, -0.05, 0.08, 0.05]
      },
      {
        id: 'exploit-rumor',
        name: 'Exchange Exploit Rumor',
        detail: 'Security chatter is spiking. Early rug-pull odds are elevated.',
        shift: [0.12, 0.05, -0.1, -0.07]
      },
      {
        id: 'influencer-pump',
        name: 'Influencer Pump',
        detail: 'Social volume exploding. Mid/high multiplier windows are hotter.',
        shift: [-0.05, -0.03, 0.05, 0.03]
      },
      {
        id: 'unlock-fear',
        name: 'Token Unlock Fear',
        detail: 'Token unlock headline triggers sell pressure. Low multipliers favored.',
        shift: [0.08, 0.04, -0.07, -0.05]
      }
    ];

    this.cacheDom();
    this.bindEvents();
    this.restoreState();
    this.updateUI();
  }

  cacheDom() {
    this.betInput = document.getElementById('bet-input');
    this.startBtn = document.getElementById('start-btn');
    this.cashoutBtn = document.getElementById('cashout-btn');
    this.resultBox = document.getElementById('result');
    this.restartRunBtn = document.getElementById('restart-run-btn');
    this.checkpointStatusEl = document.getElementById('checkpoint-status');
    this.checkpointProfileSelect = document.getElementById('checkpoint-profile-select');

    this.balanceEl = document.getElementById('balance');
    this.currentBetEl = document.getElementById('current-bet');
    this.multiplierEl = document.getElementById('multiplier');
    this.lastCrashEl = document.getElementById('last-crash');

    this.roundsEl = document.getElementById('rounds');
    this.winsEl = document.getElementById('wins');
    this.lossesEl = document.getElementById('losses');
    this.streakEl = document.getElementById('streak');
    this.topBalanceEl = document.getElementById('top-balance');

    this.historyEl = document.getElementById('history');
    this.newsFeedEl = document.getElementById('news-feed');
    this.activeEventEl = document.getElementById('active-event');
    this.chaosBadgeEl = document.getElementById('chaos-badge');
    this.soundToggleBtn = document.getElementById('sound-toggle');
    this.intensitySelect = document.getElementById('intensity-select');
    this.progressBar = document.getElementById('progress-bar');
    this.quickBetButtons = Array.from(document.querySelectorAll('.quick-bet'));
  }

  bindEvents() {
    this.startBtn.addEventListener('click', () => {
      this.ensureAudioContext();
      this.startRound();
    });
    this.cashoutBtn.addEventListener('click', () => {
      this.ensureAudioContext();
      this.cashOut();
    });

    this.soundToggleBtn.addEventListener('click', () => {
      this.ensureAudioContext();
      this.soundEnabled = !this.soundEnabled;
      this.updateSoundToggle();
      this.saveState();
      if (this.soundEnabled) {
        this.playTone(720, 0.06, 'square', 0.04);
      }
    });

    this.quickBetButtons.forEach((btn) => {
      btn.addEventListener('click', () => this.applyQuickBet(btn.dataset.action));
    });

    this.intensitySelect.addEventListener('change', () => {
      this.marketIntensity = this.intensitySelect.value;
      this.pushNews(`[MODE] Market intensity set to ${this.marketIntensity.toUpperCase()}.`);
      this.saveState();
      this.updateUI();
      this.playTone(680, 0.05, 'square', 0.03);
    });

    this.restartRunBtn.addEventListener('click', () => {
      this.ensureAudioContext();
      this.restartRun();
    });

    this.checkpointProfileSelect.addEventListener('change', () => {
      this.checkpointProfile = this.checkpointProfileSelect.value;
      this.checkpointMilestones = this.checkpointProfiles[this.checkpointProfile] || this.checkpointProfiles.standard;
      this.syncCheckpointFromTopBalance();
      this.pushNews(`[CHECKPOINT MODE] ${this.checkpointProfile.toUpperCase()} milestones loaded.`);
      this.saveState();
      this.updateUI();
      this.playTone(620, 0.05, 'square', 0.035);
    });

    this.updateSoundToggle();
  }

  getIntensityConfig() {
    if (this.marketIntensity === 'safe') {
      return {
        eventChance: 0.18,
        shiftScale: 0.7,
        minRounds: 2,
        maxRounds: 3
      };
    }

    if (this.marketIntensity === 'chaos') {
      return {
        eventChance: 0.48,
        shiftScale: 1.35,
        minRounds: 3,
        maxRounds: 5
      };
    }

    return {
      eventChance: 0.32,
      shiftScale: 1,
      minRounds: 2,
      maxRounds: 4
    };
  }

  updateSoundToggle() {
    if (!this.soundToggleBtn) return;
    this.soundToggleBtn.textContent = this.soundEnabled ? 'SFX: ON' : 'SFX: OFF';
    this.soundToggleBtn.classList.toggle('off', !this.soundEnabled);
  }

  ensureAudioContext() {
    if (this.audioContext) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.audioContext = new AudioCtor();
  }

  playTone(freq, duration = 0.1, type = 'square', volume = 0.05) {
    if (!this.soundEnabled || !this.audioContext) return;

    const ctx = this.audioContext;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStartSound() {
    this.playTone(210, 0.09, 'sawtooth', 0.045);
    setTimeout(() => this.playTone(320, 0.08, 'square', 0.04), 45);
  }

  playWinSound() {
    this.playTone(520, 0.08, 'triangle', 0.05);
    setTimeout(() => this.playTone(700, 0.09, 'triangle', 0.05), 55);
    setTimeout(() => this.playTone(920, 0.11, 'triangle', 0.05), 110);
  }

  playCrashSound() {
    this.playTone(240, 0.11, 'sawtooth', 0.05);
    setTimeout(() => this.playTone(160, 0.16, 'sawtooth', 0.05), 65);
  }

  getNextCheckpoint() {
    if (this.checkpointIndex >= this.checkpointMilestones.length) return null;
    return this.checkpointMilestones[this.checkpointIndex];
  }

  syncCheckpointFromTopBalance() {
    this.checkpointIndex = 0;
    this.lastCheckpoint = 100;

    while (this.checkpointIndex < this.checkpointMilestones.length
      && this.topBalance >= this.checkpointMilestones[this.checkpointIndex]) {
      this.lastCheckpoint = this.checkpointMilestones[this.checkpointIndex];
      this.checkpointIndex += 1;
    }
  }

  updateCheckpointProgress(notify = true) {
    let unlocked = 0;

    while (this.checkpointIndex < this.checkpointMilestones.length
      && this.topBalance >= this.checkpointMilestones[this.checkpointIndex]) {
      this.lastCheckpoint = this.checkpointMilestones[this.checkpointIndex];
      this.checkpointIndex += 1;
      unlocked += 1;

      if (notify) {
        this.pushNews(`[CHECKPOINT] Wallet checkpoint locked at $${this.lastCheckpoint}.`);
      }
    }

    if (notify && unlocked > 0) {
      this.playTone(820, 0.08, 'triangle', 0.05);
      setTimeout(() => this.playTone(1020, 0.1, 'triangle', 0.05), 70);
    }
  }

  restartRun() {
    if (this.roundActive) {
      this.setResult('Cannot restart while a position is live.', 'loss');
      return;
    }

    this.balance = this.lastCheckpoint;
    this.currentBet = 0;
    this.currentMultiplier = 1.0;
    this.rounds = 0;
    this.wins = 0;
    this.losses = 0;
    this.streak = 0;
    this.lastCrash = '-';
    this.history = [];
    this.activeEvent = null;

    this.pushNews(`[RUN] Reset to checkpoint $${this.lastCheckpoint}. New run started.`);
    this.setResult(`Run restarted at checkpoint $${this.lastCheckpoint}.`, '');

    this.playTone(560, 0.08, 'square', 0.04);

    this.saveState();
    this.updateUI();
  }

  applyQuickBet(action) {
    const current = this.getBetInputValue();
    let next = current;

    if (action === 'plus10') next = current + 10;
    if (action === 'double') next = current * 2;
    if (action === 'halfbank') next = Math.max(1, Math.floor(this.balance / 2));
    if (action === 'allin') next = Math.max(1, Math.floor(this.balance));

    this.betInput.value = Math.min(Math.max(1, next), Math.max(1, Math.floor(this.balance)));
  }

  getBetInputValue() {
    return Math.max(1, Math.floor(Number(this.betInput.value || 1)));
  }

  rollMarketEventIfNeeded() {
    if (this.activeEvent) return;
    const intensity = this.getIntensityConfig();
    if (Math.random() >= intensity.eventChance) return;

    const template = this.marketEvents[Math.floor(Math.random() * this.marketEvents.length)];
    const span = intensity.maxRounds - intensity.minRounds + 1;
    this.activeEvent = {
      ...template,
      roundsLeft: intensity.minRounds + Math.floor(Math.random() * span)
    };

    this.pushNews(`[EVENT] ${this.activeEvent.name}: ${this.activeEvent.detail} (${this.activeEvent.roundsLeft} trades)`);
  }

  progressMarketEvent() {
    if (!this.activeEvent) return;
    this.activeEvent.roundsLeft -= 1;

    if (this.activeEvent.roundsLeft > 0) {
      this.pushNews(`[EVENT] ${this.activeEvent.name} remains live (${this.activeEvent.roundsLeft} trades left).`);
      return;
    }

    this.pushNews(`[EVENT END] ${this.activeEvent.name} cooled off. Odds restored.`);
    this.activeEvent = null;
  }

  pushNews(message) {
    this.newsFeed.unshift({ message, ts: Date.now() });
    this.newsFeed = this.newsFeed.slice(0, 20);
  }

  sampleCrashPoint() {
    const baseWeights = [0.45, 0.33, 0.16, 0.06];
    const intensity = this.getIntensityConfig();
    const shift = this.activeEvent
      ? this.activeEvent.shift.map((value) => value * intensity.shiftScale)
      : [0, 0, 0, 0];
    const adjusted = baseWeights.map((weight, idx) => Math.max(0.02, weight + shift[idx]));
    const sum = adjusted.reduce((acc, value) => acc + value, 0);
    const normalized = adjusted.map((weight) => weight / sum);

    const r = Math.random();
    let boundary = 0;

    boundary += normalized[0];
    if (r < boundary) return this.randomBetween(1.05, 1.9);

    boundary += normalized[1];
    if (r < boundary) return this.randomBetween(1.9, 3.0);

    boundary += normalized[2];
    if (r < boundary) return this.randomBetween(3.0, 5.0);

    return this.randomBetween(5.0, 9.0);
  }

  randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  startRound() {
    if (this.roundActive) return;

    const bet = this.getBetInputValue();

    if (bet > this.balance) {
      this.setResult('Wallet balance too low for that position size.', 'loss');
      return;
    }

    this.currentBet = bet;
    this.balance -= bet;
    this.currentMultiplier = 1.0;

    this.rollMarketEventIfNeeded();
    this.crashPoint = this.sampleCrashPoint();
    this.roundActive = true;

    this.startBtn.disabled = true;
    this.cashoutBtn.disabled = false;

    this.setResult('Position live. Extract before rug pull.', '');
    this.playStartSound();
    this.updateUI();

    this.roundTimer = window.setInterval(() => {
      this.tickRound();
    }, 80);
  }

  tickRound() {
    if (!this.roundActive) return;

    this.currentMultiplier *= 1.024;

    if (this.currentMultiplier >= this.crashPoint) {
      this.crashRound();
      return;
    }

    this.updateUI();
  }

  cashOut() {
    if (!this.roundActive) return;

    const payout = Math.floor(this.currentBet * this.currentMultiplier);
    this.balance += payout;
    this.rounds += 1;
    this.wins += 1;
    this.streak += 1;
    this.topBalance = Math.max(this.topBalance, this.balance);
    this.updateCheckpointProgress();

    const multiplierText = `${this.currentMultiplier.toFixed(2)}x`;
    this.pushHistory(`EXIT ${multiplierText}, secured $${payout}`, true);
    this.setResult(`Exit confirmed at ${multiplierText}. Profit secured: $${payout}.`, 'win');
    this.playWinSound();

    this.endRound();
  }

  crashRound() {
    this.rounds += 1;
    this.losses += 1;
    this.streak = 0;
    this.lastCrash = `${this.crashPoint.toFixed(2)}x`;

    this.pushHistory(`RUG PULL ${this.crashPoint.toFixed(2)}x, liquidated $${this.currentBet}`, false);
    this.setResult(`Rug pull at ${this.crashPoint.toFixed(2)}x. Position lost: $${this.currentBet}.`, 'loss');
    this.playCrashSound();

    this.endRound();
  }

  endRound() {
    this.roundActive = false;
    this.currentBet = 0;
    this.currentMultiplier = 1.0;

    this.startBtn.disabled = false;
    this.cashoutBtn.disabled = true;

    if (this.roundTimer) {
      window.clearInterval(this.roundTimer);
      this.roundTimer = null;
    }

    this.progressMarketEvent();

    this.saveState();
    this.updateUI();
  }

  pushHistory(message, won) {
    this.history.unshift({ message, won, ts: Date.now() });
    this.history = this.history.slice(0, 20);
  }

  setResult(message, cls) {
    this.resultBox.textContent = message;
    this.resultBox.classList.remove('win', 'loss');
    if (cls) this.resultBox.classList.add(cls);
  }

  updateUI() {
    this.balanceEl.textContent = this.balance;
    this.currentBetEl.textContent = this.currentBet;
    this.multiplierEl.textContent = this.currentMultiplier.toFixed(2);
    this.lastCrashEl.textContent = this.lastCrash;

    this.roundsEl.textContent = this.rounds;
    this.winsEl.textContent = this.wins;
    this.lossesEl.textContent = this.losses;
    this.streakEl.textContent = this.streak;
    this.topBalanceEl.textContent = this.topBalance;

    const progress = Math.min(100, ((this.currentMultiplier - 1) / 3) * 100);
    this.progressBar.style.width = `${Math.max(0, progress)}%`;

    this.historyEl.innerHTML = '';
    this.history.forEach((item) => {
      const node = document.createElement('div');
      node.className = `history-item ${item.won ? 'win' : 'loss'}`;
      node.textContent = item.message;
      this.historyEl.appendChild(node);
    });

    this.activeEventEl.textContent = this.activeEvent
      ? `${this.activeEvent.name} (${this.activeEvent.roundsLeft} trades left)`
      : 'None';

    this.newsFeedEl.innerHTML = '';
    this.newsFeed.forEach((item) => {
      const node = document.createElement('div');
      node.className = 'news-item';
      node.textContent = item.message;
      this.newsFeedEl.appendChild(node);
    });

    this.intensitySelect.value = this.marketIntensity;
    this.checkpointProfileSelect.value = this.checkpointProfile;
    this.chaosBadgeEl.classList.toggle('active', this.marketIntensity === 'chaos');

    const nextCheckpoint = this.getNextCheckpoint();
    this.checkpointStatusEl.textContent = nextCheckpoint
      ? `Next checkpoint: $${nextCheckpoint} | Locked-in: $${this.lastCheckpoint}`
      : `Max checkpoint reached | Locked-in: $${this.lastCheckpoint}`;
    this.restartRunBtn.disabled = this.roundActive;

    this.betInput.max = Math.max(1, this.balance);
    this.updateSoundToggle();
  }

  saveState() {
    const state = {
      balance: this.balance,
      topBalance: this.topBalance,
      rounds: this.rounds,
      wins: this.wins,
      losses: this.losses,
      streak: this.streak,
      history: this.history,
      lastCrash: this.lastCrash,
      newsFeed: this.newsFeed,
      activeEvent: this.activeEvent,
      soundEnabled: this.soundEnabled,
      marketIntensity: this.marketIntensity,
      checkpointProfile: this.checkpointProfile,
      checkpointIndex: this.checkpointIndex,
      lastCheckpoint: this.lastCheckpoint
    };

    localStorage.setItem('crypto_simulator_state', JSON.stringify(state));
  }

  restoreState() {
    const raw = localStorage.getItem('crypto_simulator_state');
    if (!raw) return;

    try {
      const state = JSON.parse(raw);
      this.balance = Number(state.balance) || 100;
      this.topBalance = Number(state.topBalance) || this.balance;
      this.rounds = Number(state.rounds) || 0;
      this.wins = Number(state.wins) || 0;
      this.losses = Number(state.losses) || 0;
      this.streak = Number(state.streak) || 0;
      this.history = Array.isArray(state.history) ? state.history.slice(0, 20) : [];
      this.lastCrash = state.lastCrash || '-';
      this.newsFeed = Array.isArray(state.newsFeed) ? state.newsFeed.slice(0, 20) : [];
      this.activeEvent = state.activeEvent || null;
      this.soundEnabled = typeof state.soundEnabled === 'boolean' ? state.soundEnabled : true;
      this.marketIntensity = ['safe', 'normal', 'chaos'].includes(state.marketIntensity)
        ? state.marketIntensity
        : 'normal';
      this.checkpointProfile = ['conservative', 'standard', 'aggressive'].includes(state.checkpointProfile)
        ? state.checkpointProfile
        : 'standard';
      this.checkpointMilestones = this.checkpointProfiles[this.checkpointProfile] || this.checkpointProfiles.standard;

      const storedCheckpointIndex = Number(state.checkpointIndex);
      const storedLastCheckpoint = Number(state.lastCheckpoint);

      if (
        Number.isFinite(storedCheckpointIndex)
        && storedCheckpointIndex >= 0
        && storedCheckpointIndex <= this.checkpointMilestones.length
        && Number.isFinite(storedLastCheckpoint)
        && storedLastCheckpoint >= 100
      ) {
        this.checkpointIndex = storedCheckpointIndex;
        this.lastCheckpoint = storedLastCheckpoint;
      } else {
        this.syncCheckpointFromTopBalance();
      }
    } catch (_err) {
      localStorage.removeItem('crypto_simulator_state');
    }

    this.syncCheckpointFromTopBalance();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new CryptoSimulatorGame();
});
