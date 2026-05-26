import { showMessage } from './ui.js';
import { inventoryManager } from './inventory.js';
import { playShop } from './sounds.js';
import { showItemTooltip, initItemTooltips } from './item-tooltip.js';

export class ShopKeeper {
    constructor(playerRef, inventoryRef, itemsForSale) {
        this.player = playerRef;
        this.inventory = inventoryRef;
        this.itemsForSale = itemsForSale;
        this.recentlySold = [];
        this.maxRecent = 10;
        this.isOpen = false;
        this.panel = document.getElementById('shopPanel');
        this.buyContainer = document.getElementById('shopItemsList');
        this.sellContainer = document.getElementById('shopInventoryList');
        this.recentContainer = document.getElementById('recentlySoldList');
        this.messageDiv = document.getElementById('shopMessage');
        this.closeBtn = document.getElementById('closeShopBtn');
        this.shopGoldDiv = document.getElementById('shopGold');
        
        this.buyTab = document.getElementById('shopBuyTab');
        this.sellTab = document.getElementById('shopSellTab');
        this.buyPanel = document.getElementById('shopBuyPanel');
        this.sellPanel = document.getElementById('shopSellPanel');
        
        initItemTooltips();
    }

    openShop() {
        if (this.isOpen) return;
        this.isOpen = true;
        this.renderShopUI();
        this.updateGoldDisplay();
        
        // Mostrar el panel correctamente
        this.panel.style.display = 'flex';
        this.panel.style.justifyContent = 'center';
        this.panel.style.alignItems = 'center';
        this.panel.style.top = '0';
        this.panel.style.left = '0';
        this.panel.style.right = '0';
        this.panel.style.bottom = '0';
        this.panel.style.width = '100%';
        this.panel.style.height = '100%';
        
        // Configurar tabs
        const buyTab = document.getElementById('shopBuyTab');
        const sellTab = document.getElementById('shopSellTab');
        
        const switchToBuy = () => this.switchTab('buy');
        const switchToSell = () => this.switchTab('sell');
        
        buyTab.onclick = switchToBuy;
        sellTab.onclick = switchToSell;
        
        this.closeBtn.onclick = () => this.closeShop();
        this.panel.onclick = (e) => {
            if (e.target === this.panel) this.closeShop();
        };
    }
    
    updateGoldDisplay() {
        if (this.shopGoldDiv) {
            this.shopGoldDiv.innerText = "💰 Tu dinero: " + `🪙 ${this.player.gold}`;
        }
    }

    switchTab(tab) {
        if (tab === 'buy') {
            this.buyTab.classList.add('active');
            this.sellTab.classList.remove('active');
            this.buyPanel.style.display = 'block';
            this.sellPanel.style.display = 'none';
        } else {
            this.buyTab.classList.remove('active');
            this.sellTab.classList.add('active');
            this.buyPanel.style.display = 'none';
            this.sellPanel.style.display = 'block';
            this.renderSellPanel();
        }
        this.updateGoldDisplay();
    }

    closeShop() {
        this.panel.style.display = 'none';
        this.isOpen = false;
        this.messageDiv.innerText = '';
    }

    renderShopUI() {
        this.buyContainer.innerHTML = '';
        for (let item of this.itemsForSale) {
            const div = document.createElement('div');
            div.className = 'shop-item';
            div.innerHTML = `
                <div style="flex:1;">
                    <strong>${item.icon} ${item.name}</strong><br>
                    <span style="font-size:11px; color:#ccaa88;">💰 ${item.price}</span>
                </div>
                <div style="display:flex; gap:5px;">
                    <button class="item-info-btn-shop" data-item-id="${item.id}">❓</button>
                    <button class="buy-btn" data-item-id="${item.id}">Comprar</button>
                </div>
            `;
            this.buyContainer.appendChild(div);
        }
        
        this.buyContainer.querySelectorAll('.item-info-btn-shop').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const itemId = btn.getAttribute('data-item-id');
                const item = this.itemsForSale.find(i => i.id === itemId);
                if (item) {
                    showItemTooltip(item, e);
                }
            });
        });
        
        this.buyContainer.querySelectorAll('.buy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const itemId = btn.getAttribute('data-item-id');
                const item = this.itemsForSale.find(i => i.id === itemId);
                if (item && this.player.gold >= item.price) {
                    this.player.gold -= item.price;
                    const added = this.inventory.addItem(item, 1);
                    if (added) {
                        showMessage(`Compraste ${item.name} por ${item.price} monedas.`);
                        if (inventoryManager) inventoryManager.updateGoldDisplay();
                        playShop();
                    } else {
                        this.player.gold += item.price;
                        showMessage("Inventario lleno, no puedes comprar más.");
                    }
                    this.updateGoldDisplay();
                } else {
                    this.messageDiv.innerText = "No tienes suficiente oro.";
                    setTimeout(() => { if (this.messageDiv) this.messageDiv.innerText = ''; }, 2000);
                }
            });
        });
        
        this.updateGoldDisplay();
        this.renderSellPanel();
    }

    renderSellPanel() {
        if (!this.sellContainer) return;
        this.sellContainer.innerHTML = '';
        
        for (let i = 0; i < this.inventory.stacks.length; i++) {
            const stack = this.inventory.stacks[i];
            const item = stack.item;
            const quantity = stack.quantity;
            const sellPricePerUnit = Math.floor(item.price * 0.9);
            const totalSellPrice = sellPricePerUnit * quantity;
            
            const div = document.createElement('div');
            div.className = 'shop-item';
            div.innerHTML = `
                <div style="flex:1;">
                    <strong>${item.icon} ${item.name}</strong>
                    ${quantity > 1 ? `<span style="color:#ffaa66;"> x${quantity}</span>` : ''}<br>
                    <span style="font-size:11px;">💰 ${sellPricePerUnit} c/u (Total: ${totalSellPrice})</span>
                </div>
                <div style="display:flex; gap:5px;">
                    <button class="item-info-btn-sell" data-sell-index="${i}">❓</button>
                    <button class="sell-btn" data-sell-index="${i}">Vender 1</button>
                    ${quantity > 1 ? `<button class="sell-stack-btn" data-sell-index="${i}">Vender x${quantity}</button>` : ''}
                </div>
            `;
            this.sellContainer.appendChild(div);
        }
        
        this.sellContainer.querySelectorAll('.item-info-btn-sell').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.getAttribute('data-sell-index'));
                const stack = this.inventory.stacks[idx];
                if (stack) {
                    showItemTooltip(stack.item, e);
                }
            });
        });
        
        this.sellContainer.querySelectorAll('.sell-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.getAttribute('data-sell-index'));
                const stack = this.inventory.stacks[idx];
                if (stack) {
                    const sellPrice = Math.floor(stack.item.price * 0.9);
                    this.player.gold += sellPrice;
                    
                    stack.remove(1);
                    if (stack.isEmpty()) {
                        this.inventory.stacks.splice(idx, 1);
                    }
                    
                    showMessage(`Vendiste 1 ${stack.item.name} por ${sellPrice} monedas.`);
                    
                    this.recentlySold.unshift({ 
                        item: { ...stack.item }, 
                        sellPrice: sellPrice,
                        quantity: 1
                    });
                    if (this.recentlySold.length > this.maxRecent) this.recentlySold.pop();
                    
                    if (inventoryManager) inventoryManager.updateGoldDisplay();
                    this.renderSellPanel();
                    this.renderRecentSold();
                    playShop();
                }
            });
        });
        
        this.sellContainer.querySelectorAll('.sell-stack-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.getAttribute('data-sell-index'));
                const stack = this.inventory.stacks[idx];
                if (stack) {
                    const quantity = stack.quantity;
                    const sellPricePerUnit = Math.floor(stack.item.price * 0.9);
                    const totalSellPrice = sellPricePerUnit * quantity;
                    
                    this.player.gold += totalSellPrice;
                    
                    this.recentlySold.unshift({ 
                        item: { ...stack.item }, 
                        sellPrice: sellPricePerUnit,
                        quantity: quantity
                    });
                    if (this.recentlySold.length > this.maxRecent) this.recentlySold.pop();
                    
                    this.inventory.stacks.splice(idx, 1);
                    
                    showMessage(`Vendiste ${quantity} ${stack.item.name}(s) por ${totalSellPrice} monedas.`);
                    
                    if (inventoryManager) inventoryManager.updateGoldDisplay();
                    this.renderSellPanel();
                    this.renderRecentSold();
                    playShop();
                }
            });
        });
        
        this.updateGoldDisplay();
        this.renderRecentSold();
    }

    renderRecentSold() {
        if (!this.recentContainer) return;
        this.recentContainer.innerHTML = '';
        if (this.recentlySold.length === 0) {
            this.recentContainer.innerHTML = '<div style="color:#888; text-align:center; padding:10px;">No hay items vendidos recientemente</div>';
            return;
        }
        
        for (let entry of this.recentlySold) {
            const item = entry.item;
            const recoverPricePerUnit = Math.floor(entry.sellPrice * 1.1);
            const totalRecoverPrice = recoverPricePerUnit * (entry.quantity || 1);
            const quantityText = (entry.quantity && entry.quantity > 1) ? ` x${entry.quantity}` : '';
            
            const div = document.createElement('div');
            div.className = 'shop-item recent-item';
            div.innerHTML = `
                <div style="flex:1;">
                    <strong>${item.icon} ${item.name}${quantityText}</strong><br>
                    <span style="font-size:11px;">💰 Recuperar: ${totalRecoverPrice}</span>
                </div>
                <div style="display:flex; gap:5px;">
                    <button class="item-info-btn-recover" data-recover-id="${item.id}">❓</button>
                    <button class="recover-btn" data-recover-id="${item.id}" data-recover-price="${totalRecoverPrice}" data-quantity="${entry.quantity || 1}">Recuperar</button>
                </div>
            `;
            this.recentContainer.appendChild(div);
        }
        
        this.recentContainer.querySelectorAll('.item-info-btn-recover').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const itemId = btn.getAttribute('data-recover-id');
                const entry = this.recentlySold.find(e => e.item.id === itemId);
                if (entry) {
                    showItemTooltip(entry.item, e);
                }
            });
        });
        
        this.recentContainer.querySelectorAll('.recover-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const recoverPrice = parseInt(btn.getAttribute('data-recover-price'));
                const itemId = btn.getAttribute('data-recover-id');
                const quantity = parseInt(btn.getAttribute('data-quantity'));
                const entryIndex = this.recentlySold.findIndex(e => e.item.id === itemId);
                
                if (entryIndex !== -1 && this.player.gold >= recoverPrice) {
                    this.player.gold -= recoverPrice;
                    const itemToRecover = { ...this.recentlySold[entryIndex].item };
                    const added = this.inventory.addItem(itemToRecover, quantity);
                    if (added) {
                        showMessage(`Recuperaste ${quantity} ${itemToRecover.name}(s) por ${recoverPrice} monedas.`);
                        this.recentlySold.splice(entryIndex, 1);
                        if (inventoryManager) inventoryManager.updateGoldDisplay();
                        this.renderSellPanel();
                        playShop();
                    } else {
                        this.player.gold += recoverPrice;
                        showMessage("Inventario lleno, no puedes recuperar.");
                    }
                } else {
                    this.messageDiv.innerText = "No tienes suficiente oro o el item ya no está disponible.";
                    setTimeout(() => { if (this.messageDiv) this.messageDiv.innerText = ''; }, 2000);
                }
            });
        });
        this.updateGoldDisplay();
    }
}