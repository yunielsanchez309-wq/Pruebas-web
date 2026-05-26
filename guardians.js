import { addFloatingText } from './ui.js';

const GUARDIAN_ATTACK_DISTANCE = 25;
const GUARDIAN_DAMAGE = 90;
const GUARDIAN_SEPARATION = 30;

function applyGuardianSeparation(guardians, minDistance) {
    for (let i = 0; i < guardians.length; i++) {
        for (let j = i + 1; j < guardians.length; j++) {
            const dx = guardians[i].x - guardians[j].x;
            const dy = guardians[i].y - guardians[j].y;
            const dist = Math.hypot(dx, dy);
            if (dist < minDistance && dist > 0.01) {
                const overlap = minDistance - dist;
                const angle = Math.atan2(dy, dx);
                const moveX = Math.cos(angle) * overlap * 0.5;
                const moveY = Math.sin(angle) * overlap * 0.5;
                guardians[i].x += moveX;
                guardians[i].y += moveY;
                guardians[j].x -= moveX;
                guardians[j].y -= moveY;
            }
        }
    }
}

function checkGuardianCollisionWithBuildings(guardian, buildingsList, player) {
    for (let b of buildingsList) {
        if (player.insideBuilding === b) continue;
        if (b.collides(guardian.x, guardian.y, guardian.radius)) {
            return true;
        }
    }
    return false;
}

export class GuardiansManager {
    constructor(buildings) {
        this.guardians = [];
        this.buildings = buildings;
        // Solo crear guardianes para edificios que tengan hasGuardians = true
        for (let b of buildings) {
            if (b.hasGuardians === false) continue;
            for (let i = 0; i < 2; i++) {
                this.guardians.push({
                    x: b.doorX + (i === 0 ? -25 : 25),
                    y: b.doorY - 15,
                    homeX: b.doorX + (i === 0 ? -25 : 25),
                    homeY: b.doorY - 15,
                    radius: 16,
                    attackRange: 90,
                    damage: GUARDIAN_DAMAGE,
                    attackCooldown: 0,
                    returning: false,
                    buildingRef: b
                });
            }
        }
    }

    update(caveSpawners, deltaSec, buildingsList, player) {
        // Si el jugador está dentro de un edificio enemigo (cueva), los guardianes no atacan
        const isInEnemyCave = player.insideBuilding && player.insideBuilding.hasGuardians === false;
        
        for (let g of this.guardians) {
            if (g.attackCooldown > 0) g.attackCooldown -= deltaSec;

            let targetEnemy = null;
            let minDist = Infinity;
            
            // Solo buscar enemigos si el jugador no está dentro de una cueva enemiga
            if (!isInEnemyCave) {
                for (let spawner of caveSpawners) {
                    for (let e of spawner.enemies) {
                        const d = Math.hypot(g.x - e.x, g.y - e.y);
                        if (d < g.attackRange && d < minDist) {
                            minDist = d;
                            targetEnemy = e;
                        }
                    }
                    for (let e of spawner.outsideEnemies) {
                        const d = Math.hypot(g.x - e.x, g.y - e.y);
                        if (d < g.attackRange && d < minDist) {
                            minDist = d;
                            targetEnemy = e;
                        }
                    }
                    if (spawner.boss && spawner.boss.health > 0) {
                        const d = Math.hypot(g.x - spawner.boss.x, g.y - spawner.boss.y);
                        if (d < g.attackRange && d < minDist) {
                            minDist = d;
                            targetEnemy = spawner.boss;
                        }
                    }
                }
            }

            let moveX = 0, moveY = 0;
            
            if (targetEnemy) {
                const distToTarget = Math.hypot(g.x - targetEnemy.x, g.y - targetEnemy.y);
                if (distToTarget > GUARDIAN_ATTACK_DISTANCE) {
                    let dx = targetEnemy.x - g.x;
                    let dy = targetEnemy.y - g.y;
                    let len = Math.hypot(dx, dy);
                    if (len > 0.01) {
                        moveX = (dx / len) * 250;
                        moveY = (dy / len) * 250;
                    }
                }
                
                g.x += moveX * deltaSec;
                g.y += moveY * deltaSec;
                
                if (checkGuardianCollisionWithBuildings(g, buildingsList, player)) {
                    g.x -= moveX * deltaSec;
                    g.y -= moveY * deltaSec;
                }
                
                const distAfterMove = Math.hypot(g.x - targetEnemy.x, g.y - targetEnemy.y);
                if (distAfterMove <= GUARDIAN_ATTACK_DISTANCE && g.attackCooldown <= 0) {
                    targetEnemy.health -= g.damage;
                    addFloatingText(targetEnemy.x, targetEnemy.y, `¡GUARDIÁN! -${g.damage}`, "#ffaa44");
                    g.attackCooldown = 0.8;
                    
                    if (targetEnemy.health <= 0) {
                        for (let spawner of caveSpawners) {
                            const idxEnemies = spawner.enemies.indexOf(targetEnemy);
                            if (idxEnemies !== -1) {
                                spawner.enemies.splice(idxEnemies, 1);
                                break;
                            }
                            const idxOutside = spawner.outsideEnemies.indexOf(targetEnemy);
                            if (idxOutside !== -1) {
                                spawner.outsideEnemies.splice(idxOutside, 1);
                                break;
                            }
                            if (spawner.boss === targetEnemy) {
                                spawner.boss = null;
                                break;
                            }
                        }
                        g.returning = true;
                    }
                }
            } else if (g.returning || Math.hypot(g.x - g.homeX, g.y - g.homeY) > 5) {
                let dx = g.homeX - g.x;
                let dy = g.homeY - g.y;
                let len = Math.hypot(dx, dy);
                if (len > 0.01) {
                    moveX = (dx / len) * 200;
                    moveY = (dy / len) * 200;
                }
                g.x += moveX * deltaSec;
                g.y += moveY * deltaSec;
                
                if (checkGuardianCollisionWithBuildings(g, buildingsList, player)) {
                    g.x -= moveX * deltaSec;
                    g.y -= moveY * deltaSec;
                }
                
                if (Math.hypot(g.x - g.homeX, g.y - g.homeY) < 10) {
                    g.x = g.homeX;
                    g.y = g.homeY;
                    g.returning = false;
                }
            }
            
            g.x = Math.min(Math.max(g.x, g.radius), 100000 - g.radius);
            g.y = Math.min(Math.max(g.y, g.radius), 100000 - g.radius);
        }
        
        if (this.guardians.length > 0) {
            applyGuardianSeparation(this.guardians, GUARDIAN_SEPARATION);
        }
    }

    draw(ctx, cameraX, cameraY, drawGuardianFn) {
        for (let g of this.guardians) {
            drawGuardianFn(g.x - cameraX, g.y - cameraY);
        }
    }
}