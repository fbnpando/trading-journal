/* ============================================
   Trading Journal - Minimal Version
   ============================================ */

// State
const state = {
    currentSession: null,
    sessions: [],
    trades: [],
    rules: [],
    currentMonth: new Date(),
    currentView: 'dashboard'
};

// Storage Keys
const STORAGE = {
    SESSIONS: 'tj_sessions',
    TRADES: 'tj_trades',
    RULES: 'tj_rules'
};

// ============================================
// Initialization
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initUI();
    setupEvents();
    updateAll();
});

function loadData() {
    state.sessions = JSON.parse(localStorage.getItem(STORAGE.SESSIONS) || '[]');
    state.trades = JSON.parse(localStorage.getItem(STORAGE.TRADES) || '[]');
    state.rules = JSON.parse(localStorage.getItem(STORAGE.RULES) || '[]');

    // Set default rules if empty
    if (state.rules.length === 0) {
        state.rules = [
            'Máximo 3 trades por día',
            'Solo trades A+',
            'Stop loss obligatorio'
        ];
        saveData();
    }
}

function saveData() {
    localStorage.setItem(STORAGE.SESSIONS, JSON.stringify(state.sessions));
    localStorage.setItem(STORAGE.TRADES, JSON.stringify(state.trades));
    localStorage.setItem(STORAGE.RULES, JSON.stringify(state.rules));
}

function initUI() {
    // Set date
    const today = new Date();
    document.getElementById('currentDate').textContent = formatDate(today);
    document.getElementById('sessionDate').valueAsDate = today;

    // Render initial state
    renderRulesConfig();
    checkActiveSession();
}

function setupEvents() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Main action button
    document.getElementById('actionBtn').addEventListener('click', handleActionBtn);

    // Forms
    document.getElementById('sessionForm').addEventListener('submit', handleSessionStart);
    document.getElementById('tradeForm').addEventListener('submit', handleTradeSubmit);
    document.getElementById('endSessionForm').addEventListener('submit', handleSessionEnd);
}

// ============================================
// Navigation
// ============================================

function switchView(view) {
    state.currentView = view;

    // Update nav
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });

    // Update views
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(view + 'View').classList.add('active');

    // Update title
    const titles = {
        dashboard: 'Bienvenido',
        calendar: 'Calendario',
        stats: 'Estadísticas',
        rules: 'Mis Reglas'
    };
    document.getElementById('viewTitle').textContent = titles[view];

    // Update action button visibility
    const actionBtn = document.getElementById('actionBtn');
    actionBtn.style.display = view === 'dashboard' ? 'flex' : 'none';

    // Refresh view content
    if (view === 'calendar') {
        renderCalendarFull();
    } else if (view === 'stats') {
        renderStats();
    } else if (view === 'rules') {
        renderRulesConfig();
    }
}

function handleActionBtn() {
    if (state.currentSession) {
        openModal('tradeModal');
    } else {
        openModal('sessionModal');
    }
}

// ============================================
// Modal Management
// ============================================

function openModal(id) {
    document.getElementById(id).classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
    document.body.style.overflow = '';
}

// ============================================
// Session Management
// ============================================

function handleSessionStart(e) {
    e.preventDefault();

    const form = new FormData(e.target);

    state.currentSession = {
        id: generateId(),
        date: document.getElementById('sessionDate').value,
        instrument: form.get('instrument'),
        sessionType: form.get('session'),
        mentalState: parseInt(document.getElementById('mentalState').value),
        energyLevel: parseInt(document.getElementById('energyLevel').value),
        trades: [],
        result: null,
        pnl: null,
        rulesCompliance: {},
        createdAt: new Date().toISOString()
    };

    closeModal('sessionModal');
    e.target.reset();
    document.getElementById('sessionDate').valueAsDate = new Date();
    document.getElementById('mentalVal').textContent = '5';
    document.getElementById('energyVal').textContent = '5';

    updateSessionUI();
    showToast('Sesión iniciada');
}

function updateSessionUI() {
    const badge = document.getElementById('sessionBadge');
    const content = document.getElementById('sessionContent');
    const actionBtn = document.getElementById('actionBtn');
    const addTradeBtn = document.getElementById('addTradeBtn');

    if (state.currentSession) {
        badge.textContent = '🟢 Activa';
        badge.classList.add('active');
        actionBtn.textContent = '+ Nuevo Trade';
        addTradeBtn.disabled = false;

        content.innerHTML = `
            <div class="session-info">
                <div class="session-stat">
                    <span class="value">${state.currentSession.instrument}</span>
                    <span class="label">Instrumento</span>
                </div>
                <div class="session-stat">
                    <span class="value">${state.currentSession.sessionType}</span>
                    <span class="label">Sesión</span>
                </div>
                <div class="session-stat">
                    <span class="value">${state.currentSession.trades.length}</span>
                    <span class="label">Trades</span>
                </div>
                <div class="session-stat">
                    <span class="value">${state.currentSession.mentalState}/10</span>
                    <span class="label">Mental</span>
                </div>
            </div>
            <div class="session-actions">
                <button class="btn-secondary" onclick="openModal('tradeModal')">+ Trade</button>
                <button class="btn-primary" onclick="prepareEndSession()">Cerrar Sesión</button>
            </div>
        `;

        renderTradesList();
    } else {
        badge.textContent = 'Sin sesión';
        badge.classList.remove('active');
        actionBtn.textContent = '+ Nueva Sesión';
        addTradeBtn.disabled = true;

        content.innerHTML = `
            <div class="empty-state">
                <p>No hay sesión activa</p>
                <button class="btn-secondary" onclick="openModal('sessionModal')">
                    Iniciar Sesión
                </button>
            </div>
        `;

        document.getElementById('tradesList').innerHTML = `
            <div class="empty-state">
                <p>Inicia una sesión para registrar trades</p>
            </div>
        `;
    }
}

function prepareEndSession() {
    // Calculate PnL from trades
    const totalPnl = state.currentSession.trades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    document.getElementById('dayPnl').value = totalPnl;

    // Suggest result
    if (totalPnl > 0) {
        document.querySelector('input[name="dayResult"][value="Win"]').checked = true;
    } else if (totalPnl < 0) {
        document.querySelector('input[name="dayResult"][value="Loss"]').checked = true;
    } else {
        document.querySelector('input[name="dayResult"][value="BE"]').checked = true;
    }

    // Render rules check
    const container = document.getElementById('rulesCheckList');
    container.innerHTML = state.rules.map((rule, i) => `
        <div class="rule-check-item">
            <span>${rule}</span>
            <div class="rule-check-btns" data-rule="${i}">
                <button type="button" class="yes active" onclick="toggleRule(${i}, true)">✓</button>
                <button type="button" class="no" onclick="toggleRule(${i}, false)">✗</button>
            </div>
        </div>
    `).join('');

    openModal('endSessionModal');
}

function toggleRule(index, complied) {
    const btns = document.querySelector(`.rule-check-btns[data-rule="${index}"]`);
    btns.querySelector('.yes').classList.toggle('active', complied);
    btns.querySelector('.no').classList.toggle('active', !complied);
}

function handleSessionEnd(e) {
    e.preventDefault();

    const form = new FormData(e.target);

    // Collect rules compliance
    const rulesCompliance = {};
    state.rules.forEach((rule, i) => {
        const btns = document.querySelector(`.rule-check-btns[data-rule="${i}"]`);
        rulesCompliance[rule] = btns.querySelector('.yes').classList.contains('active');
    });

    // Update session
    state.currentSession.result = form.get('dayResult');
    state.currentSession.pnl = parseFloat(document.getElementById('dayPnl').value);
    state.currentSession.rulesCompliance = rulesCompliance;
    state.currentSession.dominantEmotion = document.getElementById('dominantEmotion').value;
    state.currentSession.closedAt = new Date().toISOString();

    // Save
    state.sessions.push(state.currentSession);
    saveData();

    // Reset
    state.currentSession = null;
    closeModal('endSessionModal');
    e.target.reset();

    updateAll();
    showToast('Sesión guardada', 'success');
}

function checkActiveSession() {
    const today = new Date().toISOString().split('T')[0];
    // Check if there's an incomplete session from today
    const activeSession = state.sessions.find(s => s.date === today && !s.closedAt);

    if (activeSession) {
        // Remove from saved and set as current
        state.sessions = state.sessions.filter(s => s.id !== activeSession.id);
        state.currentSession = activeSession;
    }

    updateSessionUI();
}

// ============================================
// Trade Management
// ============================================

function handleTradeSubmit(e) {
    e.preventDefault();

    const form = new FormData(e.target);

    // Get checkboxes
    const confluences = Array.from(document.querySelectorAll('input[name="confluence"]:checked'))
        .map(cb => cb.value);
    const emotions = Array.from(document.querySelectorAll('input[name="emotion"]:checked'))
        .map(cb => cb.value);

    const trade = {
        id: generateId(),
        sessionId: state.currentSession.id,
        type: document.getElementById('tradeType').value,
        direction: form.get('direction'),
        contracts: parseInt(document.getElementById('contracts').value),
        result: document.getElementById('tradeResult').value,
        pnl: parseFloat(document.getElementById('tradePnl').value) || 0,
        rrPlanned: document.getElementById('rrPlanned').value,
        rrReal: document.getElementById('rrReal').value,
        aplus: form.get('aplus') === 'yes',
        confluences,
        emotions,
        notes: document.getElementById('tradeNotes').value,
        createdAt: new Date().toISOString()
    };

    state.currentSession.trades.push(trade);
    state.trades.push(trade);
    saveData();

    closeModal('tradeModal');
    e.target.reset();

    updateSessionUI();
    updateStats();
    showToast('Trade guardado', 'success');
}

function renderTradesList() {
    const container = document.getElementById('tradesList');

    if (!state.currentSession || state.currentSession.trades.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No hay trades registrados</p></div>';
        return;
    }

    container.innerHTML = state.currentSession.trades.map((t, i) => `
        <div class="trade-item">
            <div class="trade-num ${t.result.toLowerCase()}">${i + 1}</div>
            <div class="trade-info">
                <strong>${t.direction === 'Long' ? '📈' : '📉'} ${t.direction} · ${t.type}</strong>
                <small>${t.contracts} contrato${t.contracts > 1 ? 's' : ''} · ${t.confluences.slice(0, 2).join(', ')}</small>
            </div>
            <div class="trade-pnl ${t.pnl >= 0 ? 'positive' : 'negative'}">
                ${t.pnl >= 0 ? '+' : ''}$${t.pnl.toFixed(2)}
            </div>
        </div>
    `).join('');
}

// ============================================
// Rules Management
// ============================================

function renderRulesConfig() {
    const container = document.getElementById('rulesConfigList');

    container.innerHTML = state.rules.map((rule, i) => `
        <div class="rule-item">
            <input type="text" value="${rule}" data-index="${i}" onchange="updateRule(${i}, this.value)">
            <button class="btn-remove" onclick="removeRule(${i})">×</button>
        </div>
    `).join('');
}

function addRuleInput() {
    state.rules.push('');
    renderRulesConfig();
    // Focus the new input
    const inputs = document.querySelectorAll('#rulesConfigList input');
    inputs[inputs.length - 1].focus();
}

function updateRule(index, value) {
    state.rules[index] = value;
}

function removeRule(index) {
    state.rules.splice(index, 1);
    renderRulesConfig();
}

function saveRules() {
    // Clean up empty rules
    state.rules = state.rules.filter(r => r.trim() !== '');
    saveData();
    renderRulesConfig();
    showToast('Reglas guardadas', 'success');
}

// ============================================
// Calendar
// ============================================

function renderCalendar() {
    renderCalendarGrid('calendarGrid', false);
}

function renderCalendarFull() {
    renderCalendarGrid('calendarGridFull', true);
    document.getElementById('calendarMonthFull').textContent =
        new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' }).format(state.currentMonth);
}

function renderCalendarGrid(containerId, isFull) {
    const container = document.getElementById(containerId);
    const year = state.currentMonth.getFullYear();
    const month = state.currentMonth.getMonth();

    // Update month label
    if (!isFull) {
        document.getElementById('calendarMonth').textContent =
            new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' }).format(state.currentMonth);
    }

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const today = new Date();

    let html = '';

    // Headers
    ['D', 'L', 'M', 'M', 'J', 'V', 'S'].forEach(d => {
        html += `<div class="calendar-day header">${d}</div>`;
    });

    // Empty cells
    for (let i = 0; i < firstDay; i++) {
        html += '<div class="calendar-day empty"></div>';
    }

    // Days
    for (let day = 1; day <= totalDays; day++) {
        const date = new Date(year, month, day);
        const dateStr = date.toISOString().split('T')[0];
        const isToday = date.toDateString() === today.toDateString();

        const session = state.sessions.find(s => s.date === dateStr);
        let dayClass = '';

        if (session && session.result) {
            dayClass = session.result === 'Win' ? 'win' :
                session.result === 'Loss' ? 'loss' : 'be';
        }

        html += `<div class="calendar-day ${dayClass} ${isToday ? 'today' : ''}">${day}</div>`;
    }

    container.innerHTML = html;
}

function navigateMonth(dir) {
    state.currentMonth.setMonth(state.currentMonth.getMonth() + dir);
    renderCalendar();
    if (state.currentView === 'calendar') {
        renderCalendarFull();
    }
}

// ============================================
// Statistics
// ============================================

function updateStats() {
    const completed = state.sessions.filter(s => s.result);

    // Winrate
    const wins = completed.filter(s => s.result === 'Win').length;
    const winrate = completed.length > 0 ? ((wins / completed.length) * 100).toFixed(0) : '--';
    document.getElementById('winrateTotal').textContent = winrate === '--' ? '--' : winrate + '%';

    // Total trades
    document.getElementById('totalTrades').textContent = state.trades.length;

    // Discipline
    let disciplineRate = '--';
    if (completed.length > 0) {
        let totalRules = 0, complied = 0;
        completed.forEach(s => {
            const rules = Object.values(s.rulesCompliance || {});
            totalRules += rules.length;
            complied += rules.filter(v => v).length;
        });
        if (totalRules > 0) {
            disciplineRate = ((complied / totalRules) * 100).toFixed(0) + '%';
        }
    }
    document.getElementById('disciplineRate').textContent = disciplineRate;

    // Total PnL
    const totalPnl = completed.reduce((sum, s) => sum + (s.pnl || 0), 0);
    const pnlEl = document.getElementById('totalPnl');
    pnlEl.textContent = `${totalPnl >= 0 ? '+' : ''}$${totalPnl.toFixed(0)}`;
    pnlEl.style.color = totalPnl >= 0 ? 'var(--win)' : 'var(--loss)';
}

function renderStats() {
    const completed = state.sessions.filter(s => s.result);

    // By Instrument
    const byInst = {};
    completed.forEach(s => {
        if (!byInst[s.instrument]) byInst[s.instrument] = { wins: 0, total: 0 };
        byInst[s.instrument].total++;
        if (s.result === 'Win') byInst[s.instrument].wins++;
    });

    document.getElementById('statsByInstrument').innerHTML = Object.entries(byInst)
        .map(([inst, data]) => `
            <div class="stats-row-item">
                <span>${inst}</span>
                <span>${((data.wins / data.total) * 100).toFixed(0)}% (${data.total} días)</span>
            </div>
        `).join('') || '<p class="empty-state">Sin datos</p>';

    // By Session
    const bySess = {};
    completed.forEach(s => {
        if (!bySess[s.sessionType]) bySess[s.sessionType] = { wins: 0, total: 0 };
        bySess[s.sessionType].total++;
        if (s.result === 'Win') bySess[s.sessionType].wins++;
    });

    document.getElementById('statsBySession').innerHTML = Object.entries(bySess)
        .map(([sess, data]) => `
            <div class="stats-row-item">
                <span>${sess}</span>
                <span>${((data.wins / data.total) * 100).toFixed(0)}% (${data.total} días)</span>
            </div>
        `).join('') || '<p class="empty-state">Sin datos</p>';

    // By Confluence
    const byConf = {};
    state.trades.forEach(t => {
        t.confluences.forEach(c => {
            if (!byConf[c]) byConf[c] = { wins: 0, total: 0 };
            byConf[c].total++;
            if (t.result === 'Win') byConf[c].wins++;
        });
    });

    const sortedConf = Object.entries(byConf)
        .sort((a, b) => (b[1].wins / b[1].total) - (a[1].wins / a[1].total))
        .slice(0, 5);

    document.getElementById('statsByConfluence').innerHTML = sortedConf
        .map(([conf, data]) => `
            <div class="stats-row-item">
                <span>${conf}</span>
                <span>${((data.wins / data.total) * 100).toFixed(0)}% (${data.total})</span>
            </div>
        `).join('') || '<p class="empty-state">Sin datos</p>';

    // Summary
    const disciplineStreak = calculateDisciplineStreak();
    const avgTradesPerDay = completed.length > 0 ?
        (state.trades.length / completed.length).toFixed(1) : 0;

    document.getElementById('statsSummary').innerHTML = `
        <div class="stats-row-item">
            <span>Días operados</span>
            <span>${completed.length}</span>
        </div>
        <div class="stats-row-item">
            <span>Trades totales</span>
            <span>${state.trades.length}</span>
        </div>
        <div class="stats-row-item">
            <span>Promedio trades/día</span>
            <span>${avgTradesPerDay}</span>
        </div>
        <div class="stats-row-item">
            <span>Días disciplinados seguidos</span>
            <span>${disciplineStreak}</span>
        </div>
    `;
}

function calculateDisciplineStreak() {
    const sorted = [...state.sessions]
        .filter(s => s.rulesCompliance)
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    let streak = 0;
    for (const s of sorted) {
        if (Object.values(s.rulesCompliance).every(v => v)) {
            streak++;
        } else {
            break;
        }
    }
    return streak;
}

// ============================================
// Update All
// ============================================

function updateAll() {
    updateSessionUI();
    updateStats();
    renderCalendar();
}

// ============================================
// Utilities
// ============================================

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatDate(date) {
    return new Intl.DateTimeFormat('es', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }).format(date);
}

function showToast(message, type = '') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// ============================================
// Export Data
// ============================================

function exportData() {
    const data = {
        sessions: state.sessions,
        trades: state.trades,
        rules: state.rules,
        exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `trading-journal-${new Date().toISOString().split('T')[0]}.json`;
    a.click();

    URL.revokeObjectURL(url);
    showToast('Datos exportados');
}
