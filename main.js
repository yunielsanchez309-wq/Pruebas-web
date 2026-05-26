import { Player } from './player.js';
import { CaveSpawner } from './enemies.js';
import { Building, initBuildings } from './buildings.js';
import { GuardiansManager } from './guardians.js';
import { ShopKeeper } from './shop.js';
import { Vendor } from './vendor.js';
import { InventoryManager } from './inventory.js';
import { initPowerButtons, updateIceShield, updatePowerStatsFromBook } from './powers.js';
import { updateUI, updateCoords, addFloatingText, updateSpeedDisplay } from './ui.js';
import { itemsDB, vendorInventories } from './game-data.js';
import { KnowledgeBookManager, checkPowerUnlocks } from './knowledge-book.js';
import { initMinimap, openMinimap, updateMinimap } from './minimap.js';

export const WORLD_SIZE = 100000;
export const PLAYER_RADIUS = 18;

export let player;
export let buildings = [];
export let caveSpawners = [];
export let guardiansManager;
export let inventoryManager;
export let knowledgeBookManager;
export let vendors = [];
let canvas, ctx;
let lastTimestamp = 0;
let moveDir = { x: 0, y: 0 };
let justTeleported = false;

// Joystick
const moveJoystick = {
    active: false, touchId: null,
    baseX: 120, baseY: 0, radius: 65,
    stickX: 120, stickY: 0
};

function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
}

function getJoystickVector(baseX, baseY, radius, pointerX, pointerY) {
    const dx = pointerX - baseX, dy = pointerY - baseY;
    const dist = Math.hypot(dx, dy);
    let normX = 0, normY = 0, stickX = baseX, stickY = baseY;
    if (dist > radius) {
        const a = Math.atan2(dy, dx);
        stickX = baseX + Math.cos(a) * radius;
        stickY = baseY + Math.sin(a) * radius;
        normX = Math.cos(a);
        normY = Math.sin(a);
    } else if (dist > 0.01) {
        stickX = pointerX;
        stickY = pointerY;
        normX = dx / radius;
        normY = dy / radius;
    }
    return { normX, normY, stickX, stickY };
}

function updateJoystickBasePos() {
    const h = canvas.height;
    moveJoystick.baseX = 100;
    moveJoystick.baseY = h - 100;
    if (!moveJoystick.active) {
        moveJoystick.stickX = moveJoystick.baseX;
        moveJoystick.stickY = moveJoystick.baseY;
    }
}

function onTouchStart(e) {
    if (e.target.closest('.power-btn') || e.target.closest('.bag-button') || e.target.closest('.modal')) return;
    e.preventDefault();
    for (let touch of e.touches) {
        const { x, y } = getCanvasCoords(touch.clientX, touch.clientY);
        if (Math.hypot(x - moveJoystick.baseX, y - moveJoystick.baseY) < moveJoystick.radius + 30 && !moveJoystick.active) {
            moveJoystick.active = true;
            moveJoystick.touchId = touch.identifier;
            const vec = getJoystickVector(moveJoystick.baseX, moveJoystick.baseY, moveJoystick.radius, x, y);
            moveJoystick.stickX = vec.stickX;
            moveJoystick.stickY = vec.stickY;
            moveDir.x = vec.normX;
            moveDir.y = vec.normY;
        }
    }
}

function onTouchMove(e) {
    if (e.target.closest('.power-btn') || e.target.closest('.bag-button') || e.target.closest('.modal')) return;
    e.preventDefault();
    for (let touch of e.touches) {
        if (moveJoystick.active && moveJoystick.touchId === touch.identifier) {
            const { x, y } = getCanvasCoords(touch.clientX, touch.clientY);
            const vec = getJoystickVector(moveJoystick.baseX, moveJoystick.baseY, moveJoystick.radius, x, y);
            moveJoystick.stickX = vec.stickX;
            moveJoystick.stickY = vec.stickY;
            moveDir.x = vec.normX;
            moveDir.y = vec.normY;
            break;
        }
    }
}

function onTouchEnd(e) {
    if (e.target.closest('.power-btn') || e.target.closest('.bag-button') || e.target.closest('.modal')) return;
    e.preventDefault();
    for (let touch of e.changedTouches) {
        if (moveJoystick.active && moveJoystick.touchId === touch.identifier) {
            moveJoystick.active = false;
            moveJoystick.stickX = moveJoystick.baseX;
            moveJoystick.stickY = moveJoystick.baseY;
            moveDir.x = 0;
            moveDir.y = 0;
            break;
        }
    }
}

let mouseActive = false;
function onMouseDown(e) {
    if (e.target.closest('.power-btn') || e.target.closest('.bag-button') || e.target.closest('.modal')) return;
    e.preventDefault();
    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    if (Math.hypot(x - moveJoystick.baseX, y - moveJoystick.baseY) < moveJoystick.radius + 30 && !moveJoystick.active) {
        mouseActive = true;
        moveJoystick.active = true;
        const vec = getJoystickVector(moveJoystick.baseX, moveJoystick.baseY, moveJoystick.radius, x, y);
        moveJoystick.stickX = vec.stickX;
        moveJoystick.stickY = vec.stickY;
        moveDir.x = vec.normX;
        moveDir.y = vec.normY;
    }
}

function onMouseMove(e) {
    if (!mouseActive) return;
    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    const vec = getJoystickVector(moveJoystick.baseX, moveJoystick.baseY, moveJoystick.radius, x, y);
    moveJoystick.stickX = vec.stickX;
    moveJoystick.stickY = vec.stickY;
    moveDir.x = vec.normX;
    moveDir.y = vec.normY;
}

function onMouseUp(e) {
    if (mouseActive) {
        mouseActive = false;
        moveJoystick.active = false;
        moveJoystick.stickX = moveJoystick.baseX;
        moveJoystick.stickY = moveJoystick.baseY;
        moveDir.x = 0;
        moveDir.y = 0;
    }
}

const keys = { w: false, s: false, a: false, d: false, ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false };
function updateKeyboardMove() {
    let dx = 0, dy = 0;
    if (keys.w || keys.ArrowUp) dy -= 1;
    if (keys.s || keys.ArrowDown) dy += 1;
    if (keys.a || keys.ArrowLeft) dx -= 1;
    if (keys.d || keys.ArrowRight) dx += 1;
    if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len; dy /= len;
        if (!moveJoystick.active) { moveDir.x = dx; moveDir.y = dy; }
    } else if (!moveJoystick.active) { moveDir.x = 0; moveDir.y = 0; }
}
function onKeyDown(e) { if (keys.hasOwnProperty(e.key)) { keys[e.key] = true; updateKeyboardMove(); e.preventDefault(); } }
function onKeyUp(e) { if (keys.hasOwnProperty(e.key)) { keys[e.key] = false; updateKeyboardMove(); e.preventDefault(); } }

function handleVendorTap(e) {
    if (!player.insideBuilding) return;
    
    let clientX, clientY;
    if (e.touches) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = e.clientX;
        clientY = e.clientY;
    }
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const screenX = (clientX - rect.left) * scaleX;
    const screenY = (clientY - rect.top) * scaleY;
    
    const worldX = screenX + cameraX;
    const worldY = screenY + cameraY;
    
    for (let vendor of vendors) {
        const dx = worldX - vendor.x;
        const dy = worldY - vendor.y;
        const dist = Math.hypot(dx, dy);
        if (dist < (vendor.radius || 20) + 10) {
            e.preventDefault();
            e.stopPropagation();
            
            if (window.currentShop && window.currentShop.isOpen) {
                window.currentShop.closeShop();
            }
            
            window.currentShop = new ShopKeeper(player, inventoryManager, vendor.items);
            window.currentShop.openShop();
            return;
        }
    }
}

let groundPattern = null;
function createGroundPattern() {
    const patternCanvas = document.createElement('canvas');
    patternCanvas.width = 64;
    patternCanvas.height = 64;
    const pCtx = patternCanvas.getContext('2d');
    pCtx.fillStyle = '#2a5a2a';
    pCtx.fillRect(0, 0, 64, 64);
    pCtx.fillStyle = '#3c7a3c';
    for (let i = 0; i < 200; i++) pCtx.fillRect(Math.random() * 64, Math.random() * 64, 1, 1);
    pCtx.fillStyle = '#8bc34a';
    for (let i = 0; i < 30; i++) { pCtx.beginPath(); pCtx.arc(Math.random() * 64, Math.random() * 64, 1.5, 0, Math.PI * 2); pCtx.fill(); }
    return ctx.createPattern(patternCanvas, 'repeat');
}

function drawTerrain(cameraX, cameraY, camW, camH) {
    if (!groundPattern) groundPattern = createGroundPattern();
    ctx.save();
    ctx.translate(-cameraX, -cameraY);
    ctx.fillStyle = groundPattern;
    ctx.fillRect(cameraX, cameraY, camW, camH);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, 0, camW, camH);
}

function drawGrid(cameraX, cameraY) {
    const cellSize = 200;
    const startX = Math.max(0, cameraX), endX = Math.min(WORLD_SIZE, cameraX + canvas.width);
    const startY = Math.max(0, cameraY), endY = Math.min(WORLD_SIZE, cameraY + canvas.height);
    const colStart = Math.floor(startX / cellSize), colEnd = Math.ceil(endX / cellSize);
    const rowStart = Math.floor(startY / cellSize), rowEnd = Math.ceil(endY / cellSize);
    ctx.save();
    ctx.translate(-cameraX, -cameraY);
    ctx.strokeStyle = "rgba(100,150,100,0.4)";
    ctx.lineWidth = 1.5;
    for (let c = colStart; c <= colEnd; c++) { let x = c * cellSize; ctx.beginPath(); ctx.moveTo(x, cameraY); ctx.lineTo(x, cameraY + canvas.height); ctx.stroke(); }
    for (let r = rowStart; r <= rowEnd; r++) { let y = r * cellSize; ctx.beginPath(); ctx.moveTo(cameraX, y); ctx.lineTo(cameraX + canvas.width, y); ctx.stroke(); }
    ctx.restore();
}

function drawWizard(screenX, screenY, isMoving) {
    ctx.save();
    ctx.shadowBlur = 8;
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.ellipse(screenX + 2, screenY + 8, 14, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fill();
    let walkPhase = 0;
    if (isMoving) { walkPhase += 0.2; if (walkPhase > Math.PI * 2) walkPhase -= Math.PI * 2; }
    else { walkPhase = Math.sin(Date.now() * 0.004) * 0.3; }
    const legSwing = Math.sin(walkPhase) * 8;
    const bodyBob = Math.abs(Math.sin(walkPhase)) * 2;
    ctx.fillStyle = "#3a2a6a";
    ctx.beginPath();
    ctx.ellipse(screenX, screenY + 4 + bodyBob, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5a3a8a";
    ctx.beginPath();
    ctx.moveTo(screenX - 11, screenY + 2);
    ctx.quadraticCurveTo(screenX, screenY + 15 + bodyBob, screenX + 11, screenY + 2);
    ctx.fill();
    ctx.fillStyle = "#f7d9aa";
    ctx.beginPath();
    ctx.arc(screenX, screenY - 6 + bodyBob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(screenX - 4, screenY - 10 + bodyBob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(screenX + 4, screenY - 10 + bodyBob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(screenX - 4.5, screenY - 10.5 + bodyBob, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(screenX + 3.5, screenY - 10.5 + bodyBob, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a1a3a";
    ctx.beginPath();
    ctx.moveTo(screenX - 13, screenY - 13 + bodyBob);
    ctx.lineTo(screenX, screenY - 32 + bodyBob);
    ctx.lineTo(screenX + 13, screenY - 13 + bodyBob);
    ctx.fill();
    ctx.fillStyle = "#4a2a6a";
    ctx.beginPath();
    ctx.ellipse(screenX, screenY - 13 + bodyBob, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(screenX + 7, screenY - 2 + bodyBob);
    ctx.lineTo(screenX + 14, screenY + 5 + bodyBob);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#2a1a3a";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screenX - 7, screenY - 2 + bodyBob);
    ctx.lineTo(screenX - 14, screenY + 5 + bodyBob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screenX - 5, screenY + 9 + bodyBob);
    ctx.lineTo(screenX - 9 + legSwing * 0.6, screenY + 20 + bodyBob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screenX + 5, screenY + 9 + bodyBob);
    ctx.lineTo(screenX + 9 - legSwing * 0.6, screenY + 20 + bodyBob);
    ctx.stroke();
    ctx.restore();
}

function drawEnemy(ctx, screenX, screenY, enemy) {
    ctx.save();
    ctx.shadowBlur = 6;
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.ellipse(screenX + 2, screenY + 8, 14, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fill();
    const legSwing = Math.sin(Date.now() * 0.008) * 6;
    const bodyBob = Math.abs(Math.sin(Date.now() * 0.008)) * 1.5;
    ctx.fillStyle = enemy.tunicColor;
    ctx.beginPath();
    ctx.ellipse(screenX, screenY + 4 + bodyBob, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enemy.capeColor;
    ctx.beginPath();
    ctx.moveTo(screenX - 11, screenY + 2);
    ctx.quadraticCurveTo(screenX, screenY + 15 + bodyBob, screenX + 11, screenY + 2);
    ctx.fill();
    ctx.fillStyle = enemy.skinColor;
    ctx.beginPath();
    ctx.arc(screenX, screenY - 6 + bodyBob, 11, 0, Math.PI * 2);
    ctx.fill();
    
    if (enemy.headEmoji) {
        ctx.font = "24px monospace";
        ctx.fillStyle = "#000";
        ctx.shadowBlur = 2;
        ctx.fillText(enemy.headEmoji, screenX - 12, screenY - 18 + bodyBob);
        ctx.fillStyle = "#fff";
        ctx.fillText(enemy.headEmoji, screenX - 13, screenY - 19 + bodyBob);
    } else {
        ctx.fillStyle = enemy.eyeColor;
        ctx.beginPath();
        ctx.arc(screenX - 4, screenY - 10 + bodyBob, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(screenX + 4, screenY - 10 + bodyBob, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.arc(screenX - 4.2, screenY - 10.2 + bodyBob, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(screenX + 3.8, screenY - 10.2 + bodyBob, 1, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.fillStyle = enemy.hatColor;
    ctx.beginPath();
    ctx.moveTo(screenX - 13, screenY - 13 + bodyBob);
    ctx.lineTo(screenX, screenY - 32 + bodyBob);
    ctx.lineTo(screenX + 13, screenY - 13 + bodyBob);
    ctx.fill();
    ctx.fillStyle = enemy.hatBandColor;
    ctx.beginPath();
    ctx.ellipse(screenX, screenY - 13 + bodyBob, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(screenX + 7, screenY - 2 + bodyBob);
    ctx.lineTo(screenX + 14, screenY + 5 + bodyBob);
    ctx.lineWidth = 6;
    ctx.strokeStyle = enemy.armColor;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screenX - 7, screenY - 2 + bodyBob);
    ctx.lineTo(screenX - 14, screenY + 5 + bodyBob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screenX - 5, screenY + 9 + bodyBob);
    ctx.lineTo(screenX - 9 + legSwing * 0.6, screenY + 20 + bodyBob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screenX + 5, screenY + 9 + bodyBob);
    ctx.lineTo(screenX + 9 - legSwing * 0.6, screenY + 20 + bodyBob);
    ctx.stroke();
    
    const healthPercent = enemy.health / enemy.maxHealth;
    ctx.fillStyle = "#a22";
    ctx.fillRect(screenX - 20, screenY - 22, 40, 6);
    ctx.fillStyle = "#4f4";
    ctx.fillRect(screenX - 20, screenY - 22, 40 * healthPercent, 5);
    
    ctx.fillStyle = "#ffdd88";
    ctx.font = "bold 10px monospace";
    ctx.shadowBlur = 1;
    ctx.fillText(`Lv.${enemy.level}`, screenX + 22, screenY - 20);
    
    ctx.restore();
}

function drawBoss(ctx, screenX, screenY, boss) {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.beginPath();
    ctx.ellipse(screenX + 4, screenY + 12, 25, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fill();
    const legSwing = Math.sin(Date.now() * 0.006) * 8;
    const bodyBob = Math.abs(Math.sin(Date.now() * 0.006)) * 2;
    ctx.fillStyle = boss.tunicColor;
    ctx.beginPath();
    ctx.ellipse(screenX, screenY + 6 + bodyBob, 22, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = boss.capeColor;
    ctx.beginPath();
    ctx.moveTo(screenX - 18, screenY + 4);
    ctx.quadraticCurveTo(screenX, screenY + 22 + bodyBob, screenX + 18, screenY + 4);
    ctx.fill();
    ctx.fillStyle = boss.skinColor;
    ctx.beginPath();
    ctx.arc(screenX, screenY - 10 + bodyBob, 16, 0, Math.PI * 2);
    ctx.fill();
    
    if (boss.headEmoji) {
        ctx.font = "32px monospace";
        ctx.fillStyle = "#000";
        ctx.fillText(boss.headEmoji, screenX - 16, screenY - 28 + bodyBob);
        ctx.fillStyle = "#fff";
        ctx.fillText(boss.headEmoji, screenX - 17, screenY - 29 + bodyBob);
    } else {
        ctx.fillStyle = boss.eyeColor;
        ctx.beginPath();
        ctx.arc(screenX - 6, screenY - 15 + bodyBob, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(screenX + 6, screenY - 15 + bodyBob, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.arc(screenX - 6.5, screenY - 15.5 + bodyBob, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(screenX + 5.5, screenY - 15.5 + bodyBob, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.fillStyle = boss.hatColor;
    ctx.beginPath();
    ctx.moveTo(screenX - 20, screenY - 20 + bodyBob);
    ctx.lineTo(screenX, screenY - 48 + bodyBob);
    ctx.lineTo(screenX + 20, screenY - 20 + bodyBob);
    ctx.fill();
    ctx.fillStyle = boss.hatBandColor;
    ctx.beginPath();
    ctx.ellipse(screenX, screenY - 20 + bodyBob, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(screenX + 12, screenY - 4 + bodyBob);
    ctx.lineTo(screenX + 24, screenY + 8 + bodyBob);
    ctx.lineWidth = 8;
    ctx.strokeStyle = boss.armColor;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screenX - 12, screenY - 4 + bodyBob);
    ctx.lineTo(screenX - 24, screenY + 8 + bodyBob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screenX - 8, screenY + 14 + bodyBob);
    ctx.lineTo(screenX - 14 + legSwing, screenY + 30 + bodyBob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screenX + 8, screenY + 14 + bodyBob);
    ctx.lineTo(screenX + 14 - legSwing, screenY + 30 + bodyBob);
    ctx.stroke();
    
    const healthPercent = boss.health / boss.maxHealth;
    ctx.fillStyle = "#a22";
    ctx.fillRect(screenX - 35, screenY - 32, 70, 8);
    ctx.fillStyle = "#f44";
    ctx.fillRect(screenX - 35, screenY - 32, 70 * healthPercent, 7);
    
    ctx.fillStyle = "#ffdd88";
    ctx.font = "bold 12px monospace";
    ctx.fillText(`Lv.${boss.level} JEFE`, screenX + 38, screenY - 28);
    
    ctx.restore();
}

function drawGuardian(screenX, screenY) {
    ctx.fillStyle = "#c0c0c0";
    ctx.beginPath();
    ctx.ellipse(screenX, screenY, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffaa44";
    ctx.beginPath();
    ctx.arc(screenX, screenY - 8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(screenX - 3, screenY - 10, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(screenX + 3, screenY - 10, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(screenX + 12, screenY - 5);
    ctx.lineTo(screenX + 22, screenY - 15);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ddd";
    ctx.stroke();
}

function drawVendor(screenX, screenY) {
    ctx.fillStyle = "#8b5a2b";
    ctx.beginPath();
    ctx.ellipse(screenX, screenY, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f7d9aa";
    ctx.beginPath();
    ctx.arc(screenX, screenY - 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(screenX - 3, screenY - 11, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(screenX + 3, screenY - 11, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffaa66";
    ctx.font = "bold 20px monospace";
    ctx.fillText("🛒", screenX - 8, screenY - 18);
}

function drawJoystick() {
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(moveJoystick.baseX, moveJoystick.baseY, moveJoystick.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#22223b";
    ctx.fill();
    ctx.strokeStyle = "#aaa";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(moveJoystick.stickX, moveJoystick.stickY, 22, 0, Math.PI * 2);
    ctx.fillStyle = "#8a8ad8";
    ctx.fill();
    ctx.globalAlpha = 1;
}

function drawPowerEffects(cameraX, cameraY) {
    const effects = window.getPowerEffects();
    if (effects.explosionMark && effects.explosionMark.active) {
        const markX = effects.explosionMark.x - cameraX;
        const markY = effects.explosionMark.y - cameraY;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(markX, markY, 35, 0, Math.PI * 2);
        ctx.fillStyle = "#ff4400";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(markX, markY, 25, 0, Math.PI * 2);
        ctx.fillStyle = "#ff8800";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(markX, markY, 15, 0, Math.PI * 2);
        ctx.fillStyle = "#ffcc00";
        ctx.fill();
        ctx.globalAlpha = 1;
    }
    if (effects.fireballEffect && effects.fireballEffect.active) {
        const fx = effects.fireballEffect.x - cameraX;
        const fy = effects.fireballEffect.y - cameraY;
        ctx.globalAlpha = 0.9;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(fx + (Math.random() - 0.5) * 20, fy + (Math.random() - 0.5) * 20, 20, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, ${100 - i * 30}, 0, ${0.6 - i * 0.2})`;
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
    if (effects.chainEffect && effects.chainEffect.active && effects.chainEffect.positions) {
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 4;
        for (let i = 0; i < effects.chainEffect.positions.length - 1; i++) {
            const p1 = effects.chainEffect.positions[i];
            const p2 = effects.chainEffect.positions[i + 1];
            const x1 = p1.x - cameraX;
            const y1 = p1.y - cameraY;
            const x2 = p2.x - cameraX;
            const y2 = p2.y - cameraY;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = "#44aaff";
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x2, y2, 8, 0, Math.PI * 2);
            ctx.fillStyle = "#88ccff";
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
    if (effects.meteorEffect && effects.meteorEffect.active) {
        const mx = effects.meteorEffect.x - cameraX;
        const my = effects.meteorEffect.y - cameraY;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(mx, my, 50, 0, Math.PI * 2);
        ctx.fillStyle = "#ff4400";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(mx, my, 35, 0, Math.PI * 2);
        ctx.fillStyle = "#ff8800";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(mx, my, 20, 0, Math.PI * 2);
        ctx.fillStyle = "#ffff88";
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

let cameraX = 0, cameraY = 0;
function updateCamera() {
    const w = canvas.width, h = canvas.height;
    cameraX = player.x - w / 2;
    cameraY = player.y - h / 2;
    cameraX = Math.min(Math.max(cameraX, 0), WORLD_SIZE - w);
    cameraY = Math.min(Math.max(cameraY, 0), WORLD_SIZE - h);
}

function gameLoop(nowMs) {
    requestAnimationFrame(gameLoop);
    const now = nowMs / 1000;
    let delta = Math.min(0.033, now - lastTimestamp);
    if (lastTimestamp === 0 || delta <= 0) delta = 0.016;
    lastTimestamp = now;

    if (moveDir.x !== 0 || moveDir.y !== 0) {
        const dx = moveDir.x * player.speed * delta;
        const dy = moveDir.y * player.speed * delta;
        player.move(dx, dy, buildings);
        const actualSpeed = Math.hypot(moveDir.x * player.speed, moveDir.y * player.speed);
        player.currentSpeed = actualSpeed;
    } else {
        player.currentSpeed = 0;
    }
    player.updateManaRegen(delta, now);
    updateSpeedDisplay(player.currentSpeed);
    updateIceShield(delta, player);

    if (!player.insideBuilding) {
        for (let spawner of caveSpawners) spawner.update(delta, now, player, buildings, false);
        guardiansManager.update(caveSpawners, delta, buildings, player);
    } else {
        const isDangerCave = (player.insideBuilding.name === "Cueva de los peligros");
        for (let spawner of caveSpawners) spawner.update(delta, now, player, buildings, isDangerCave);
        guardiansManager.update(caveSpawners, delta, buildings, player);
    }

    if (!justTeleported) {
        for (let b of buildings) {
            if (b.atDoor(player.x, player.y)) {
                if (!player.insideBuilding) {
                    player.insideBuilding = b;
                    player.x = b.interiorX;
                    player.y = b.interiorY;
                    player.boundXMin = b.x;
                    player.boundXMax = b.x + b.w;
                    player.boundYMin = b.y;
                    player.boundYMax = b.y + b.h;
                    vendors = b.vendors || [];
                    justTeleported = true;
                    setTimeout(() => { justTeleported = false; }, 300);
                } else if (player.insideBuilding === b) {
                    player.insideBuilding = null;
                    player.x = b.doorX;
                    player.y = b.doorY - 40;
                    player.boundXMin = 0;
                    player.boundXMax = WORLD_SIZE;
                    player.boundYMin = 0;
                    player.boundYMax = WORLD_SIZE;
                    vendors = [];
                    if (window.currentShop && window.currentShop.isOpen) window.currentShop.closeShop();
                    justTeleported = true;
                    setTimeout(() => { justTeleported = false; }, 300);
                }
                break;
            }
        }
    }

    if (window.updatePowersCooldown) window.updatePowersCooldown(delta);
    if (window.updatePowersUI) window.updatePowersUI();
    updateCamera();
    updateCoords(player.x, player.y);
    updateUI(player);

    drawTerrain(cameraX, cameraY, canvas.width, canvas.height);
    drawGrid(cameraX, cameraY);
    if (player.insideBuilding) {
        player.insideBuilding.draw(ctx, cameraX, cameraY, true);
    } else {
        for (let b of buildings) b.draw(ctx, cameraX, cameraY, false);
    }
    guardiansManager.draw(ctx, cameraX, cameraY, drawGuardian);
    for (let spawner of caveSpawners) spawner.draw(ctx, cameraX, cameraY, drawEnemy, drawBoss);
    for (let vendor of vendors) drawVendor(vendor.x - cameraX, vendor.y - cameraY);
    drawWizard(player.x - cameraX, player.y - cameraY, moveDir.x !== 0 || moveDir.y !== 0);
    drawPowerEffects(cameraX, cameraY);
    drawJoystick();

    if (player.floatingNotification && player.floatingNotification.timer > 0) {
        const screenX = player.x - cameraX;
        const screenY = player.y - cameraY - 40;
        ctx.font = "bold 14px monospace";
        ctx.fillStyle = "#ffdd99";
        ctx.shadowBlur = 0;
        ctx.fillText(player.floatingNotification.text, screenX - 50, screenY);
        player.floatingNotification.timer -= delta;
        if (player.floatingNotification.timer <= 0) player.floatingNotification = null;
    }
    if (window.floatingTexts) {
        for (let i = 0; i < window.floatingTexts.length; i++) {
            const t = window.floatingTexts[i];
            const screenX = t.x - cameraX;
            const screenY = t.y - cameraY - (0.8 - t.timer) * 20;
            ctx.font = "bold 14px monospace";
            ctx.fillStyle = t.color;
            const textWidth = ctx.measureText(t.text).width;
            ctx.fillText(t.text, screenX - textWidth / 2, screenY);
            t.timer -= delta;
            if (t.timer <= 0) {
                window.floatingTexts.splice(i, 1);
                i--;
            }
        }
    }
}

function resizeCanvasAndJoystick() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    updateJoystickBasePos();
}

window.onload = () => {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    player = new Player(WORLD_SIZE / 2 + 350, WORLD_SIZE / 2 + 250);
    buildings = initBuildings();

    const house = buildings.find(b => b.name === "Casa");
    if (house) {
        const foodItems = vendorInventories.foodVendor.items
            .map(id => itemsDB[id])
            .filter(item => item !== undefined);
        const gearItems = vendorInventories.gearVendor.items
            .map(id => itemsDB[id])
            .filter(item => item !== undefined);
        
        house.vendors = [
            new Vendor(house.interiorX + 40, house.interiorY + 40, 20, foodItems),
            new Vendor(house.interiorX + 100, house.interiorY + 60, 20, gearItems)
        ];
    }
    
    // Crear spawners para las cuevas con enemigos
    const dangerCave = buildings.find(b => b.name === "Cueva de los peligros");
    if (dangerCave) {
        dangerCave.vendors = [];
        const spawner = new CaveSpawner(dangerCave.x + dangerCave.w / 2, dangerCave.y + dangerCave.h / 2, 180, null, "boss");
        spawner.initFixedEnemies(dangerCave);
        caveSpawners.push(spawner);
    }

    const goblinCave = buildings.find(b => b.name === "Cueva Goblin");
    if (goblinCave) {
        goblinCave.vendors = [];
        const spawner = new CaveSpawner(goblinCave.x + goblinCave.w / 2, goblinCave.y + goblinCave.h / 2, 100, "👺", "goblin");
        spawner.initFixedEnemies(goblinCave);
        caveSpawners.push(spawner);
    }

    const orcCave = buildings.find(b => b.name === "Cueva Orco");
    if (orcCave) {
        orcCave.vendors = [];
        const spawner = new CaveSpawner(orcCave.x + orcCave.w / 2, orcCave.y + orcCave.h / 2, 110, "👹", "orc");
        spawner.initFixedEnemies(orcCave);
        caveSpawners.push(spawner);
    }
    
    const oldCave = buildings.find(b => b.name === "Cueva antigua");
    if (oldCave) {
        const potionItems = vendorInventories.potionVendor.items
            .map(id => itemsDB[id])
            .filter(item => item !== undefined);
        oldCave.vendors = [new Vendor(oldCave.interiorX + 40, oldCave.interiorY + 40, 20, potionItems)];
    }

    // Pasar la lista de edificios a los spawners para colisiones
    for (let spawner of caveSpawners) {
        spawner.setBuildings(buildings);
    }

    guardiansManager = new GuardiansManager(buildings);
    inventoryManager = new InventoryManager(player);
    knowledgeBookManager = new KnowledgeBookManager();
    initPowerButtons(player, caveSpawners);
    updatePowerStatsFromBook();
    checkPowerUnlocks(player.level);
    if (window.updatePowerButtonsVisibility) window.updatePowerButtonsVisibility(player.level);

    // Inicializar minimapa
    initMinimap();
    
    // Botón del mapa
    const mapButton = document.getElementById('mapButton');
    if (mapButton) {
        mapButton.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            openMinimap();
        });
        mapButton.addEventListener('touchstart', (e) => {
            e.stopPropagation();
            e.preventDefault();
            openMinimap();
        }, { passive: false });
    }

    // Botón del libro
    const bookButton = document.getElementById('bookButton');
    if (bookButton) {
        bookButton.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            knowledgeBookManager.open();
        });
        bookButton.addEventListener('touchstart', (e) => {
            e.stopPropagation();
            e.preventDefault();
            knowledgeBookManager.open();
        }, { passive: false });
    }

    window.player = player;
    window.inventoryManager = inventoryManager;
    window.knowledgeBookManager = knowledgeBookManager;
    window.guardiansManager = guardiansManager;
    window.updatePowerStatsCallback = updatePowerStatsFromBook;

    canvas.addEventListener('touchstart', (e) => {
        if (e.target.closest('.power-btn') || 
            e.target.closest('.bag-button') || 
            e.target.closest('.modal') ||
            e.target.closest('#bookButton') ||
            e.target.closest('#mapButton')) {
            return;
        }
        handleVendorTap(e);
    }, { passive: false });
    
    canvas.addEventListener('mousedown', (e) => {
        if (e.target.closest('.power-btn') || 
            e.target.closest('.bag-button') || 
            e.target.closest('.modal') ||
            e.target.closest('#bookButton') ||
            e.target.closest('#mapButton')) {
            return;
        }
        handleVendorTap(e);
    });

    resizeCanvasAndJoystick();
    window.addEventListener('resize', resizeCanvasAndJoystick);
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchEnd);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    requestAnimationFrame(gameLoop);
};