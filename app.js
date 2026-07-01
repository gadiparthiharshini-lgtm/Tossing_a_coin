// FlipForge - Coin Toss & Decision Engine Logic

// Audio Engine Synthesizer using Web Audio API
const AudioEngine = {
  ctx: null,
  enabled: true,
  
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  },
  
  playFlip() {
    if (!this.enabled) return;
    this.init();
    const ctx = this.ctx;
    const now = ctx.currentTime;
    
    // Ring Oscillator 1
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(800, now);
    osc1.frequency.exponentialRampToValueAtTime(1400, now + 0.1);
    osc1.frequency.exponentialRampToValueAtTime(950, now + 0.5);

    // Ring Oscillator 2
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1250, now);
    osc2.frequency.exponentialRampToValueAtTime(1900, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(1400, now + 0.45);
    
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.12, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    
    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.8);
    osc2.stop(now + 0.8);
  },
  
  playLand() {
    if (!this.enabled) return;
    this.init();
    const ctx = this.ctx;
    const now = ctx.currentTime;
    
    // Lower impact click
    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(50, now + 0.12);
    
    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.25, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    
    thud.start(now);
    thud.stop(now + 0.12);
    
    // Catch coin ringing resonance
    const ring = ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(1050, now);
    
    const ringGain = ctx.createGain();
    ringGain.gain.setValueAtTime(0.08, now);
    ringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    
    ring.connect(ringGain);
    ringGain.connect(ctx.destination);
    
    ring.start(now);
    ring.stop(now + 0.4);
  }
};

// Global App State
let appState = {
  activeTab: 'single',
  isFlipping: false,
  rotationY: 0,
  rotationX: 0,
  allTimeStats: {
    total: 0,
    heads: 0,
    tails: 0,
    streak: 0,
    streakType: null,
    longestStreak: 0
  },
  history: []
};

// Dom Elements Selection
const dom = {
  tabBtns: document.querySelectorAll('.tab-btn'),
  tabPanels: document.querySelectorAll('.tab-panel'),
  mainContent: document.getElementById('main-content-layout'),
  
  // Coin view
  coin: document.getElementById('coin'),
  coinWrapper: document.getElementById('coin-wrapper'),
  coinShadow: document.getElementById('coin-shadow'),
  resultBanner: document.getElementById('result-banner'),
  coinThemeSelect: document.getElementById('coin-theme'),
  soundToggleBtn: document.getElementById('sound-toggle'),
  soundIcon: document.getElementById('sound-icon'),
  
  // Single Toss Panel
  flipBtn: document.getElementById('flip-btn'),
  
  // Decision Panel
  headsChoiceInput: document.getElementById('heads-choice'),
  tailsChoiceInput: document.getElementById('tails-choice'),
  decideFlipBtn: document.getElementById('decide-flip-btn'),
  decisionResultCard: document.getElementById('decision-result-card'),
  
  // Simulator Panel
  simPresetBtns: document.querySelectorAll('.sim-preset-btn'),
  simCustomCount: document.getElementById('sim-custom-count'),
  simRunBtn: document.getElementById('sim-run-btn'),
  simHeadsVal: document.getElementById('sim-heads-val'),
  simHeadsPct: document.getElementById('sim-heads-pct'),
  simTailsVal: document.getElementById('sim-tails-val'),
  simTailsPct: document.getElementById('sim-tails-pct'),
  simDevVal: document.getElementById('sim-dev-val'),
  chartBarHeads: document.getElementById('chart-bar-heads'),
  chartBarTails: document.getElementById('chart-bar-tails'),
  
  // Sidebar stats
  statsTotal: document.getElementById('stats-total'),
  statsHeads: document.getElementById('stats-heads'),
  statsTails: document.getElementById('stats-tails'),
  statsStreak: document.getElementById('stats-streak'),
  statsLongestStreak: document.getElementById('stats-longest-streak'),
  statsResetBtn: document.getElementById('stats-reset-btn'),
  
  // History log
  historyList: document.getElementById('history-list'),
  historyClearBtn: document.getElementById('history-clear-btn')
};

// Load State from LocalStorage
function initLocalStorage() {
  const storedStats = localStorage.getItem('flipforge_stats');
  const storedHistory = localStorage.getItem('flipforge_history');
  
  if (storedStats) {
    appState.allTimeStats = JSON.parse(storedStats);
  }
  if (storedHistory) {
    appState.history = JSON.parse(storedHistory);
  }
  
  updateSidebarStats();
  updateHistoryList();
}

// Save State to LocalStorage
function saveStateToLocalStorage() {
  localStorage.setItem('flipforge_stats', JSON.stringify(appState.allTimeStats));
  localStorage.setItem('flipforge_history', JSON.stringify(appState.history));
}

// Update UI Statistics
function updateSidebarStats() {
  const stats = appState.allTimeStats;
  dom.statsTotal.textContent = stats.total;
  
  const headsPct = stats.total > 0 ? Math.round((stats.heads / stats.total) * 100) : 0;
  const tailsPct = stats.total > 0 ? Math.round((stats.tails / stats.total) * 100) : 0;
  
  dom.statsHeads.innerHTML = `${stats.heads} <span class="stat-sub">(${headsPct}%)</span>`;
  dom.statsTails.innerHTML = `${stats.tails} <span class="stat-sub">(${tailsPct}%)</span>`;
  
  if (stats.streak > 0) {
    const streakLabel = stats.streakType === 'heads' ? 'Heads' : 'Tails';
    dom.statsStreak.innerHTML = `<span class="text-${stats.streakType}">${stats.streak} (${streakLabel})</span>`;
  } else {
    dom.statsStreak.textContent = 'None';
  }
  
  dom.statsLongestStreak.textContent = stats.longestStreak || '-';
}

// Update UI History List
function updateHistoryList() {
  if (appState.history.length === 0) {
    dom.historyList.innerHTML = `<div class="history-empty">No flips yet. Give it a spin!</div>`;
    return;
  }
  
  dom.historyList.innerHTML = appState.history
    .map(item => {
      const isHeads = item.result === 'heads';
      const badgeClass = isHeads ? 'h-badge' : 't-badge';
      const badgeText = isHeads ? 'H' : 'T';
      
      return `
        <div class="history-row">
          <div class="history-row-left">
            <span class="history-result-badge ${badgeClass}">${badgeText}</span>
            <span class="history-row-desc">${item.description}</span>
          </div>
          <span class="history-row-time">${item.time}</span>
        </div>
      `;
    })
    .join('');
}

// Switch between tabs
function handleTabSwitch(e) {
  const targetTab = e.currentTarget.getAttribute('data-tab');
  appState.activeTab = targetTab;
  
  // Toggle Tab active styles
  dom.tabBtns.forEach(btn => btn.classList.remove('active'));
  e.currentTarget.classList.add('active');
  
  // Toggle tab panel displays
  dom.tabPanels.forEach(panel => {
    panel.classList.remove('active');
    if (panel.id === `panel-${targetTab}`) {
      panel.classList.add('active');
    }
  });
  
  // Handle layout classes depending on tab
  if (targetTab === 'simulator') {
    dom.mainContent.classList.add('mode-simulator');
  } else {
    dom.mainContent.classList.remove('mode-simulator');
  }
}

// Orchestrate the 3D coin toss animation & outcomes
function performCoinToss(customCallback) {
  if (appState.isFlipping) return;
  appState.isFlipping = true;
  
  // Play initial flip sound
  AudioEngine.playFlip();
  
  // Add CSS height/shadow animations
  dom.coinWrapper.classList.add('flipping');
  dom.coinShadow.classList.add('flipping');
  
  // Calculate randomized outcome
  const isHeads = Math.random() < 0.5;
  const result = isHeads ? 'heads' : 'tails';
  
  // Dynamic rotation calculations
  const spins = 5 + Math.floor(Math.random() * 3);
  appState.rotationY += spins * 360 + (isHeads ? 0 : 180);
  appState.rotationX = (Math.random() - 0.5) * 50;
  
  // Apply transformations
  dom.coin.style.transform = `rotateY(${appState.rotationY}deg) rotateX(${appState.rotationX}deg)`;
  
  // Reset banner text during flip
  dom.resultBanner.className = "flip-result-banner";
  dom.resultBanner.textContent = "Flipping...";
  
  // Wait for 1.2s flight animation to complete
  setTimeout(() => {
    // Play catch sound
    AudioEngine.playLand();
    
    // Clear flight animation classes
    dom.coinWrapper.classList.remove('flipping');
    dom.coinShadow.classList.remove('flipping');
    
    // Update active banner style
    dom.resultBanner.className = `flip-result-banner ${result}-win`;
    dom.resultBanner.textContent = result.toUpperCase();
    
    // Update stats and history
    updateFlipStats(result);
    
    // Execute custom mode callbacks
    if (customCallback) {
      customCallback(result);
    }
    
    appState.isFlipping = false;
  }, 1200);
}

// Update states and streaks calculations
function updateFlipStats(result) {
  const stats = appState.allTimeStats;
  
  stats.total += 1;
  if (result === 'heads') {
    stats.heads += 1;
  } else {
    stats.tails += 1;
  }
  
  // Calculate streaks
  if (stats.streakType === result) {
    stats.streak += 1;
  } else {
    stats.streak = 1;
    stats.streakType = result;
  }
  
  if (stats.streak > stats.longestStreak) {
    stats.longestStreak = stats.streak;
  }
  
  // Add to Activity History log
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  
  let description = result.toUpperCase();
  if (appState.activeTab === 'decide') {
    const choiceText = result === 'heads' ? dom.headsChoiceInput.value : dom.tailsChoiceInput.value;
    description = `Decided: ${choiceText}`;
  }
  
  appState.history.unshift({
    result,
    description,
    time: timeStr
  });
  
  // Cap history at 50 logs
  if (appState.history.length > 50) {
    appState.history.pop();
  }
  
  // Save and render update
  saveStateToLocalStorage();
  updateSidebarStats();
  updateHistoryList();
}

// Reset stats handler
function resetAllStats() {
  if (confirm("Are you sure you want to reset all stats and history?")) {
    appState.allTimeStats = {
      total: 0,
      heads: 0,
      tails: 0,
      streak: 0,
      streakType: null,
      longestStreak: 0
    };
    appState.history = [];
    
    saveStateToLocalStorage();
    updateSidebarStats();
    updateHistoryList();
    
    dom.resultBanner.className = "flip-result-banner";
    dom.resultBanner.textContent = "Flip the coin to begin";
  }
}

// Clear history only
function clearHistory() {
  appState.history = [];
  saveStateToLocalStorage();
  updateHistoryList();
}

// Decision maker result display
function handleDecisionToss(result) {
  const wonOption = result === 'heads' ? dom.headsChoiceInput.value : dom.tailsChoiceInput.value;
  const badgeClass = result === 'heads' ? 'badge-heads' : 'badge-tails';
  
  dom.decisionResultCard.className = `decision-result active-${result}`;
  dom.decisionResultCard.innerHTML = `
    <div class="result-verdict">
      <span class="verdict-title"><span class="badge ${badgeClass}">${result}</span> wins!</span>
      <span class="verdict-choice">${wonOption}</span>
    </div>
  `;
}

// Multi-Toss High-Speed Simulator
function runSimulator(count) {
  if (count <= 0 || isNaN(count)) return;
  if (count > 100000) {
    alert("Simulator limit is 100,000 flips to ensure fast browser rendering.");
    return;
  }
  
  let heads = 0;
  let tails = 0;
  
  for (let i = 0; i < count; i++) {
    if (Math.random() < 0.5) {
      heads++;
    } else {
      tails++;
    }
  }
  
  const headsPct = ((heads / count) * 100).toFixed(1);
  const tailsPct = ((tails / count) * 100).toFixed(1);
  
  const deviation = Math.abs(50 - parseFloat(headsPct)).toFixed(2);
  
  dom.simHeadsVal.textContent = heads.toLocaleString();
  dom.simHeadsPct.textContent = `${headsPct}%`;
  dom.simTailsVal.textContent = tails.toLocaleString();
  dom.simTailsPct.textContent = `${tailsPct}%`;
  dom.simDevVal.textContent = `${deviation}%`;
  
  dom.chartBarHeads.style.height = `${headsPct}%`;
  dom.chartBarTails.style.height = `${tailsPct}%`;
  
  AudioEngine.playLand();
}

// Preset Simulator Buttons click
function handleSimPresetClick(e) {
  dom.simPresetBtns.forEach(btn => btn.classList.remove('active'));
  e.currentTarget.classList.add('active');
  
  const count = parseInt(e.currentTarget.getAttribute('data-count'));
  runSimulator(count);
}

// Custom Simulation Run
function handleCustomSimRun() {
  const count = parseInt(dom.simCustomCount.value);
  if (count > 0) {
    dom.simPresetBtns.forEach(btn => btn.classList.remove('active'));
    runSimulator(count);
  } else {
    alert("Please enter a valid positive number of tosses.");
  }
}

// Toggle Sound
function toggleSound() {
  AudioEngine.enabled = !AudioEngine.enabled;
  if (AudioEngine.enabled) {
    dom.soundIcon.textContent = "🔊";
    dom.soundToggleBtn.title = "Disable Sound";
  } else {
    dom.soundIcon.textContent = "🔇";
    dom.soundToggleBtn.title = "Enable Sound";
  }
}

// Switch Coin Design Themes
function handleThemeChange(e) {
  const selectedTheme = e.currentTarget.value;
  const allSvgs = document.querySelectorAll('.theme-svg');
  
  allSvgs.forEach(svg => {
    if (svg.classList.contains(`${selectedTheme}-svg`)) {
      svg.classList.remove('hidden');
    } else {
      svg.classList.add('hidden');
    }
  });
}

// Event Listeners Binding
function bindEvents() {
  dom.tabBtns.forEach(btn => btn.addEventListener('click', handleTabSwitch));
  dom.flipBtn.addEventListener('click', () => performCoinToss());
  
  dom.decideFlipBtn.addEventListener('click', () => {
    dom.decisionResultCard.className = "decision-result";
    dom.decisionResultCard.innerHTML = `<span class="result-placeholder">Flipping coin to decide...</span>`;
    performCoinToss(handleDecisionToss);
  });
  
  dom.simPresetBtns.forEach(btn => btn.addEventListener('click', handleSimPresetClick));
  dom.simRunBtn.addEventListener('click', handleCustomSimRun);
  
  dom.statsResetBtn.addEventListener('click', resetAllStats);
  dom.historyClearBtn.addEventListener('click', clearHistory);
  
  dom.soundToggleBtn.addEventListener('click', toggleSound);
  dom.coinThemeSelect.addEventListener('change', handleThemeChange);
  
  dom.coin.addEventListener('click', () => {
    if (appState.activeTab === 'decide') {
      dom.decisionResultCard.className = "decision-result";
      dom.decisionResultCard.innerHTML = `<span class="result-placeholder">Flipping coin to decide...</span>`;
      performCoinToss(handleDecisionToss);
    } else if (appState.activeTab === 'single') {
      performCoinToss();
    }
  });
}

// Initializer
document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  initLocalStorage();
  runSimulator(1000);
});
