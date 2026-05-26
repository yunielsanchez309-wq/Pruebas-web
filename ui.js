import { player } from './main.js';

export function updateCoords(x, y) {
    const coordDiv = document.getElementById('coordinates');
    if (coordDiv) coordDiv.innerText = `🌎: x=${Math.floor(x)} | y=${Math.floor(y)}`;
}

export function updateUI(player) {
    const healthFill = document.getElementById('healthBarFill');
    const manaFill = document.getElementById('manaBarFill');
    if (healthFill) healthFill.style.width = `${(player.health / player.maxHealth) * 100}%`;
    if (manaFill) manaFill.style.width = `${(player.mana / player.maxMana) * 100}%`;
    updateLevelDisplay(player.level);
    updateXpBar(player.xp, player.xpNeeded);
}

export function updateSpeedDisplay(speed) {
    const speedDiv = document.getElementById('speedDisplay');
    if (speedDiv) speedDiv.innerText = `🏃 ${speed.toFixed(1)}`;
}

export function updateLevelDisplay(level) {
    const levelDiv = document.getElementById('levelDisplay');
    if (levelDiv) levelDiv.innerText = `Nivel ${level}`;
}

export function updateXpBar(currentXp, neededXp) {
    const xpFill = document.getElementById('xpBarFill');
    const xpText = document.getElementById('xpText');
    if (xpFill) {
        const percent = (currentXp / neededXp) * 100;
        xpFill.style.width = `${Math.min(100, percent)}%`;
    }
    if (xpText) {
        xpText.innerText = `${currentXp} / ${neededXp}`;
    }
}

export function showMessage(msg, duration = 2000) {
    addFloatingText(player.x, player.y - 30, msg, "#ffdd99");
}

window.floatingTexts = [];
export function addFloatingText(x, y, text, color = "#ffaa66") {
    let displayText = text;
    if (displayText.length > 25) {
        displayText = displayText.substring(0, 22) + "...";
    }
    window.floatingTexts.push({ x, y, text: displayText, timer: 0.8, color });
}