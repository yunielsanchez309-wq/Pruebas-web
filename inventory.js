import { player } from './main.js';
import { showMessage, updateSpeedDisplay, updateUI } from './ui.js';
import { showItemTooltip, initItemTooltips } from './item-tooltip.js';

export let inventoryManager = null;

// Clase para representar un stack de items
class ItemStack {
    constructor(item, quantity = 1) {
        this.item = item;
        this.quantity = quantity;
    }
    
    canStackWith(otherItem) {
        return this.item.id === otherItem.id && this.item.stackable === true;
    }
    
    add(quantity) {
        const maxAdd = Math.min(quantity, this.item.maxStack - this.quantity);
        this.quantity += maxAdd;
        return quantity - maxAdd; // Retorna cuántos no se pudieron añadir
    }
    
    remove(quantity) {
        const removeAmount = Math.min(quantity, this.quantity);
        this.quantity -= removeAmount;
        return removeAmount;
    }
    
    isEmpty() {
        return this.quantity <= 0;
    }
}

export class InventoryManager {
    constructor(playerRef) {
        this.player = playerRef;
        this.stacks = []; // Array de ItemStack
        this.equipment = {
            head: null, neck: null, shoulders: null, chest: null,
            wrists: null, fingers: null, waist: null, legs: null,
            back: null, feet: null
        };
        initItemTooltips();
        this.initUI();
    }

    initUI() {
        this.inventoryPanel = document.getElementById('inventoryPanel');
        this.inventorySlotsDiv = document.getElementById('inventorySlots');
        this.equipmentSlotsDiv = document.getElementById('equipmentSlots');
        this.playerStatsDiv = document.getElementById('playerStats');
        this.inventoryGoldDiv = document.getElementById('inventoryGold');
        const bagBtn = document.getElementById('bagButton');
        
        const openInventoryHandler = (e) => {
            e.stopImmediatePropagation();
            e.preventDefault();
            this.openInventory();
        };
        bagBtn.addEventListener('touchstart', openInventoryHandler, { passive: false });
        bagBtn.addEventListener('mousedown', openInventoryHandler);
        
        document.getElementById('closeInventoryBtn').addEventListener('click', () => this.closeInventory());
        this.refreshUI();
    }

    updateGoldDisplay() {
        if (this.inventoryGoldDiv) {
            this.inventoryGoldDiv.innerText = `🪙 ${this.player.gold}`;
        }
    }

    // Añadir item con sistema de stacking
    addItem(item, quantity = 1) {
        if (!item.stackable) {
            // Items no stackables (equipo) ocupan un slot cada uno
            if (this.stacks.length >= 20) {
                showMessage("Inventario lleno.");
                return false;
            }
            this.stacks.push(new ItemStack(item, 1));
            this.refreshUI();
            return true;
        }
        
        // Items stackables - buscar stack existente
        let remainingQuantity = quantity;
        
        // Primero, intentar añadir a stacks existentes
        for (let stack of this.stacks) {
            if (stack.canStackWith(item) && stack.quantity < stack.item.maxStack) {
                remainingQuantity = stack.add(remainingQuantity);
                if (remainingQuantity === 0) break;
            }
        }
        
        // Si aún quedan items, crear nuevos stacks
        while (remainingQuantity > 0) {
            if (this.stacks.length >= 20) {
                showMessage(`Inventario lleno. No se pudieron añadir ${remainingQuantity} ${item.name}(s).`);
                this.refreshUI();
                return true; // Parcialmente añadido
            }
            
            const newStackQuantity = Math.min(remainingQuantity, item.maxStack);
            this.stacks.push(new ItemStack(item, newStackQuantity));
            remainingQuantity -= newStackQuantity;
        }
        
        this.refreshUI();
        return true;
    }

    // Usar un item (reduce cantidad en 1)
    useItemFromStack(index) {
        if (index < 0 || index >= this.stacks.length) return false;
        
        const stack = this.stacks[index];
        const item = stack.item;
        
        // Usar el item
        if (item.type === 'food') {
            this.player.applyBuff(item.buff);
        } else if (item.type === 'potion') {
            if (item.effect === 'health') this.player.addHealth(item.value);
            else if (item.effect === 'mana') this.player.addMana(item.value);
        } else if (item.type === 'armor') {
            // Equipar - los items de equipo no son stackables, así que quantity debería ser 1
            this.equipItem(item, item.slot);
            stack.remove(1);
            if (stack.isEmpty()) {
                this.stacks.splice(index, 1);
            }
            this.refreshUI();
            return true;
        }
        
        // Reducir cantidad después de usar
        stack.remove(1);
        if (stack.isEmpty()) {
            this.stacks.splice(index, 1);
        }
        
        this.refreshUI();
        return true;
    }

    // Eliminar un item completo (para venta)
    removeItemStack(index) {
        if (index >= 0 && index < this.stacks.length) {
            const removed = this.stacks.splice(index, 1);
            this.refreshUI();
            return removed[0];
        }
        return null;
    }
    
    // Obtener cantidad de un item específico
    getItemQuantity(itemId) {
        let total = 0;
        for (let stack of this.stacks) {
            if (stack.item.id === itemId) {
                total += stack.quantity;
            }
        }
        return total;
    }

    equipItem(item, slotType) {
        const oldItem = this.equipment[slotType];
        if (oldItem) {
            this.addItem(oldItem, 1);
        }
        this.equipment[slotType] = item;
        this.recalculateStats();
        this.refreshUI();
        showMessage(`Equipaste ${item.name}.`);
    }

    unequipSlot(slotType) {
        const item = this.equipment[slotType];
        if (item) {
            this.equipment[slotType] = null;
            this.addItem(item, 1);
            this.recalculateStats();
            this.refreshUI();
            showMessage(`Desequipaste ${item.name}.`);
        }
    }

    recalculateStats() {
        let bonuses = {
            health: 0, mana: 0, damage: 0, absorption: 0,
            speed: 0, manaRegen: 0, healthRegen: 0
        };

        for (let slot in this.equipment) {
            const item = this.equipment[slot];
            if (item && item.stats) {
                if (item.stats.health) bonuses.health += item.stats.health;
                if (item.stats.mana) bonuses.mana += item.stats.mana;
                if (item.stats.damage) bonuses.damage += item.stats.damage;
                if (item.stats.absorption) bonuses.absorption += item.stats.absorption;
                if (item.stats.speed) bonuses.speed += item.stats.speed;
                if (item.stats.manaRegen) bonuses.manaRegen += item.stats.manaRegen;
                if (item.stats.healthRegen) bonuses.healthRegen += item.stats.healthRegen;
            }
        }
        
        this.player.updateEquipmentBonuses(bonuses);
        updateSpeedDisplay(this.player.speed);
        updateUI(this.player);
    }

    showItemInfo(item, event) {
        showItemTooltip(item, event);
    }

    refreshUI() {
        this.updateGoldDisplay();
        
        // Mostrar inventario con stacks
        this.inventorySlotsDiv.innerHTML = '';
        for (let i = 0; i < this.stacks.length; i++) {
            const stack = this.stacks[i];
            const item = stack.item;
            const quantity = stack.quantity;
            
            const slot = document.createElement('div');
            slot.className = 'slot';
            slot.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; position:relative;">
                    <span>${item.icon} ${item.name}</span>
                    ${quantity > 1 ? `<span class="item-quantity">x${quantity}</span>` : ''}
                    <button class="item-info-btn-inv" data-index="${i}" style="background:#ffaa66; border:none; border-radius:10px; width:20px; height:20px; cursor:pointer;">?</button>
                </div>
            `;
            
            // Click en el slot (usar 1 item)
            slot.onclick = (e) => {
                if (e.target.classList.contains('item-info-btn-inv')) return;
                this.useItemFromStack(i);
            };
            
            // Botón de información
            const infoBtn = slot.querySelector('.item-info-btn-inv');
            infoBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.showItemInfo(item, e);
            });
            
            this.inventorySlotsDiv.appendChild(slot);
        }
        
        // Mostrar slots de equipo (sin cambios)
        this.equipmentSlotsDiv.innerHTML = '';
        const slotNames = ['head', 'neck', 'shoulders', 'chest', 'wrists', 'fingers', 'waist', 'legs', 'back', 'feet'];
        const slotIcons = { head:'🧢', neck:'📿', shoulders:'🛡️', chest:'👕', wrists:'⌚', fingers:'💍', waist:'🧶', legs:'👖', back:'🧥', feet:'👟' };
        const slotNamesDisplay = { head:'Cabeza', neck:'Cuello', shoulders:'Hombros', chest:'Pecho', wrists:'Muñecas', fingers:'Dedos', waist:'Cintura', legs:'Piernas', back:'Espalda', feet:'Pies' };
        
        for (let s of slotNames) {
            const item = this.equipment[s];
            const div = document.createElement('div');
            div.className = 'slot';
            div.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span><strong>${slotIcons[s]}</strong> ${item ? item.name : 'Vacío'}</span>
                    ${item ? `<button class="item-info-btn-equip" data-slot="${s}" style="background:#ffaa66; border:none; border-radius:10px; width:20px; height:20px; cursor:pointer;">?</button>` : ''}
                </div>
                <div style="font-size:9px; color:#aaa;">${slotNamesDisplay[s]}</div>
            `;
            
            div.onclick = () => {
                if (item) this.unequipSlot(s);
            };
            
            if (item) {
                const infoBtn = div.querySelector('.item-info-btn-equip');
                infoBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.showItemInfo(item, e);
                });
            }
            
            this.equipmentSlotsDiv.appendChild(div);
        }
        
        this.playerStatsDiv.innerHTML = `
            <strong>📊 Estadísticas</strong><br>
            ❤️ Vida: ${Math.floor(this.player.health)}/${this.player.maxHealth}<br>
            ✨ Maná: ${Math.floor(this.player.mana)}/${this.player.maxMana}<br>
            ⚔️ Daño: ${this.player.damage}<br>
            🛡️ Absorción: ${this.player.absorption}<br>
            🏃 Velocidad: ${Math.floor(this.player.speed)}<br>
            💚 Regen vida: ${this.player.healthRegen.toFixed(1)}/s<br>
            💙 Regen maná: ${this.player.manaRegen.toFixed(1)}/s<br>
            ⭐ Nivel: ${this.player.level} (${this.player.xp}/${this.player.xpNeeded} XP)
        `;
    }

    openInventory() {
        this.refreshUI();
        this.inventoryPanel.style.display = 'flex';
        this.inventoryPanel.style.top = '50%';
        this.inventoryPanel.style.bottom = '0';
        this.inventoryPanel.style.height = '50%';
        this.inventoryPanel.style.width = '100%';
    }

    closeInventory() {
        this.inventoryPanel.style.display = 'none';
        this.inventoryPanel.style.height = '';
        this.inventoryPanel.style.width = '';
    }
}