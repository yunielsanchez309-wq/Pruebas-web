// item-tooltip.js - Sistema de tooltips para items
import { getItemDescription } from './game-data.js';

let currentTooltip = null;
let hideTimeout = null;

export function initItemTooltips() {
    if (!currentTooltip) {
        currentTooltip = document.createElement('div');
        currentTooltip.id = 'itemInfoTooltip';
        currentTooltip.className = 'item-tooltip';
        currentTooltip.style.display = 'none';
        document.body.appendChild(currentTooltip);
    }
}

export function showItemTooltip(item, event, customX = null, customY = null) {
    if (!currentTooltip) initItemTooltips();
    
    const description = getItemDescription(item);
    let valueText = '';
    if (item.type === 'armor') {
        valueText = `💰 Precio: ${item.price}🪙`;
    } else if (item.type === 'potion') {
        valueText = `💰 Precio: ${item.price}🪙 | 💊 Valor: ${item.value}`;
    } else if (item.type === 'food') {
        valueText = `💰 Precio: ${item.price}🪙`;
    }
    
    currentTooltip.innerHTML = `
        <strong>${item.icon} ${item.name}</strong><br>
        ${description.replace(/\n/g, '<br>')}
        ${valueText ? `<br><span style="color:#ffdd88;">${valueText}</span>` : ''}
    `;
    
    currentTooltip.style.display = 'block';
    
    let left, top;
    if (customX !== null && customY !== null) {
        left = customX + 10;
        top = customY - 30;
    } else if (event) {
        left = event.clientX + 10;
        top = event.clientY - 30;
    } else {
        left = window.innerWidth / 2;
        top = window.innerHeight / 2;
    }
    
    // Evitar que salga de la pantalla
    left = Math.min(left, window.innerWidth - 220);
    left = Math.max(left, 10);
    top = Math.min(top, window.innerHeight - 100);
    top = Math.max(top, 10);
    
    currentTooltip.style.left = left + 'px';
    currentTooltip.style.top = top + 'px';
    
    if (hideTimeout) clearTimeout(hideTimeout);
    hideTimeout = setTimeout(() => {
        if (currentTooltip) currentTooltip.style.display = 'none';
    }, 4000);
}

export function hideItemTooltip() {
    if (hideTimeout) {
        clearTimeout(hideTimeout);
        hideTimeout = null;
    }
    if (currentTooltip) {
        currentTooltip.style.display = 'none';
    }
}

// Función para usar en hover (opcional)
export function attachTooltipToElement(element, item, getPositionFn = null) {
    element.addEventListener('mouseenter', (e) => {
        if (getPositionFn) {
            const pos = getPositionFn();
            showItemTooltip(item, null, pos.x, pos.y);
        } else {
            showItemTooltip(item, e);
        }
    });
    element.addEventListener('mouseleave', () => hideItemTooltip());
    element.addEventListener('touchstart', (e) => {
        e.stopPropagation();
        if (getPositionFn) {
            const pos = getPositionFn();
            showItemTooltip(item, null, pos.x, pos.y);
        } else {
            showItemTooltip(item, e.touches[0]);
        }
    });
}