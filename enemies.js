// enemies.js - Archivo completo con la clase CaveSpawner
import { WORLD_SIZE, PLAYER_RADIUS } from './main.js';
import { addFloatingText } from './ui.js';

export const ENEMY_RADIUS = 18;
export const BOSS_RADIUS = 40;
const BASE_ENEMY_SPEED = 100;
const BASE_ENEMY_DAMAGE = 15;
const BASE_ENEMY_HEALTH = 100;
const BOSS_BASE_HEALTH = 500;
const BOSS_BASE_DAMAGE = 30;
const BOSS_BASE_SPEED = 60;
const AGGRO_RANGE = 450;
const ATTACK_DISTANCE = 25;
const SEPARATION_RADIUS = 25;

// Estadísticas base de enemigos (centralizadas)
export const ENEMY_STATS = {
    goblin: { health: 80, damage: 12, speed: 110, xp: 20, emoji: "👺" },
    orc: { health: 150, damage: 20, speed: 85, xp: 35, emoji: "👹" },
    darkMage: { health: 100, damage: 25, speed: 95, xp: 40, emoji: "🧙" },
    skeleton: { health: 90, damage: 15, speed: 100, xp: 25, emoji: "💀" },
    wolf: { health: 70, damage: 18, speed: 130, xp: 22, emoji: "🐺" },
    boss: { health: 500, damage: 30, speed: 60, xp: 300, emoji: "👑" }
};

export function getEnemyStatsByType(type, level, isBoss = false) {
    const baseStats = ENEMY_STATS[type] || ENEMY_STATS.goblin;
    const multiplier = 1 + (level - 1) * 0.05;
    return {
        health: Math.floor(baseStats.health * multiplier),
        maxHealth: Math.floor(baseStats.health * multiplier),
        damage: Math.floor(baseStats.damage * multiplier),
        speed: Math.floor(baseStats.speed * multiplier),
        xp: Math.floor(baseStats.xp * multiplier),
        emoji: baseStats.emoji
    };
}

function generateRandomEnemyStyle(emoji = null) {
    const tunicColors = ["#8B0000", "#006400", "#4B0082", "#DAA520", "#2F4F4F"];
    const capeColors = ["#800020", "#2E8B57", "#9400D3", "#B8860B", "#556B2F"];
    const skinColors = ["#FFE0BD", "#D2B48C", "#F5DEB3", "#FFDAB9", "#E6C280"];
    const eyeColors = ["#FFFFFF", "#FFFF00", "#00FF00", "#FF4500", "#ADD8E6"];
    const hatColors = ["#4A2E2E", "#2E4A2E", "#2E2E4A", "#8B4513", "#A0522D"];
    const hatBandColors = ["#FFD700", "#C0C0C0", "#CD7F32", "#FF69B4", "#00CED1"];
    const armColors = ["#5D3A1A", "#3A5D1A", "#1A3A5D", "#7D3A1A", "#1A5D3A"];
    return {
        tunicColor: tunicColors[Math.floor(Math.random() * tunicColors.length)],
        capeColor: capeColors[Math.floor(Math.random() * capeColors.length)],
        skinColor: skinColors[Math.floor(Math.random() * skinColors.length)],
        eyeColor: eyeColors[Math.floor(Math.random() * eyeColors.length)],
        hatColor: hatColors[Math.floor(Math.random() * hatColors.length)],
        hatBandColor: hatBandColors[Math.floor(Math.random() * hatBandColors.length)],
        armColor: armColors[Math.floor(Math.random() * armColors.length)],
        headEmoji: emoji
    };
}

function getEnemyStatsForLevel(level, isBoss = false, enemyType = "goblin") {
    return getEnemyStatsByType(enemyType, level, isBoss);
}

function applySeparation(entities, minDistance) {
    for (let i = 0; i < entities.length; i++) {
        for (let j = i + 1; j < entities.length; j++) {
            const dx = entities[i].x - entities[j].x;
            const dy = entities[i].y - entities[j].y;
            const dist = Math.hypot(dx, dy);
            if (dist < minDistance && dist > 0.01) {
                const overlap = minDistance - dist;
                const angle = Math.atan2(dy, dx);
                const moveX = Math.cos(angle) * overlap * 0.5;
                const moveY = Math.sin(angle) * overlap * 0.5;
                entities[i].x += moveX;
                entities[i].y += moveY;
                entities[j].x -= moveX;
                entities[j].y -= moveY;
            }
        }
    }
}

function isPositionFree(x, y, radius, buildingsList, excludeBuilding = null) {
    for (let b of buildingsList) {
        if (excludeBuilding === b) continue;
        if (b.collides(x, y, radius)) {
            return false;
        }
    }
    return true;
}

function findFreePosition(centerX, centerY, radius, buildingsList, searchRadius = 150, excludeBuilding = null) {
    if (isPositionFree(centerX, centerY, radius, buildingsList, excludeBuilding)) {
        return { x: centerX, y: centerY };
    }
    
    for (let angle = 0; angle < Math.PI * 2; angle += 0.5) {
        for (let r = 30; r <= searchRadius; r += 20) {
            const x = centerX + Math.cos(angle) * r;
            const y = centerY + Math.sin(angle) * r;
            if (x > radius && x < WORLD_SIZE - radius && y > radius && y < WORLD_SIZE - radius) {
                if (isPositionFree(x, y, radius, buildingsList, excludeBuilding)) {
                    return { x, y };
                }
            }
        }
    }
    return { x: centerX, y: centerY };
}

export class CaveSpawner {
    constructor(cx, cy, radius = 200, enemyEmoji = null, enemyType = "goblin") {
        this.cx = cx;
        this.cy = cy;
        this.radius = radius;
        this.enemyEmoji = enemyEmoji;
        this.enemyType = enemyType;
        this.enemies = [];
        this.outsideEnemies = [];
        this.boss = null;
        this.lastSpawn = 0;
        this.spawnInterval = 8;
        this.maxOutsideEnemies = 6;
        this.buildingsList = [];
    }

    setBuildings(buildings) {
        this.buildingsList = buildings;
    }

    initFixedEnemies(building) {
        this.enemies = [];
        const emoji = this.enemyEmoji;
        const enemyType = this.enemyType;
        
        for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 50 + Math.random() * (this.radius - 80);
            const x = this.cx + Math.cos(angle) * dist;
            const y = this.cy + Math.sin(angle) * dist;
            const style = generateRandomEnemyStyle(emoji);
            const level = Math.floor(Math.random() * 5) + 1;
            const stats = getEnemyStatsForLevel(level, false, enemyType);
            this.enemies.push({
                x, y, radius: ENEMY_RADIUS,
                health: stats.health, maxHealth: stats.maxHealth,
                speed: stats.speed, damage: stats.damage,
                homeX: x, homeY: y, level: level,
                xpValue: stats.xp,
                headEmoji: emoji,
                ...style, aggro: false
            });
        }
        
        const bossX = building.x + building.w - 80;
        const bossY = building.y + building.h / 2;
        const bossStats = getEnemyStatsForLevel(10, true, "boss");
        this.boss = {
            x: bossX, y: bossY, radius: BOSS_RADIUS,
            health: bossStats.health, maxHealth: bossStats.maxHealth,
            speed: bossStats.speed, damage: bossStats.damage,
            homeX: bossX, homeY: bossY, level: 10,
            xpValue: bossStats.xp,
            headEmoji: "👑",
            tunicColor: "#4a0e0e", capeColor: "#2a0a0a", skinColor: "#8b5a2b",
            eyeColor: "#ff0000", hatColor: "#000000", hatBandColor: "#aa0000", armColor: "#6a1a1a",
            aggro: false, isBoss: true
        };
        
        for (let i = 0; i < this.maxOutsideEnemies; i++) {
            this.spawnOutsideEnemy();
        }
    }
    
    spawnOutsideEnemy() {
        let pos = findFreePosition(this.cx, this.cy, ENEMY_RADIUS, this.buildingsList, 200);
        const style = generateRandomEnemyStyle(this.enemyEmoji);
        const level = Math.floor(Math.random() * 3) + 1;
        const stats = getEnemyStatsForLevel(level, false, this.enemyType);
        this.outsideEnemies.push({
            x: pos.x, y: pos.y, radius: ENEMY_RADIUS,
            health: stats.health, maxHealth: stats.maxHealth,
            speed: stats.speed, damage: stats.damage,
            homeX: pos.x, homeY: pos.y, level: level,
            xpValue: stats.xp,
            headEmoji: this.enemyEmoji,
            ...style, aggro: false, isOutside: true
        });
    }

    update(deltaSec, nowSec, player, buildingsList, isInsideCave) {
        this.buildingsList = buildingsList;
        
        // Determinar si el jugador está dentro de un edificio amistoso (con guardianes)
        const isInFriendlyBuilding = player.insideBuilding && player.insideBuilding.hasGuardians === true;
        
        if (isInsideCave) {
            // Actualizar enemigos dentro de la cueva (SIEMPRE atacan al jugador)
            for (let i = 0; i < this.enemies.length; i++) {
                const e = this.enemies[i];
                this.updateEnemy(e, deltaSec, player, buildingsList, true, player.insideBuilding);
                if (e.health <= 0) {
                    const xpGain = e.xpValue || (25 + Math.floor(e.level * 2));
                    player.gainXP(xpGain);
                    this.enemies.splice(i, 1);
                    i--;
                    addFloatingText(e.x, e.y, `+${xpGain} XP`, "#ffaa66");
                }
            }
            if (this.boss && this.boss.health > 0) {
                this.updateEnemy(this.boss, deltaSec, player, buildingsList, true, player.insideBuilding);
                if (this.boss.health <= 0) {
                    player.gainXP(this.boss.xpValue || 300);
                    addFloatingText(this.boss.x, this.boss.y, "¡JEFE DERROTADO!", "#ffaa44");
                    this.boss = null;
                }
            }
            if (this.enemies.length > 0) {
                applySeparation(this.enemies, SEPARATION_RADIUS);
            }
        }
        
        // Actualizar enemigos fuera de la cueva (solo si el jugador NO está en edificio amistoso)
        if (!isInsideCave && !isInFriendlyBuilding) {
            for (let i = 0; i < this.outsideEnemies.length; i++) {
                const e = this.outsideEnemies[i];
                this.updateEnemy(e, deltaSec, player, buildingsList, false, null);
                if (e.health <= 0) {
                    const xpGain = e.xpValue || (15 + Math.floor(e.level * 1.5));
                    player.gainXP(xpGain);
                    this.outsideEnemies.splice(i, 1);
                    i--;
                    addFloatingText(e.x, e.y, `+${xpGain} XP`, "#ffaa66");
                }
            }
            if (this.outsideEnemies.length > 0) {
                applySeparation(this.outsideEnemies, SEPARATION_RADIUS);
            }
            
            if (this.outsideEnemies.length < this.maxOutsideEnemies && (nowSec - this.lastSpawn) >= this.spawnInterval) {
                this.lastSpawn = nowSec;
                this.spawnOutsideEnemy();
            }
        } else if (!isInsideCave && isInFriendlyBuilding) {
            // Si el jugador está en edificio amistoso, los enemigos se retiran a su posición inicial
            for (let i = 0; i < this.outsideEnemies.length; i++) {
                const e = this.outsideEnemies[i];
                this.retreatEnemy(e, deltaSec, buildingsList);
            }
        }
    }
    
    // Nueva función para que los enemigos se retiren a su posición inicial
    retreatEnemy(e, deltaSec, buildingsList) {
        const dxHome = e.homeX - e.x;
        const dyHome = e.homeY - e.y;
        const distHome = Math.hypot(dxHome, dyHome);
        
        if (distHome > 5) {
            let len = Math.hypot(dxHome, dyHome);
            let moveX = 0, moveY = 0;
            if (len > 0.01) {
                moveX = (dxHome / len) * e.speed;
                moveY = (dyHome / len) * e.speed;
            }
            
            let newX = e.x + moveX * deltaSec;
            let newY = e.y + moveY * deltaSec;
            
            // Verificar colisiones
            let collideX = false;
            for (let b of buildingsList) {
                if (b.collides(newX, e.y, e.radius)) {
                    collideX = true;
                    break;
                }
            }
            if (!collideX) {
                e.x = newX;
            }
            
            let collideY = false;
            for (let b of buildingsList) {
                if (b.collides(e.x, newY, e.radius)) {
                    collideY = true;
                    break;
                }
            }
            if (!collideY) {
                e.y = newY;
            }
        }
        
        e.x = Math.min(Math.max(e.x, e.radius), WORLD_SIZE - e.radius);
        e.y = Math.min(Math.max(e.y, e.radius), WORLD_SIZE - e.radius);
        e.aggro = false;
    }

    updateEnemy(e, deltaSec, player, buildingsList, isInsideCave, currentBuilding) {
        if (e.health > e.maxHealth) e.health = e.maxHealth;
        if (e.health < 0) e.health = 0;
        
        const dxToPlayer = player.x - e.x;
        const dyToPlayer = player.y - e.y;
        const distToPlayer = Math.hypot(dxToPlayer, dyToPlayer);
        
        let moveX = 0, moveY = 0;
        
        // Dentro de la cueva: SIEMPRE perseguir al jugador
        // Fuera de la cueva: perseguir solo si está en rango
        let shouldAggro = false;
        if (isInsideCave) {
            shouldAggro = true;
        } else {
            shouldAggro = (distToPlayer < AGGRO_RANGE);
        }
        
        if (shouldAggro) {
            e.aggro = true;
            if (distToPlayer > ATTACK_DISTANCE) {
                let len = Math.hypot(dxToPlayer, dyToPlayer);
                if (len > 0.01) {
                    moveX = (dxToPlayer / len) * e.speed;
                    moveY = (dyToPlayer / len) * e.speed;
                }
            }
        } else if (e.aggro) {
            const dxHome = e.homeX - e.x;
            const dyHome = e.homeY - e.y;
            const distHome = Math.hypot(dxHome, dyHome);
            if (distHome > 5) {
                let len = Math.hypot(dxHome, dyHome);
                if (len > 0.01) {
                    moveX = (dxHome / len) * e.speed;
                    moveY = (dyHome / len) * e.speed;
                }
            } else {
                e.aggro = false;
            }
        } else {
            if (!e.wanderTarget || Math.hypot(e.x - e.wanderTarget.x, e.y - e.wanderTarget.y) < 20) {
                const angle = Math.random() * Math.PI * 2;
                const rad = 40 + Math.random() * 80;
                e.wanderTarget = { x: e.homeX + Math.cos(angle) * rad, y: e.homeY + Math.sin(angle) * rad };
            }
            let dx = e.wanderTarget.x - e.x;
            let dy = e.wanderTarget.y - e.y;
            let len = Math.hypot(dx, dy);
            if (len > 0.01) {
                moveX = (dx / len) * e.speed * 0.5;
                moveY = (dy / len) * e.speed * 0.5;
            }
        }
        
        if (moveX === 0 && moveY === 0) return;
        
        let newX = e.x + moveX * deltaSec;
        let newY = e.y + moveY * deltaSec;
        
        if (!isInsideCave) {
            let collideX = false;
            for (let b of buildingsList) {
                if (currentBuilding === b) continue;
                if (b.collides(newX, e.y, e.radius)) {
                    collideX = true;
                    break;
                }
            }
            if (!collideX) {
                e.x = newX;
            }
            
            let collideY = false;
            for (let b of buildingsList) {
                if (currentBuilding === b) continue;
                if (b.collides(e.x, newY, e.radius)) {
                    collideY = true;
                    break;
                }
            }
            if (!collideY) {
                e.y = newY;
            }
            
            if (collideX && collideY) {
                let halfX = e.x + moveX * deltaSec * 0.5;
                let halfY = e.y + moveY * deltaSec * 0.5;
                let canHalf = true;
                for (let b of buildingsList) {
                    if (currentBuilding === b) continue;
                    if (b.collides(halfX, halfY, e.radius)) {
                        canHalf = false;
                        break;
                    }
                }
                if (canHalf) {
                    e.x = halfX;
                    e.y = halfY;
                }
            }
            
            let stillColliding = false;
            for (let b of buildingsList) {
                if (currentBuilding === b) continue;
                if (b.collides(e.x, e.y, e.radius)) {
                    stillColliding = true;
                    break;
                }
            }
            
            if (stillColliding) {
                for (let b of buildingsList) {
                    if (currentBuilding === b) continue;
                    if (b.collides(e.x, e.y, e.radius)) {
                        const left = b.x;
                        const right = b.x + b.w;
                        const top = b.y;
                        const bottom = b.y + b.h;
                        
                        const distToLeft = Math.abs(e.x - left);
                        const distToRight = Math.abs(e.x - right);
                        const distToTop = Math.abs(e.y - top);
                        const distToBottom = Math.abs(e.y - bottom);
                        
                        const minDist = Math.min(distToLeft, distToRight, distToTop, distToBottom);
                        
                        if (minDist === distToLeft) e.x = left - e.radius - 1;
                        else if (minDist === distToRight) e.x = right + e.radius + 1;
                        else if (minDist === distToTop) e.y = top - e.radius - 1;
                        else if (minDist === distToBottom) e.y = bottom + e.radius + 1;
                        break;
                    }
                }
            }
        } else {
            if (currentBuilding) {
                e.x = Math.min(Math.max(newX, currentBuilding.x + e.radius), currentBuilding.x + currentBuilding.w - e.radius);
                e.y = Math.min(Math.max(newY, currentBuilding.y + e.radius), currentBuilding.y + currentBuilding.h - e.radius);
            } else {
                e.x = newX;
                e.y = newY;
            }
        }
        
        e.x = Math.min(Math.max(e.x, e.radius), WORLD_SIZE - e.radius);
        e.y = Math.min(Math.max(e.y, e.radius), WORLD_SIZE - e.radius);
        
        const playerRadius = e.isBoss ? BOSS_RADIUS : ENEMY_RADIUS;
        const distToPlayerNow = Math.hypot(e.x - player.x, e.y - player.y);
        if (distToPlayerNow < playerRadius + PLAYER_RADIUS && player.invincibleFrames <= 0 && player.health > 0) {
            player.takeDamage(e.damage);
        }
    }

    draw(ctx, cameraX, cameraY, drawEnemyFn, drawBossFn) {
        for (let e of this.enemies) {
            drawEnemyFn(ctx, e.x - cameraX, e.y - cameraY, e);
        }
        for (let e of this.outsideEnemies) {
            drawEnemyFn(ctx, e.x - cameraX, e.y - cameraY, e);
        }
        if (this.boss && this.boss.health > 0) {
            drawBossFn(ctx, this.boss.x - cameraX, this.boss.y - cameraY, this.boss);
        }
    }
    
    getAllEnemies() {
        const all = [...this.enemies, ...this.outsideEnemies];
        if (this.boss && this.boss.health > 0) all.push(this.boss);
        return all;
    }
}