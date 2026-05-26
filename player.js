import { WORLD_SIZE, PLAYER_RADIUS } from './main.js';
import { addFloatingText, updateLevelDisplay, updateXpBar } from './ui.js';
import { playDamage, playLevelUp, playDeath } from './sounds.js';
import { addWisdomPoints, checkPowerUnlocks } from './knowledge-book.js';

export class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = PLAYER_RADIUS;
        
        this.baseMaxHealth = 100;
        this.baseMaxMana = 100;
        this.baseDamage = 10;
        this.baseAbsorption = 5;
        this.baseSpeed = 150;
        this.baseManaRegen = 5;
        this.baseHealthRegen = 2;
        
        this.level = 1;
        this.xp = 0;
        this.xpNeeded = 100;
        
        this.maxHealth = this.baseMaxHealth;
        this.health = this.maxHealth;
        this.maxMana = this.baseMaxMana;
        this.mana = this.maxMana;
        this.damage = this.baseDamage;
        this.absorption = this.baseAbsorption;
        this.speed = this.baseSpeed;
        this.manaRegen = this.baseManaRegen;
        this.healthRegen = this.baseHealthRegen;
        
        this.equipmentBonuses = {
            health: 0, mana: 0, damage: 0, absorption: 0,
            speed: 0, manaRegen: 0, healthRegen: 0
        };
        
        this.invincibleFrames = 0;
        this.gold = 1000;
        this.activeBuffs = [];
        this.insideBuilding = null;
        this.boundXMin = 0;
        this.boundXMax = WORLD_SIZE;
        this.boundYMin = 0;
        this.boundYMax = WORLD_SIZE;
        this.floatingNotification = null;
        this.currentSpeed = 0;
        
        this.regenAccumulator = { health: 0, mana: 0 };
        this.lastRegenDisplayTime = 0;
        
        // Bonus de escudo de hielo
        this.iceShieldBonus = 0;
        
        this.recalculateStats();
    }

    updateEquipmentBonuses(bonuses) {
        this.equipmentBonuses = { ...bonuses };
        this.recalculateStats();
    }

    recalculateStats() {
        const multiplier = 1 + (this.level - 1) * 0.05;
        
        this.maxHealth = Math.floor((this.baseMaxHealth + this.equipmentBonuses.health) * multiplier);
        this.maxMana = Math.floor((this.baseMaxMana + this.equipmentBonuses.mana) * multiplier);
        this.damage = Math.floor((this.baseDamage + this.equipmentBonuses.damage) * multiplier);
        let baseAbs = this.baseAbsorption + this.equipmentBonuses.absorption + this.iceShieldBonus;
        this.absorption = Math.floor(baseAbs * multiplier);
        this.speed = Math.floor((this.baseSpeed + this.equipmentBonuses.speed) * multiplier);
        this.manaRegen = (this.baseManaRegen + this.equipmentBonuses.manaRegen) * multiplier;
        this.healthRegen = (this.baseHealthRegen + this.equipmentBonuses.healthRegen) * multiplier;
        
        if (this.health > this.maxHealth) this.health = this.maxHealth;
        if (this.mana > this.maxMana) this.mana = this.maxMana;
        if (this.speed < 50) this.speed = 50;
    }

    gainXP(amount) {
        if (amount <= 0) return;
        this.xp += amount;
        addFloatingText(this.x, this.y - 40, `+${amount} XP`, "#aaffaa");
        let xpToNext = this.xpNeeded;
        let levelUps = 0;
        
        while (this.xp >= xpToNext) {
            this.xp -= xpToNext;
            levelUps++;
            this.level++;
            this.xpNeeded = Math.floor(this.xpNeeded * 1.2);
            xpToNext = this.xpNeeded;
        }
        
        if (levelUps > 0) {
            for (let i = 0; i < levelUps; i++) {
                this.levelUp();
            }
            addFloatingText(this.x, this.y - 60, `¡SUBIDA DE NIVEL ${this.level}!`, "#ffff88");
            if (window.inventoryManager) window.inventoryManager.refreshUI();
        }
        
        updateXpBar(this.xp, this.xpNeeded);
        updateLevelDisplay(this.level);
    }
    
    levelUp() {
        this.recalculateStats();
        this.health = this.maxHealth;
        this.mana = this.maxMana;
        
        addWisdomPoints(1);
        checkPowerUnlocks(this.level);
        
        if (window.updatePowerButtonsVisibility) {
            window.updatePowerButtonsVisibility(this.level);
        }
        
        addFloatingText(this.x, this.y - 50, `Nivel ${this.level} +5% stats +1🧠`, "#ffff88");
        if (window.updateSpeedDisplay) window.updateSpeedDisplay(this.speed);
        playLevelUp();
    }

    move(dx, dy, buildings) {
        let newX = this.x + dx;
        let newY = this.y + dy;
        
        let collideX = false;
        for (let b of buildings) {
            if (this.insideBuilding === b) continue;
            if (b.collides(newX, this.y, this.radius)) {
                collideX = true;
                break;
            }
        }
        if (!collideX) {
            this.x = Math.min(Math.max(newX, this.boundXMin + this.radius), this.boundXMax - this.radius);
        }
        
        let collideY = false;
        for (let b of buildings) {
            if (this.insideBuilding === b) continue;
            if (b.collides(this.x, newY, this.radius)) {
                collideY = true;
                break;
            }
        }
        if (!collideY) {
            this.y = Math.min(Math.max(newY, this.boundYMin + this.radius), this.boundYMax - this.radius);
        }
    }

    updateManaRegen(deltaSec, currentTimeSec) {
        let healthRegenThisTick = this.healthRegen * deltaSec;
        let manaRegenThisTick = this.manaRegen * deltaSec;
        this.health += healthRegenThisTick;
        this.mana += manaRegenThisTick;
        
        for (let i = 0; i < this.activeBuffs.length; i++) {
            const buff = this.activeBuffs[i];
            buff.remaining -= deltaSec;
            if (buff.remaining <= 0) {
                this.activeBuffs.splice(i, 1);
                i--;
                continue;
            }
            if (buff.type === 'healthRegen') {
                const amount = buff.amount * deltaSec;
                this.health += amount;
                healthRegenThisTick += amount;
            } else if (buff.type === 'manaRegen') {
                const amount = buff.amount * deltaSec;
                this.mana += amount;
                manaRegenThisTick += amount;
            }
        }
        
        if (this.health > this.maxHealth) this.health = this.maxHealth;
        if (this.mana > this.maxMana) this.mana = this.maxMana;
        
        this.regenAccumulator.health += healthRegenThisTick;
        this.regenAccumulator.mana += manaRegenThisTick;
        
        if (currentTimeSec - this.lastRegenDisplayTime >= 1.0) {
            if (this.regenAccumulator.health > 0.01) {
                const totalHealth = Math.round(this.regenAccumulator.health);
                addFloatingText(this.x, this.y - 20, `+${totalHealth}❤️`, "#88ff88");
            }
            if (this.regenAccumulator.mana > 0.01) {
                const totalMana = Math.round(this.regenAccumulator.mana);
                addFloatingText(this.x, this.y - 35, `+${totalMana}✨`, "#8888ff");
            }
            this.regenAccumulator.health = 0;
            this.regenAccumulator.mana = 0;
            this.lastRegenDisplayTime = currentTimeSec;
        }
        
        if (this.invincibleFrames > 0) this.invincibleFrames -= deltaSec;
        this.updateBuffIcons();
    }

    updateBuffIcons() {
        const container = document.getElementById('activeBuffContainer');
        if (!container) return;
        if (this.activeBuffs.length === 0) {
            container.style.display = 'none';
            container.innerHTML = '';
            return;
        }
        container.style.display = 'flex';
        container.innerHTML = '';
        for (let buff of this.activeBuffs) {
            const iconDiv = document.createElement('div');
            iconDiv.className = 'buff-icon';
            const iconSpan = document.createElement('span');
            iconSpan.className = 'buff-icon-emoji';
            if (buff.type === 'healthRegen') iconSpan.innerText = '❤️';
            else if (buff.type === 'manaRegen') iconSpan.innerText = '✨';
            else if (buff.type === 'iceShield') iconSpan.innerText = '❄️';
            else iconSpan.innerText = '🔰';
            const timerSpan = document.createElement('span');
            timerSpan.className = 'buff-timer';
            timerSpan.innerText = Math.ceil(buff.remaining);
            iconDiv.appendChild(iconSpan);
            iconDiv.appendChild(timerSpan);
            container.appendChild(iconDiv);
        }
    }

    takeDamage(amount) {
        if (this.invincibleFrames > 0) return;
        let finalDamage = Math.max(1, amount - this.absorption);
        this.health -= finalDamage;
        this.invincibleFrames = 0.8;
        addFloatingText(this.x, this.y, `-${finalDamage}`, "#ff8888");
        playDamage();
        if (this.health <= 0) {
            this.health = 0;
            alert("💀 Has muerto. El juego se reiniciará.");
            this.respawn();
        }
    }

    respawn() {
        this.health = this.maxHealth;
        this.mana = this.maxMana;
        this.x = WORLD_SIZE / 2 + 350;
        this.y = WORLD_SIZE / 2 + 250;
        this.invincibleFrames = 1.0;
        this.insideBuilding = null;
        this.boundXMin = 0;
        this.boundXMax = WORLD_SIZE;
        this.boundYMin = 0;
        this.boundYMax = WORLD_SIZE;
        this.activeBuffs = [];
        this.iceShieldBonus = 0;
        this.regenAccumulator = { health: 0, mana: 0 };
        this.lastRegenDisplayTime = 0;
        this.updateBuffIcons();
        playDeath();
    }

    addHealth(amount) {
        this.health = Math.min(this.maxHealth, this.health + amount);
        addFloatingText(this.x, this.y, `+${amount} ❤️`, "#88ff88");
    }

    addMana(amount) {
        this.mana = Math.min(this.maxMana, this.mana + amount);
        addFloatingText(this.x, this.y, `+${amount} ✨`, "#8888ff");
    }

    applyBuff(buff) {
        const newBuff = { ...buff, remaining: buff.duration };
        this.activeBuffs.push(newBuff);
        let amountText = '';
        if (buff.type === 'healthRegen') amountText = `${buff.amount}❤️/seg`;
        else if (buff.type === 'manaRegen') amountText = `${buff.amount}✨/seg`;
        else if (buff.type === 'iceShield') amountText = `+${buff.amount}🛡️`;
        addFloatingText(this.x, this.y - 20, amountText, "#ffdd99");
        this.updateBuffIcons();
    }

    spendMana(amount) {
        if (this.mana >= amount) {
            this.mana -= amount;
            return true;
        }
        return false;
    }
}