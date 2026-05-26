import { showMessage, addFloatingText } from './ui.js';
import { playPower } from './sounds.js';
import { getPowerStats } from './knowledge-book.js';

// Cooldowns
let aoeCooldown = 0;
let singleCooldown = 0;
let fireballCooldown = 0;
let iceShieldCooldown = 0;
let chainLightningCooldown = 0;
let meteorCooldown = 0;

// Estadísticas dinámicas
let explosionDamage = 48;
let explosionManaCost = 25;
let explosionCooldown = 2.2;
let explosionRadius = 90;

let rayDamage = 68;
let rayManaCost = 15;
let rayCooldown = 1.5;
let rayMaxDistance = 700;

let fireballDamage = 55;
let fireballManaCost = 20;
let fireballCooldownTime = 2.0;
let fireballRadius = 70;

let iceShieldAbsorption = 30;
let iceShieldManaCost = 30;
let iceShieldCooldownTime = 8.0;
let iceShieldDuration = 5;
let iceShieldActive = false;
let iceShieldRemaining = 0;

let chainLightningDamage = 45;
let chainLightningManaCost = 28;
let chainLightningCooldownTime = 3.0;
let chainLightningChains = 3;

let meteorDamage = 120;
let meteorManaCost = 50;
let meteorCooldownTime = 8.0;
let meteorRadius = 120;

// Efectos visuales
let aoeEffect = { active: false, x: 0, y: 0, timer: 0 };
let singleEffect = { active: false, x: 0, y: 0, timer: 0 };
let explosionMark = { active: false, x: 0, y: 0, timer: 0 };
let fireballEffect = { active: false, x: 0, y: 0, timer: 0 };
let chainEffect = { active: false, positions: [], timer: 0 };
let meteorEffect = { active: false, x: 0, y: 0, timer: 0 };

export function updatePowerStatsFromBook() {
    const explosionStats = getPowerStats('explosion');
    if (explosionStats) {
        explosionDamage = explosionStats.damage;
        explosionManaCost = explosionStats.manaCost;
        explosionCooldown = explosionStats.cooldown;
        explosionRadius = explosionStats.radius || 90;
    }
    const rayStats = getPowerStats('ray');
    if (rayStats) {
        rayDamage = rayStats.damage;
        rayManaCost = rayStats.manaCost;
        rayCooldown = rayStats.cooldown;
        rayMaxDistance = rayStats.maxDistance || 700;
    }
    const fireballStats = getPowerStats('fireball');
    if (fireballStats && fireballStats.damage) {
        fireballDamage = fireballStats.damage;
        fireballManaCost = fireballStats.manaCost;
        fireballCooldownTime = fireballStats.cooldown;
        fireballRadius = fireballStats.radius || 70;
    }
    const iceShieldStats = getPowerStats('iceShield');
    if (iceShieldStats && iceShieldStats.absorption) {
        iceShieldAbsorption = iceShieldStats.absorption;
        iceShieldManaCost = iceShieldStats.manaCost;
        iceShieldCooldownTime = iceShieldStats.cooldown;
        iceShieldDuration = iceShieldStats.duration;
    }
    const chainStats = getPowerStats('chainLightning');
    if (chainStats && chainStats.damage) {
        chainLightningDamage = chainStats.damage;
        chainLightningManaCost = chainStats.manaCost;
        chainLightningCooldownTime = chainStats.cooldown;
        chainLightningChains = chainStats.chains;
    }
    const meteorStats = getPowerStats('meteor');
    if (meteorStats && meteorStats.damage) {
        meteorDamage = meteorStats.damage;
        meteorManaCost = meteorStats.manaCost;
        meteorCooldownTime = meteorStats.cooldown;
        meteorRadius = meteorStats.radius || 120;
    }
}

function getAllEnemies(caveSpawners) {
    let allEnemies = [];
    for (let spawner of caveSpawners) {
        if (spawner.getAllEnemies) {
            allEnemies = allEnemies.concat(spawner.getAllEnemies());
        } else {
            if (spawner.enemies) allEnemies = allEnemies.concat(spawner.enemies);
            if (spawner.outsideEnemies) allEnemies = allEnemies.concat(spawner.outsideEnemies);
            if (spawner.boss) allEnemies.push(spawner.boss);
        }
    }
    return allEnemies;
}

function applyDamageToEnemy(enemy, damage, showText = true) {
    if (!enemy) return false;
    const finalDamage = Math.max(1, damage);
    enemy.health -= finalDamage;
    if (enemy.health > enemy.maxHealth) enemy.health = enemy.maxHealth;
    if (enemy.health < 0) enemy.health = 0;
    if (showText) addFloatingText(enemy.x, enemy.y, `-${finalDamage}`, "#ff8888");
    return enemy.health <= 0;
}

function showNotification(player, text) {
    if (player.floatingNotification) player.floatingNotification = null;
    player.floatingNotification = { text: text, timer: 1.2 };
}

// Implementaciones de poderes
function useExplosion(player, caveSpawners) {
    if (aoeCooldown > 0) { showNotification(player, "💢 Poder en enfriamiento"); return false; }
    if (player.mana < explosionManaCost) { showNotification(player, "✨ Falta maná"); return false; }
    player.mana -= explosionManaCost;
    explosionMark.active = true;
    explosionMark.x = player.x;
    explosionMark.y = player.y;
    explosionMark.timer = 1.0;
    const allEnemies = getAllEnemies(caveSpawners);
    const damage = Math.max(1, player.damage + explosionDamage);
    let hitCount = 0;
    for (let e of allEnemies) {
        if (Math.hypot(e.x - player.x, e.y - player.y) < explosionRadius) {
            applyDamageToEnemy(e, damage);
            hitCount++;
        }
    }
    aoeCooldown = explosionCooldown;
    aoeEffect.active = true;
    aoeEffect.x = player.x;
    aoeEffect.y = player.y;
    aoeEffect.timer = 0.35;
    showNotification(player, `💥 EXPLOSIÓN! (${hitCount} enemigos)`);
    playPower();
    return true;
}

function useRay(player, caveSpawners) {
    if (singleCooldown > 0) { showNotification(player, "💢 Poder en enfriamiento"); return false; }
    const allEnemies = getAllEnemies(caveSpawners);
    let closest = null;
    let minDist = Infinity;
    for (let e of allEnemies) {
        const d = Math.hypot(e.x - player.x, e.y - player.y);
        if (d < minDist) { minDist = d; closest = e; }
    }
    if (!closest) { showNotification(player, "❌ No hay enemigos cerca"); return false; }
    if (minDist > rayMaxDistance) { showNotification(player, `❌ Enemigo demasiado lejos (máx ${rayMaxDistance}px)`); return false; }
    if (player.mana < rayManaCost) { showNotification(player, "✨ Falta maná"); return false; }
    player.mana -= rayManaCost;
    const damage = Math.max(1, player.damage + rayDamage);
    applyDamageToEnemy(closest, damage);
    singleCooldown = rayCooldown;
    singleEffect.active = true;
    singleEffect.x = closest.x;
    singleEffect.y = closest.y;
    singleEffect.timer = 0.3;
    showNotification(player, `⚡ Rayo a ${closest.isBoss ? "JEFE" : "enemigo"} (${Math.floor(minDist)}px)!`);
    playPower();
    return true;
}

function useFireball(player, caveSpawners) {
    if (fireballCooldown > 0) { showNotification(player, "💢 Poder en enfriamiento"); return false; }
    const allEnemies = getAllEnemies(caveSpawners);
    let closest = null;
    let minDist = Infinity;
    for (let e of allEnemies) {
        const d = Math.hypot(e.x - player.x, e.y - player.y);
        if (d < minDist) { minDist = d; closest = e; }
    }
    if (!closest) { showNotification(player, "❌ No hay enemigos cerca"); return false; }
    if (player.mana < fireballManaCost) { showNotification(player, "✨ Falta maná"); return false; }
    player.mana -= fireballManaCost;
    const damage = Math.max(1, player.damage + fireballDamage);
    let hitCount = 0;
    for (let e of allEnemies) {
        if (Math.hypot(e.x - closest.x, e.y - closest.y) < fireballRadius) {
            applyDamageToEnemy(e, damage);
            hitCount++;
        }
    }
    fireballCooldown = fireballCooldownTime;
    fireballEffect.active = true;
    fireballEffect.x = closest.x;
    fireballEffect.y = closest.y;
    fireballEffect.timer = 0.4;
    showNotification(player, `🔥 BOLA DE FUEGO! (${hitCount} enemigos)`);
    playPower();
    return true;
}

function useIceShield(player) {
    if (iceShieldCooldown > 0) { showNotification(player, "💢 Poder en enfriamiento"); return false; }
    if (player.mana < iceShieldManaCost) { showNotification(player, "✨ Falta maná"); return false; }
    if (iceShieldActive) { showNotification(player, "🛡️ El escudo ya está activo"); return false; }
    player.mana -= iceShieldManaCost;
    iceShieldActive = true;
    iceShieldRemaining = iceShieldDuration;
    player.iceShieldBonus = iceShieldAbsorption;
    player.absorption += iceShieldAbsorption;
    player.recalculateStats();
    // Añadir buff visual
    player.applyBuff({
        type: 'iceShield',
        amount: iceShieldAbsorption,
        duration: iceShieldDuration,
        remaining: iceShieldDuration
    });
    iceShieldCooldown = iceShieldCooldownTime;
    showNotification(player, `❄️ ESCUDO DE HIELO! +${iceShieldAbsorption} absorción por ${iceShieldDuration}s`);
    playPower();
    return true;
}

function useChainLightning(player, caveSpawners) {
    if (chainLightningCooldown > 0) { showNotification(player, "💢 Poder en enfriamiento"); return false; }
    const allEnemies = getAllEnemies(caveSpawners);
    if (allEnemies.length === 0) { showNotification(player, "❌ No hay enemigos cerca"); return false; }
    if (player.mana < chainLightningManaCost) { showNotification(player, "✨ Falta maná"); return false; }
    player.mana -= chainLightningManaCost;
    const damage = Math.max(1, player.damage + chainLightningDamage);
    let current = null;
    let minDist = Infinity;
    for (let e of allEnemies) {
        const d = Math.hypot(e.x - player.x, e.y - player.y);
        if (d < minDist) { minDist = d; current = e; }
    }
    const hitPositions = [];
    let hitCount = 0;
    const hitEnemies = new Set();
    for (let i = 0; i < chainLightningChains && current; i++) {
        if (!hitEnemies.has(current)) {
            applyDamageToEnemy(current, damage);
            hitEnemies.add(current);
            hitPositions.push({ x: current.x, y: current.y });
            hitCount++;
        }
        let next = null;
        let nextDist = Infinity;
        for (let e of allEnemies) {
            if (!hitEnemies.has(e)) {
                const d = Math.hypot(e.x - current.x, e.y - current.y);
                if (d < nextDist && d < 150) { nextDist = d; next = e; }
            }
        }
        current = next;
    }
    chainEffect.active = true;
    chainEffect.positions = hitPositions;
    chainEffect.timer = 0.5;
    chainLightningCooldown = chainLightningCooldownTime;
    showNotification(player, `🌩️ RAYO EN CADENA! (${hitCount} impactos)`);
    playPower();
    return true;
}

function useMeteor(player, caveSpawners) {
    if (meteorCooldown > 0) { showNotification(player, "💢 Poder en enfriamiento"); return false; }
    if (player.mana < meteorManaCost) { showNotification(player, "✨ Falta maná"); return false; }
    player.mana -= meteorManaCost;
    const damage = Math.max(1, player.damage + meteorDamage);
    const allEnemies = getAllEnemies(caveSpawners);
    let hitCount = 0;
    for (let e of allEnemies) {
        if (Math.hypot(e.x - player.x, e.y - player.y) < meteorRadius) {
            applyDamageToEnemy(e, damage);
            hitCount++;
        }
    }
    meteorCooldown = meteorCooldownTime;
    meteorEffect.active = true;
    meteorEffect.x = player.x;
    meteorEffect.y = player.y;
    meteorEffect.timer = 0.6;
    showNotification(player, `☄️ METEORITO! (${hitCount} enemigos, ${damage} daño)`);
    playPower();
    return true;
}

export function updateIceShield(deltaSec, player) {
    if (iceShieldActive) {
        iceShieldRemaining -= deltaSec;
        if (iceShieldRemaining <= 0) {
            iceShieldActive = false;
            player.absorption -= iceShieldAbsorption;
            if (player.absorption < 0) player.absorption = 0;
            player.iceShieldBonus = 0;
            player.recalculateStats();
            const index = player.activeBuffs.findIndex(b => b.type === 'iceShield');
            if (index !== -1) player.activeBuffs.splice(index, 1);
            player.updateBuffIcons();
            showNotification(player, "❄️ Escudo de hielo se ha disipado");
        } else {
            const buff = player.activeBuffs.find(b => b.type === 'iceShield');
            if (buff) buff.remaining = iceShieldRemaining;
            player.updateBuffIcons();
        }
    }
}

export function updatePowersCooldown(delta) {
    if (aoeCooldown > 0) { aoeCooldown -= delta; if (aoeCooldown < 0) aoeCooldown = 0; }
    if (singleCooldown > 0) { singleCooldown -= delta; if (singleCooldown < 0) singleCooldown = 0; }
    if (fireballCooldown > 0) { fireballCooldown -= delta; if (fireballCooldown < 0) fireballCooldown = 0; }
    if (iceShieldCooldown > 0) { iceShieldCooldown -= delta; if (iceShieldCooldown < 0) iceShieldCooldown = 0; }
    if (chainLightningCooldown > 0) { chainLightningCooldown -= delta; if (chainLightningCooldown < 0) chainLightningCooldown = 0; }
    if (meteorCooldown > 0) { meteorCooldown -= delta; if (meteorCooldown < 0) meteorCooldown = 0; }
    
    if (aoeEffect.active) { aoeEffect.timer -= delta; if (aoeEffect.timer <= 0) aoeEffect.active = false; }
    if (singleEffect.active) { singleEffect.timer -= delta; if (singleEffect.timer <= 0) singleEffect.active = false; }
    if (explosionMark.active) { explosionMark.timer -= delta; if (explosionMark.timer <= 0) explosionMark.active = false; }
    if (fireballEffect.active) { fireballEffect.timer -= delta; if (fireballEffect.timer <= 0) fireballEffect.active = false; }
    if (chainEffect.active) { chainEffect.timer -= delta; if (chainEffect.timer <= 0) chainEffect.active = false; }
    if (meteorEffect.active) { meteorEffect.timer -= delta; if (meteorEffect.timer <= 0) meteorEffect.active = false; }
}

export function getPowerEffects() {
    return { aoeEffect, singleEffect, explosionMark, fireballEffect, chainEffect, meteorEffect };
}

export function initPowerButtons(player, caveSpawners) {
    const btnAOE = document.getElementById('powerAOE');
    const btnSingle = document.getElementById('powerSingle');
    const powerRow = document.querySelector('.power-row');
    if (powerRow) {
        let btnFireball = document.getElementById('powerFireball');
        let btnIceShield = document.getElementById('powerIceShield');
        let btnChain = document.getElementById('powerChain');
        let btnMeteor = document.getElementById('powerMeteor');
        if (!btnFireball) {
            btnFireball = document.createElement('button');
            btnFireball.id = 'powerFireball';
            btnFireball.className = 'power-btn';
            btnFireball.style.display = 'none';
            btnFireball.innerHTML = '🔥<span>BOLA FUEGO</span>';
            powerRow.appendChild(btnFireball);
        }
        if (!btnIceShield) {
            btnIceShield = document.createElement('button');
            btnIceShield.id = 'powerIceShield';
            btnIceShield.className = 'power-btn';
            btnIceShield.style.display = 'none';
            btnIceShield.innerHTML = '❄️<span>ESCUDO</span>';
            powerRow.appendChild(btnIceShield);
        }
        if (!btnChain) {
            btnChain = document.createElement('button');
            btnChain.id = 'powerChain';
            btnChain.className = 'power-btn';
            btnChain.style.display = 'none';
            btnChain.innerHTML = '🌩️<span>CADENA</span>';
            powerRow.appendChild(btnChain);
        }
        if (!btnMeteor) {
            btnMeteor = document.createElement('button');
            btnMeteor.id = 'powerMeteor';
            btnMeteor.className = 'power-btn';
            btnMeteor.style.display = 'none';
            btnMeteor.innerHTML = '☄️<span>METEORO</span>';
            powerRow.appendChild(btnMeteor);
        }
        window.updatePowerButtonsVisibility = (level) => {
            if (level >= 3) btnFireball.style.display = 'flex';
            if (level >= 5) btnIceShield.style.display = 'flex';
            if (level >= 7) btnChain.style.display = 'flex';
            if (level >= 10) btnMeteor.style.display = 'flex';
        };
        const handleFireball = (e) => { e.stopImmediatePropagation(); e.preventDefault(); useFireball(player, caveSpawners); };
        const handleIceShield = (e) => { e.stopImmediatePropagation(); e.preventDefault(); useIceShield(player); };
        const handleChain = (e) => { e.stopImmediatePropagation(); e.preventDefault(); useChainLightning(player, caveSpawners); };
        const handleMeteor = (e) => { e.stopImmediatePropagation(); e.preventDefault(); useMeteor(player, caveSpawners); };
        btnFireball.removeEventListener('touchstart', handleFireball);
        btnFireball.removeEventListener('mousedown', handleFireball);
        btnIceShield.removeEventListener('touchstart', handleIceShield);
        btnIceShield.removeEventListener('mousedown', handleIceShield);
        btnChain.removeEventListener('touchstart', handleChain);
        btnChain.removeEventListener('mousedown', handleChain);
        btnMeteor.removeEventListener('touchstart', handleMeteor);
        btnMeteor.removeEventListener('mousedown', handleMeteor);
        btnFireball.addEventListener('touchstart', handleFireball, { passive: false });
        btnFireball.addEventListener('mousedown', handleFireball);
        btnIceShield.addEventListener('touchstart', handleIceShield, { passive: false });
        btnIceShield.addEventListener('mousedown', handleIceShield);
        btnChain.addEventListener('touchstart', handleChain, { passive: false });
        btnChain.addEventListener('mousedown', handleChain);
        btnMeteor.addEventListener('touchstart', handleMeteor, { passive: false });
        btnMeteor.addEventListener('mousedown', handleMeteor);
    }
    const handleAOE = (e) => { e.stopImmediatePropagation(); e.preventDefault(); useExplosion(player, caveSpawners); };
    const handleSingle = (e) => { e.stopImmediatePropagation(); e.preventDefault(); useRay(player, caveSpawners); };
    btnAOE.removeEventListener('touchstart', handleAOE);
    btnAOE.removeEventListener('mousedown', handleAOE);
    btnSingle.removeEventListener('touchstart', handleSingle);
    btnSingle.removeEventListener('mousedown', handleSingle);
    btnAOE.addEventListener('touchstart', handleAOE, { passive: false });
    btnAOE.addEventListener('mousedown', handleAOE);
    btnSingle.addEventListener('touchstart', handleSingle, { passive: false });
    btnSingle.addEventListener('mousedown', handleSingle);
    window.updatePowersUI = function() {
        const disabledAOE = (aoeCooldown > 0 || player.mana < explosionManaCost);
        const disabledSingle = (singleCooldown > 0 || player.mana < rayManaCost);
        btnAOE.classList.toggle('disabled', disabledAOE);
        btnSingle.classList.toggle('disabled', disabledSingle);
        const btnFireball = document.getElementById('powerFireball');
        const btnIceShield = document.getElementById('powerIceShield');
        const btnChain = document.getElementById('powerChain');
        const btnMeteor = document.getElementById('powerMeteor');
        if (btnFireball) btnFireball.classList.toggle('disabled', fireballCooldown > 0 || player.mana < fireballManaCost);
        if (btnIceShield) btnIceShield.classList.toggle('disabled', iceShieldCooldown > 0 || player.mana < iceShieldManaCost);
        if (btnChain) btnChain.classList.toggle('disabled', chainLightningCooldown > 0 || player.mana < chainLightningManaCost);
        if (btnMeteor) btnMeteor.classList.toggle('disabled', meteorCooldown > 0 || player.mana < meteorManaCost);
    };
    window.updatePowersCooldown = updatePowersCooldown;
    window.getPowerEffects = getPowerEffects;
}