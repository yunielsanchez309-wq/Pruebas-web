// knowledge-book.js - Sistema de libro de conocimiento (poderes y bestiario)
import { player } from './main.js';
import { ENEMY_STATS } from './enemies.js';

// Puntos de sabiduría del jugador (se ganan al subir nivel)
export let wisdomPoints = 0;

// Poderes desbloqueables con sus niveles requeridos
export const unlockablePowers = {
    explosion: {
        id: 'explosion',
        name: 'Explosión Arcana',
        icon: '💥',
        description: 'Causa una explosión en área que daña a todos los enemigos en un radio de 90px.',
        requiredLevel: 1,
        unlocked: true,
        maxLevel: 5,
        baseDamage: 48,
        manaCost: 25,
        cooldown: 2.2,
        radius: 90,
        currentLevel: 1,
        upgrades: {
            1: { damage: 48, manaCost: 25, cooldown: 2.2, radius: 90 },
            2: { damage: 68, manaCost: 28, cooldown: 2.0, radius: 95 },
            3: { damage: 92, manaCost: 30, cooldown: 1.8, radius: 100 },
            4: { damage: 120, manaCost: 32, cooldown: 1.6, radius: 105 },
            5: { damage: 155, manaCost: 35, cooldown: 1.4, radius: 110 }
        }
    },
    ray: {
        id: 'ray',
        name: 'Rayo de Luz',
        icon: '⚡',
        description: 'Dispara un rayo al enemigo más cercano (máx 700px). Daño concentrado.',
        requiredLevel: 1,
        unlocked: true,
        maxLevel: 5,
        baseDamage: 68,
        manaCost: 15,
        cooldown: 1.5,
        maxDistance: 700,
        currentLevel: 1,
        upgrades: {
            1: { damage: 68, manaCost: 15, cooldown: 1.5, maxDistance: 700 },
            2: { damage: 88, manaCost: 16, cooldown: 1.4, maxDistance: 720 },
            3: { damage: 112, manaCost: 18, cooldown: 1.3, maxDistance: 740 },
            4: { damage: 140, manaCost: 20, cooldown: 1.2, maxDistance: 760 },
            5: { damage: 175, manaCost: 22, cooldown: 1.1, maxDistance: 800 }
        }
    },
    fireball: {
        id: 'fireball',
        name: 'Bola de Fuego',
        icon: '🔥',
        description: 'Lanza una bola de fuego que explota al impactar, dañando en área.',
        requiredLevel: 3,
        unlocked: false,
        maxLevel: 5,
        baseDamage: 55,
        manaCost: 20,
        cooldown: 2.0,
        radius: 70,
        currentLevel: 0,
        upgrades: {
            1: { damage: 55, manaCost: 20, cooldown: 2.0, radius: 70 },
            2: { damage: 75, manaCost: 22, cooldown: 1.8, radius: 75 },
            3: { damage: 100, manaCost: 25, cooldown: 1.6, radius: 80 },
            4: { damage: 130, manaCost: 28, cooldown: 1.4, radius: 85 },
            5: { damage: 165, manaCost: 30, cooldown: 1.2, radius: 90 }
        }
    },
    iceShield: {
        id: 'iceShield',
        name: 'Escudo de Hielo',
        icon: '❄️',
        description: 'Crea un escudo que absorbe daño y ralentiza enemigos cercanos.',
        requiredLevel: 5,
        unlocked: false,
        maxLevel: 3,
        baseDamage: 0,
        manaCost: 30,
        cooldown: 8.0,
        duration: 5,
        currentLevel: 0,
        upgrades: {
            1: { absorption: 30, slow: 20, duration: 5, manaCost: 30, cooldown: 8.0 },
            2: { absorption: 50, slow: 30, duration: 6, manaCost: 32, cooldown: 7.5 },
            3: { absorption: 75, slow: 40, duration: 7, manaCost: 35, cooldown: 7.0 }
        }
    },
    chainLightning: {
        id: 'chainLightning',
        name: 'Rayo en Cadena',
        icon: '🌩️',
        description: 'Electrocuta a un enemigo y el rayo salta a otros cercanos.',
        requiredLevel: 7,
        unlocked: false,
        maxLevel: 4,
        baseDamage: 45,
        manaCost: 28,
        cooldown: 3.0,
        chains: 3,
        currentLevel: 0,
        upgrades: {
            1: { damage: 45, chains: 3, manaCost: 28, cooldown: 3.0 },
            2: { damage: 60, chains: 4, manaCost: 30, cooldown: 2.8 },
            3: { damage: 80, chains: 5, manaCost: 32, cooldown: 2.6 },
            4: { damage: 105, chains: 6, manaCost: 35, cooldown: 2.4 }
        }
    },
    meteor: {
        id: 'meteor',
        name: 'Meteorito',
        icon: '☄️',
        description: 'Invoca un meteorito que causa daño masivo en área.',
        requiredLevel: 10,
        unlocked: false,
        maxLevel: 3,
        baseDamage: 120,
        manaCost: 50,
        cooldown: 8.0,
        radius: 120,
        currentLevel: 0,
        upgrades: {
            1: { damage: 120, manaCost: 50, cooldown: 8.0, radius: 120 },
            2: { damage: 170, manaCost: 55, cooldown: 7.0, radius: 130 },
            3: { damage: 230, manaCost: 60, cooldown: 6.0, radius: 140 }
        }
    }
};

// Función para añadir puntos de sabiduría
export function addWisdomPoints(amount) {
    wisdomPoints += amount;
    updateWisdomDisplay();
    return wisdomPoints;
}

// Verificar y desbloquear poderes según nivel
export function checkPowerUnlocks(playerLevel) {
    let anyUnlocked = false;
    for (let power of Object.values(unlockablePowers)) {
        if (!power.unlocked && playerLevel >= power.requiredLevel) {
            power.unlocked = true;
            power.currentLevel = 1;
            anyUnlocked = true;
        }
    }
    if (anyUnlocked && window.knowledgeBookManager) {
        window.knowledgeBookManager.refreshUI();
    }
    return anyUnlocked;
}

// Mejorar un poder
export function upgradePower(powerId) {
    const power = unlockablePowers[powerId];
    if (!power) return false;
    if (!power.unlocked) return false;
    if (power.currentLevel >= power.maxLevel) return false;
    if (wisdomPoints < 1) return false;
    
    wisdomPoints--;
    power.currentLevel++;
    updateWisdomDisplay();
    
    if (window.knowledgeBookManager) {
        window.knowledgeBookManager.refreshUI();
    }
    
    // Aplicar mejora al sistema de poderes global
    if (window.applyPowerUpgrade) {
        window.applyPowerUpgrade(powerId, power.currentLevel);
    }
    
    return true;
}

// Obtener estadísticas actuales de un poder
export function getPowerStats(powerId) {
    const power = unlockablePowers[powerId];
    if (!power || !power.unlocked || power.currentLevel === 0) return null;
    return power.upgrades[power.currentLevel];
}

// Actualizar estadísticas de poderes desde el libro (para powers.js)
export function updatePowerStatsFromBook() {
    // Esta función actualiza las variables globales en powers.js
    // Se llama desde main.js después de cargar
    if (window.updatePowerStatsCallback) {
        window.updatePowerStatsCallback();
    }
}

function updateWisdomDisplay() {
    const wisdomDiv = document.getElementById('wisdomPoints');
    if (wisdomDiv) {
        wisdomDiv.innerText = `🧠 Sabiduría: ${wisdomPoints}`;
    }
}

// Clase para manejar el modal del libro
export class KnowledgeBookManager {
    constructor() {
        this.panel = null;
        this.isOpen = false;
        this.currentTab = 'powers';
        this.init();
    }
    
    init() {
        if (!document.getElementById('knowledgeBookPanel')) {
            this.createModal();
        }
        this.panel = document.getElementById('knowledgeBookPanel');
        this.bindEvents();
    }
    
    createModal() {
        const modalHTML = `
            <div id="knowledgeBookPanel" class="modal knowledge-book-modal">
                <div class="modal-content knowledge-book-content">
                    <span class="close-modal" id="closeKnowledgeBookBtn">&times;</span>
                    <div class="knowledge-header">
                        <h2>📖 Libro de Conocimiento</h2>
                        <div id="wisdomPoints" class="wisdom-points">🧠 Sabiduría: 0</div>
                    </div>
                    <div class="knowledge-tabs">
                        <button id="tabPowers" class="knowledge-tab active">⚡ PODERES</button>
                        <button id="tabEnemies" class="knowledge-tab">👹 BESTIARIO</button>
                    </div>
                    <div id="powersPanel" class="knowledge-panel active">
                        <div id="powersList" class="powers-list"></div>
                    </div>
                    <div id="enemiesPanel" class="knowledge-panel" style="display: none;">
                        <div id="enemiesList" class="enemies-list"></div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        const style = document.createElement('style');
        style.textContent = `
            .knowledge-book-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.85);
                backdrop-filter: blur(8px);
                z-index: 100;
                display: none;
                justify-content: center;
                align-items: center;
            }
            .knowledge-book-modal .modal-content {
                max-width: 600px;
                width: 90%;
                height: 80%;
                background: #1a1a2e;
                border: 2px solid #d4af37;
                border-radius: 20px;
                overflow: hidden;
                display: flex;
                flex-direction: column;
                position: relative;
                margin: auto;
            }
            .knowledge-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 10px 20px;
                background: #2a2a4a;
                border-bottom: 2px solid #d4af37;
                flex-shrink: 0;
            }
            .knowledge-header h2 {
                margin: 0;
                color: #d4af37;
            }
            .wisdom-points {
                background: #4a2a6a;
                padding: 5px 15px;
                border-radius: 20px;
                font-weight: bold;
                color: #ffdd88;
            }
            .knowledge-tabs {
                display: flex;
                gap: 0;
                background: #2a2a4a;
                padding: 0 20px;
                flex-shrink: 0;
            }
            .knowledge-tab {
                background: #1a1a2e;
                border: none;
                padding: 12px 24px;
                cursor: pointer;
                font-size: 16px;
                font-weight: bold;
                color: #aaa;
                transition: 0.2s;
            }
            .knowledge-tab.active {
                color: #d4af37;
                border-bottom: 3px solid #d4af37;
            }
            .knowledge-panel {
                flex: 1;
                overflow-y: auto;
                padding: 15px;
                min-height: 0;
                -webkit-overflow-scrolling: touch;
            }
            .powers-list, .enemies-list {
                overflow-y: visible;
            }
            .power-card, .enemy-card {
                background: #2a2a4a;
                border-radius: 16px;
                padding: 12px;
                margin-bottom: 12px;
                border-left: 4px solid #d4af37;
            }
            .power-header, .enemy-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 8px;
            }
            .power-name {
                font-size: 18px;
                font-weight: bold;
            }
            .power-level {
                font-size: 12px;
                color: #ffaa66;
            }
            .power-description {
                font-size: 12px;
                color: #ccc;
                margin-bottom: 10px;
            }
            .power-stats {
                font-size: 11px;
                color: #88ff88;
                margin-bottom: 10px;
            }
            .upgrade-btn {
                background: #44aa66;
                border: none;
                padding: 6px 15px;
                border-radius: 20px;
                cursor: pointer;
                font-weight: bold;
                transition: 0.1s;
            }
            .upgrade-btn:active {
                transform: scale(0.95);
            }
            .upgrade-btn.disabled {
                background: #666;
                opacity: 0.5;
                pointer-events: none;
            }
            .locked-power {
                opacity: 0.6;
                filter: grayscale(0.5);
            }
            .required-level {
                font-size: 11px;
                color: #ffaa66;
            }
            .enemy-preview {
                display: flex;
                gap: 20px;
                align-items: center;
                flex-wrap: wrap;
            }
            .enemy-sprite {
                width: 80px;
                height: 80px;
                background: #3a3a5a;
                border-radius: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 48px;
            }
            .enemy-stats {
                flex: 1;
                min-width: 180px;
            }
            .stat-row {
                font-size: 12px;
                margin: 4px 0;
            }
            .stat-label {
                color: #aaa;
            }
            .stat-value {
                color: #ffaa66;
                font-weight: bold;
            }
            .close-modal {
                position: absolute;
                top: 10px;
                right: 15px;
                font-size: 28px;
                cursor: pointer;
                color: #fff;
                z-index: 10;
            }
        `;
        document.head.appendChild(style);
    }
    
    bindEvents() {
        document.getElementById('closeKnowledgeBookBtn').addEventListener('click', () => this.close());
        document.getElementById('tabPowers').addEventListener('click', () => this.switchTab('powers'));
        document.getElementById('tabEnemies').addEventListener('click', () => this.switchTab('enemies'));
        this.panel.addEventListener('click', (e) => {
            if (e.target === this.panel) this.close();
        });
    }
    
    switchTab(tab) {
        this.currentTab = tab;
        const tabPowers = document.getElementById('tabPowers');
        const tabEnemies = document.getElementById('tabEnemies');
        const panelPowers = document.getElementById('powersPanel');
        const panelEnemies = document.getElementById('enemiesPanel');
        
        if (tab === 'powers') {
            tabPowers.classList.add('active');
            tabEnemies.classList.remove('active');
            panelPowers.style.display = 'block';
            panelEnemies.style.display = 'none';
            this.renderPowers();
        } else {
            tabPowers.classList.remove('active');
            tabEnemies.classList.add('active');
            panelPowers.style.display = 'none';
            panelEnemies.style.display = 'block';
            this.renderEnemies();
        }
    }
    
    renderPowers() {
        const container = document.getElementById('powersList');
        if (!container) return;
        container.innerHTML = '';
        
        for (let power of Object.values(unlockablePowers)) {
            const card = document.createElement('div');
            card.className = 'power-card';
            if (!power.unlocked) card.classList.add('locked-power');
            
            const stats = power.unlocked ? power.upgrades[power.currentLevel] : null;
            const isMaxLevel = power.unlocked && power.currentLevel >= power.maxLevel;
            const canUpgrade = power.unlocked && !isMaxLevel && wisdomPoints > 0;
            
            let statsHtml = '';
            if (stats && power.id !== 'iceShield') {
                statsHtml = `
                    <div class="power-stats">
                        💥 Daño: ${stats.damage || power.baseDamage} | 
                        ✨ Maná: ${stats.manaCost || power.manaCost} | 
                        ⏱️ Enfriamiento: ${(stats.cooldown || power.cooldown).toFixed(1)}s
                    </div>
                `;
            } else if (stats && power.id === 'iceShield') {
                statsHtml = `
                    <div class="power-stats">
                        🛡️ Absorción: ${stats.absorption} | 
                        ❄️ Ralentiza: ${stats.slow}% | 
                        ⏱️ Duración: ${stats.duration}s
                    </div>
                `;
            }
            
            card.innerHTML = `
                <div class="power-header">
                    <span class="power-name">${power.icon} ${power.name}</span>
                    ${power.unlocked ? `<span class="power-level">Nivel ${power.currentLevel}/${power.maxLevel}</span>` : 
                                      `<span class="required-level">🔒 Nivel ${power.requiredLevel} requerido</span>`}
                </div>
                <div class="power-description">${power.description}</div>
                ${power.unlocked ? statsHtml : ''}
                ${power.unlocked ? `
                    <button class="upgrade-btn ${!canUpgrade ? 'disabled' : ''}" data-power="${power.id}">
                        ${isMaxLevel ? '✓ MAX' : '⬆️ Mejorar (1 🧠)'}
                    </button>
                ` : ''}
            `;
            
            if (canUpgrade) {
                const btn = card.querySelector('.upgrade-btn');
                btn.addEventListener('click', () => {
                    if (upgradePower(power.id)) {
                        this.renderPowers();
                        if (window.updatePowerStatsCallback) window.updatePowerStatsCallback();
                    }
                });
            }
            
            container.appendChild(card);
        }
    }
    
    renderEnemies() {
        const container = document.getElementById('enemiesList');
        if (!container) return;
        container.innerHTML = '';
        
        // Usar ENEMY_STATS importado desde enemies.js
        const enemyEntries = Object.entries(ENEMY_STATS);
        
        // Definir nombres y descripciones amigables
        const enemyInfo = {
            goblin: { name: 'Goblin', description: 'Una criatura pequeña pero agresiva. Ataca en grupo y es escurridiza.' },
            orc: { name: 'Orco', description: 'Un guerrero corpulento con gran resistencia. Sus golpes son poderosos.' },
            darkMage: { name: 'Mago Oscuro', description: 'Lanza hechizos desde la distancia. Peligroso si no se le detiene rápido.' },
            skeleton: { name: 'Esqueleto', description: '💀 Un esqueleto reanimado. Frágil pero rápido.' },
            wolf: { name: 'Lobo', description: '🐺 Lobo salvaje que ataca en manada. Muy veloz.' },
            boss: { name: 'Guardián del Abismo', description: '👑 El jefe supremo de esta mazmorra. Enfréntalo con todo tu poder.' }
        };
        
        for (let [id, stats] of enemyEntries) {
            const card = document.createElement('div');
            card.className = 'enemy-card';
            
            const info = enemyInfo[id] || { name: id.charAt(0).toUpperCase() + id.slice(1), description: 'Una criatura peligrosa.' };
            
            card.innerHTML = `
                <div class="enemy-preview">
                    <div class="enemy-sprite">
                        <span style="font-size: 48px;">${stats.emoji}</span>
                    </div>
                    <div class="enemy-stats">
                        <div class="stat-row"><span class="stat-label">👹 Nombre:</span> <span class="stat-value">${info.name}</span></div>
                        <div class="stat-row"><span class="stat-label">📖 Descripción:</span> <span class="stat-value">${info.description}</span></div>
                        <div class="stat-row"><span class="stat-label">❤️ Vida base:</span> <span class="stat-value">${stats.health}</span></div>
                        <div class="stat-row"><span class="stat-label">⚔️ Daño base:</span> <span class="stat-value">${stats.damage}</span></div>
                        <div class="stat-row"><span class="stat-label">🏃 Velocidad:</span> <span class="stat-value">${stats.speed}</span></div>
                        <div class="stat-row"><span class="stat-label">⭐ XP al derrotar:</span> <span class="stat-value">${stats.xp}</span></div>
                    </div>
                </div>
            `;
            container.appendChild(card);
        }
    }
    
    refreshUI() {
        if (this.currentTab === 'powers') {
            this.renderPowers();
        } else {
            this.renderEnemies();
        }
        this.updateWisdomDisplay();
    }
    
    updateWisdomDisplay() {
        const wisdomDiv = document.getElementById('wisdomPoints');
        if (wisdomDiv) {
            wisdomDiv.innerText = `🧠 Sabiduría: ${wisdomPoints}`;
        }
    }
    
    open() {
        if (!this.panel) this.init();
        this.refreshUI();
        this.panel.style.display = 'flex';
        
        // Asegurar scroll
        const powersPanel = document.getElementById('powersPanel');
        const enemiesPanel = document.getElementById('enemiesPanel');
        if (powersPanel) {
            powersPanel.style.overflowY = 'auto';
            powersPanel.style.maxHeight = 'calc(80vh - 120px)';
        }
        if (enemiesPanel) {
            enemiesPanel.style.overflowY = 'auto';
            enemiesPanel.style.maxHeight = 'calc(80vh - 120px)';
        }
        
        this.isOpen = true;
    }
    
    close() {
        if (this.panel) {
            this.panel.style.display = 'none';
        }
        this.isOpen = false;
    }
}