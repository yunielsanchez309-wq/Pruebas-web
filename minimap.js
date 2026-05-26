// minimap.js - Sistema de minimapa con zoom y arrastre
import { player, buildings, caveSpawners } from './main.js';

let minimapPanel = null;
let isOpen = false;
let tooltipPanel = null;

// Variables para zoom y arrastre
let minimapZoom = 1;
let minimapOffsetX = 0;
let minimapOffsetY = 0;
let isDragging = false;
let dragStartX = 0, dragStartY = 0;
let dragStartOffsetX = 0, dragStartOffsetY = 0;

// Colores del minimapa
const COLORS = {
    player: '#44ff44',
    guardian: '#88ff88',
    enemy: '#ff4444',
    friendlyBuilding: '#2a5a2a',
    enemyBuilding: '#aa6644',
    boss: '#ff8844'
};

// Información de edificios para el tooltip (completa)
const buildingInfo = {
    "Casa": { 
        type: "amiga", 
        description: "Hogar cálido y acogedor. Aquí puedes encontrar vendedores amigables.", 
        vendors: "Vendedor de alimentos y Equipador",
        details: "Venden manzanas, pan, queso, sombreros, capas y botas."
    },
    "Cueva antigua": { 
        type: "amiga", 
        description: "Una cueva misteriosa que guarda secretos ancestrales.", 
        vendors: "Alquimista (pociones)",
        details: "Venden pociones de vida, maná y pociones mayores."
    },
    "Cueva de los peligros": { 
        type: "enemiga", 
        description: "⚠️ ¡Peligro! La guarida del jefe. Enemigos poderosos te esperan.", 
        enemies: "Enemigos de nivel alto y un Jefe final",
        details: "El Guardián del Abismo tiene 500+ de vida y causa 30+ de daño."
    },
    "Cueva Goblin": { 
        type: "enemiga", 
        description: "👺 Una cueva infestada de goblins. ¡Cuidado con sus trampas!", 
        enemies: "Goblins de nivel bajo a medio",
        details: "Los goblins son rápidos pero frágiles. Atacan en grupo."
    },
    "Cueva Orco": { 
        type: "enemiga", 
        description: "👹 Guarida de orcos. Bestias fuertes y resistentes.", 
        enemies: "Orcos de nivel medio a alto",
        details: "Los orcos tienen mucha vida y daño. Son lentos pero peligrosos."
    }
};

// Información de enemigos para el tooltip (completa)
const enemyTypeInfo = {
    "goblin": { name: "Goblin", description: "Criatura pequeña pero agresiva", details: "Rápido, frágil, ataca en grupo. Nivel 1-5." },
    "orc": { name: "Orco", description: "Guerrero corpulento con gran resistencia", details: "Alta vida y daño, lento. Nivel 3-8." },
    "darkMage": { name: "Mago Oscuro", description: "Lanza hechizos desde la distancia", details: "Daño mágico, evita sus ataques. Nivel 2-6." },
    "skeleton": { name: "Esqueleto", description: "No muerto frágil pero rápido", details: "Vida baja, daño moderado, muy rápido. Nivel 1-4." },
    "wolf": { name: "Lobo", description: "Bestia veloz que ataca en manada", details: "Extremadamente rápido, daño moderado. Nivel 2-5." },
    "boss": { name: "Guardián del Abismo", description: "Jefe supremo de la mazmorra", details: "Enorme vida y daño. ¡Enfréntalo con cuidado! Nivel 10." }
};

export function initMinimap() {
    createMinimapModal();
    createTooltip();
    bindEvents();
}

function createMinimapModal() {
    const modalHTML = `
        <div id="minimapPanel" class="modal minimap-modal">
            <div class="modal-content minimap-content">
                <div class="minimap-header">
                    <h3>🗺️ MINIMAPA</h3>
                    <span class="close-modal" id="closeMinimapBtn">&times;</span>
                </div>
                <div class="minimap-zoom-buttons">
                    <button id="minimapZoomIn" class="minimap-zoom-btn">+</button>
                    <button id="minimapZoomOut" class="minimap-zoom-btn">-</button>
                    <button id="minimapReset" class="minimap-zoom-btn">⟳</button>
                </div>
                <div class="minimap-container">
                    <canvas id="minimapCanvas" width="1500" height="1500" style="width:100%; height:auto; background:#1a1a2a; border-radius:12px; border:2px solid #d4af37; cursor:grab;"></canvas>
                </div>
                <div class="minimap-legend">
                    <div><span style="background:#44ff44;"></span> Tú</div>
                    <div><span style="background:#88ff88;"></span> Guardianes</div>
                    <div><span style="background:#ff4444;"></span> Enemigos</div>
                    <div><span style="background:#2a5a2a;"></span> Edif. Amigos</div>
                    <div><span style="background:#aa6644;"></span> Edif. Enemigos</div>
                    <div><span style="background:#ff8844;"></span> Jefe</div>
                </div>
                <p style="font-size:10px; text-align:center; margin:8px 0 0 0; color:#aaa;">
                    🖱️ Arrastra para mover | Toca elementos para info | Zoom: + / -
                </p>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    const style = document.createElement('style');
    style.textContent = `
        .minimap-modal .modal-content {
            max-width: 95vw;
            max-height: 90vh;
            width: auto;
            background: #1a1a2e;
            border: 2px solid #d4af37;
            border-radius: 20px;
            padding: 15px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            position: relative;
        }
        .minimap-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
            padding-right: 10px;
        }
        .minimap-header h3 {
            margin: 0;
            color: #d4af37;
            text-align: center;
            flex: 1;
        }
        .minimap-header .close-modal {
            position: relative;
            top: 0;
            right: 0;
            float: none;
            font-size: 28px;
            cursor: pointer;
            background: none;
            padding: 0;
            line-height: 1;
            color: #ffaa66;
        }
        .minimap-zoom-buttons {
            position: absolute;
            top: 60px;
            left: 10px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            z-index: 20;
        }
        .minimap-zoom-btn {
            background: rgba(42, 42, 74, 0.95);
            border: 2px solid #d4af37;
            color: #ffdd99;
            font-size: 20px;
            font-weight: bold;
            width: 40px;
            height: 40px;
            border-radius: 20px;
            cursor: pointer;
            transition: 0.1s;
            display: flex;
            align-items: center;
            justify-content: center;
            backdrop-filter: blur(4px);
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        }
        .minimap-zoom-btn:active {
            transform: scale(0.92);
            background: #4a4a7a;
        }
        .minimap-container {
            position: relative;
            overflow: hidden;
            border-radius: 12px;
            background: #1a1a2a;
            display: flex;
            justify-content: center;
            align-items: center;
            width: 100%;
            max-height: 65vh;
        }
        #minimapCanvas {
            cursor: grab;
            display: block;
            max-width: 100%;
            height: auto;
            background: #1a1a2a;
        }
        #minimapCanvas:active {
            cursor: grabbing;
        }
        .minimap-legend {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            justify-content: center;
            margin-top: 12px;
            font-size: 11px;
        }
        .minimap-legend div {
            display: flex;
            align-items: center;
            gap: 5px;
        }
        .minimap-legend span {
            width: 16px;
            height: 16px;
            border-radius: 3px;
            display: inline-block;
        }
        .minimap-legend span:first-child {
            border-radius: 50%;
        }
        .minimap-tooltip {
            position: fixed;
            background: #1a1a2e;
            border: 2px solid #d4af37;
            border-radius: 12px;
            padding: 12px 18px;
            color: #ffdd99;
            font-size: 12px;
            z-index: 200;
            pointer-events: none;
            backdrop-filter: blur(8px);
            max-width: 280px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.5);
        }
        .minimap-tooltip h4 {
            margin: 0 0 8px 0;
            color: #d4af37;
            font-size: 14px;
        }
        .minimap-tooltip p {
            margin: 5px 0;
            line-height: 1.4;
        }
        .minimap-tooltip .detail-text {
            font-size: 11px;
            color: #aaffaa;
            margin-top: 6px;
            padding-top: 4px;
            border-top: 1px solid #d4af37;
        }
        @media (max-width: 600px) {
            .minimap-modal .modal-content {
                max-width: 98vw;
                padding: 10px;
            }
            .minimap-zoom-btn {
                width: 36px;
                height: 36px;
                font-size: 18px;
            }
            .minimap-zoom-buttons {
                top: 55px;
                left: 8px;
                gap: 6px;
            }
            .minimap-header h3 {
                font-size: 16px;
            }
            .minimap-header .close-modal {
                font-size: 24px;
            }
            .minimap-tooltip {
                max-width: 260px;
                padding: 10px 14px;
            }
        }
    `;
    document.head.appendChild(style);
    
    minimapPanel = document.getElementById('minimapPanel');
}

function createTooltip() {
    tooltipPanel = document.createElement('div');
    tooltipPanel.className = 'minimap-tooltip';
    tooltipPanel.style.display = 'none';
    document.body.appendChild(tooltipPanel);
}

function bindEvents() {
    const closeBtn = document.getElementById('closeMinimapBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => closeMinimap());
    }
    
    const zoomInBtn = document.getElementById('minimapZoomIn');
    const zoomOutBtn = document.getElementById('minimapZoomOut');
    const resetBtn = document.getElementById('minimapReset');
    
    if (zoomInBtn) {
        zoomInBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            zoomMinimap(0.8);
        });
        zoomInBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            e.stopPropagation();
            zoomMinimap(0.8);
        });
    }
    if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            zoomMinimap(-0.8);
        });
        zoomOutBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            e.stopPropagation();
            zoomMinimap(-0.8);
        });
    }
    if (resetBtn) {
        resetBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            resetMinimapView();
        });
        resetBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            e.stopPropagation();
            resetMinimapView();
        });
    }
    
    if (minimapPanel) {
        minimapPanel.addEventListener('click', (e) => {
            if (e.target === minimapPanel) closeMinimap();
        });
    }
    
    const canvas = document.getElementById('minimapCanvas');
    if (canvas) {
        canvas.addEventListener('mousedown', startDrag);
        window.addEventListener('mousemove', onDrag);
        window.addEventListener('mouseup', endDrag);
        
        canvas.addEventListener('touchstart', startDragTouch, { passive: false });
        window.addEventListener('touchmove', onDragTouch, { passive: false });
        window.addEventListener('touchend', endDragTouch);
        
        canvas.addEventListener('click', (e) => handleCanvasClick(e));
    }
}

function handleCanvasClick(e) {
    // Pequeño retraso para asegurar que no es un arrastre
    setTimeout(() => {
        if (!isDragging) {
            handleMinimapClick(e);
        }
    }, 10);
}

function zoomMinimap(delta) {
    let newZoom = minimapZoom + delta;
    if (newZoom < 0.3) newZoom = 0.3;
    if (newZoom > 30) newZoom = 30;
    
    const canvas = document.getElementById('minimapCanvas');
    const container = canvas?.parentElement;
    
    if (canvas && container) {
        const containerRect = container.getBoundingClientRect();
        const centerX = containerRect.width / 2;
        const centerY = containerRect.height / 2;
        
        const baseSize = 1500;
        
        // Obtener el punto del mapa que está actualmente en el centro de la vista
        const currentCenterMapX = -minimapOffsetX + centerX;
        const currentCenterMapY = -minimapOffsetY + centerY;
        
        // Aplicar nuevo zoom
        minimapZoom = newZoom;
        
        // Calcular nuevo offset para mantener el mismo punto en el centro
        minimapOffsetX = -(currentCenterMapX - centerX);
        minimapOffsetY = -(currentCenterMapY - centerY);
        
        // Limitar offsets
        limitOffsets();
    } else {
        minimapZoom = newZoom;
    }
    
    updateMinimap();
}

function limitOffsets() {
    const baseSize = 1500;
    const visibleSize = baseSize * minimapZoom;
    const minOffset = -visibleSize + baseSize;
    const maxOffset = 0;
    minimapOffsetX = Math.min(Math.max(minimapOffsetX, minOffset), maxOffset);
    minimapOffsetY = Math.min(Math.max(minimapOffsetY, minOffset), maxOffset);
}

function resetMinimapView() {
    minimapZoom = 1;
    centerOnPlayer();
    updateMinimap();
}

function startDrag(e) {
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartOffsetX = minimapOffsetX;
    dragStartOffsetY = minimapOffsetY;
    const canvas = document.getElementById('minimapCanvas');
    if (canvas) canvas.style.cursor = 'grabbing';
    e.preventDefault();
}

function startDragTouch(e) {
    if (e.touches.length === 1) {
        isDragging = true;
        dragStartX = e.touches[0].clientX;
        dragStartY = e.touches[0].clientY;
        dragStartOffsetX = minimapOffsetX;
        dragStartOffsetY = minimapOffsetY;
        e.preventDefault();
    }
}

function onDrag(e) {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    minimapOffsetX = dragStartOffsetX + dx;
    minimapOffsetY = dragStartOffsetY + dy;
    limitOffsets();
    updateMinimap();
    e.preventDefault();
}

function onDragTouch(e) {
    if (!isDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStartX;
    const dy = e.touches[0].clientY - dragStartY;
    minimapOffsetX = dragStartOffsetX + dx;
    minimapOffsetY = dragStartOffsetY + dy;
    limitOffsets();
    updateMinimap();
    e.preventDefault();
}

function endDrag() {
    isDragging = false;
    const canvas = document.getElementById('minimapCanvas');
    if (canvas) canvas.style.cursor = 'grab';
}

function endDragTouch() {
    isDragging = false;
}

function handleMinimapClick(e) {
    const canvas = document.getElementById('minimapCanvas');
    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if (e.touches) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = e.clientX;
        clientY = e.clientY;
    }
    
    // Calcular coordenadas relativas al canvas
    const canvasX = clientX - rect.left;
    const canvasY = clientY - rect.top;
    
    // Verificar que el click está dentro del canvas
    if (canvasX < 0 || canvasX > rect.width || canvasY < 0 || canvasY > rect.height) {
        return;
    }
    
    const baseSize = 1500;
    const worldSize = 100000;
    
    // Obtener coordenadas del mapa base considerando zoom y offset
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const scaledCanvasX = canvasX * scaleX;
    const scaledCanvasY = canvasY * scaleY;
    
    // Coordenadas en el mapa base (0 a 1500)
    const mapBaseX = -minimapOffsetX + scaledCanvasX;
    const mapBaseY = -minimapOffsetY + scaledCanvasY;
    
    // Convertir a coordenadas del mundo
    const worldX = (mapBaseX / baseSize) * worldSize;
    const worldY = (mapBaseY / baseSize) * worldSize;
    
    // Buscar edificio cercano (radio de detección en píxeles del canvas visible)
    let closestBuilding = null;
    let minBuildingDist = 60;
    
    for (let b of buildings) {
        const buildingMapX = (b.x + b.w/2) / worldSize * baseSize;
        const buildingMapY = (b.y + b.h/2) / worldSize * baseSize;
        // Ajustar a coordenadas visibles
        const visibleBuildingX = buildingMapX + minimapOffsetX;
        const visibleBuildingY = buildingMapY + minimapOffsetY;
        const dist = Math.hypot(scaledCanvasX - visibleBuildingX, scaledCanvasY - visibleBuildingY);
        if (dist < minBuildingDist) {
            minBuildingDist = dist;
            closestBuilding = b;
        }
    }
    
    // Buscar enemigo cercano
    let closestEnemy = null;
    let minEnemyDist = 40;
    
    for (let spawner of caveSpawners) {
        const allEnemies = spawner.getAllEnemies();
        for (let e of allEnemies) {
            const enemyMapX = e.x / worldSize * baseSize;
            const enemyMapY = e.y / worldSize * baseSize;
            const visibleEnemyX = enemyMapX + minimapOffsetX;
            const visibleEnemyY = enemyMapY + minimapOffsetY;
            const dist = Math.hypot(scaledCanvasX - visibleEnemyX, scaledCanvasY - visibleEnemyY);
            if (dist < minEnemyDist) {
                minEnemyDist = dist;
                closestEnemy = e;
            }
        }
    }
    
    // Mostrar tooltip según lo encontrado
    if (closestBuilding && minBuildingDist < 60) {
        showBuildingTooltip(closestBuilding, clientX, clientY);
    } else if (closestEnemy && minEnemyDist < 40) {
        showEnemyTooltip(closestEnemy, clientX, clientY);
    } else {
        showCoordinateTooltip(worldX, worldY, clientX, clientY);
    }
    
    // Ocultar después de 4 segundos
    setTimeout(() => hideTooltip(), 4000);
}

function showBuildingTooltip(building, clientX, clientY) {
    const info = buildingInfo[building.name] || { 
        type: "desconocida", 
        description: "Una estructura misteriosa.", 
        vendors: "Desconocido", 
        details: "No hay información disponible."
    };
    const isFriendly = building.hasGuardians === true;
    
    let details = '';
    if (isFriendly) {
        details = `
            <p>🏪 <strong>Vendedores:</strong> ${info.vendors || "Ninguno"}</p>
            <p>🛒 <strong>Detalles:</strong> ${info.details || "Visita para descubrir sus productos."}</p>
        `;
    } else {
        details = `
            <p>👹 <strong>Enemigos:</strong> ${info.enemies || "Criaturas hostiles"}</p>
            <p>⚔️ <strong>Detalles:</strong> ${info.details || "Entra bajo tu propio riesgo."}</p>
        `;
        if (building.name === "Cueva de los peligros") {
            details += `<p>👑 <strong>Jefe:</strong> Guardián del Abismo (Nivel 10)</p>`;
        }
    }
    
    tooltipPanel.innerHTML = `
        <h4>🏛️ ${building.name}</h4>
        <p>📌 <strong>Tipo:</strong> ${isFriendly ? '🏠 Amiga' : '⚔️ Enemiga'}</p>
        <p>📖 <strong>Descripción:</strong> ${info.description}</p>
        ${details}
        <div class="detail-text">
            ℹ️ Coordenadas: (${Math.floor(building.x + building.w/2)}, ${Math.floor(building.y + building.h/2)})
        </div>
    `;
    
    positionTooltip(clientX, clientY);
}

function showEnemyTooltip(enemy, clientX, clientY) {
    let enemyType = "goblin";
    if (enemy.headEmoji === "👺") enemyType = "goblin";
    else if (enemy.headEmoji === "👹") enemyType = "orc";
    else if (enemy.isBoss) enemyType = "boss";
    else if (enemy.headEmoji === "🧙") enemyType = "darkMage";
    else if (enemy.headEmoji === "💀") enemyType = "skeleton";
    else if (enemy.headEmoji === "🐺") enemyType = "wolf";
    
    const info = enemyTypeInfo[enemyType] || { name: "Enemigo", description: "Criatura hostil", details: "Sin información adicional." };
    
    tooltipPanel.innerHTML = `
        <h4>👾 ${info.name} ${enemy.headEmoji || '👾'}</h4>
        <p>📖 <strong>Descripción:</strong> ${info.description}</p>
        <p>❤️ <strong>Vida:</strong> ${Math.floor(enemy.health)}/${enemy.maxHealth}</p>
        <p>⚔️ <strong>Daño:</strong> ${enemy.damage}</p>
        <p>⭐ <strong>Nivel:</strong> ${enemy.level}</p>
        ${enemy.isBoss ? '<p style="color:#ff8844;">👑 <strong>JEFE SUPREMO</strong> 👑</p>' : ''}
        <div class="detail-text">
            📖 ${info.details}<br>
            📍 Posición: (${Math.floor(enemy.x)}, ${Math.floor(enemy.y)})
        </div>
    `;
    
    positionTooltip(clientX, clientY);
}

function showCoordinateTooltip(worldX, worldY, clientX, clientY) {
    tooltipPanel.innerHTML = `
        <h4>🗺️ Explorando</h4>
        <p>📍 <strong>Coordenadas:</strong></p>
        <p>X: ${Math.floor(worldX)}</p>
        <p>Y: ${Math.floor(worldY)}</p>
        <div class="detail-text">
            ℹ️ Toca un edificio o enemigo para más información.
        </div>
    `;
    
    positionTooltip(clientX, clientY);
}

function positionTooltip(clientX, clientY) {
    tooltipPanel.style.display = 'block';
    let left = clientX + 15;
    let top = clientY - 30;
    
    const rect = tooltipPanel.getBoundingClientRect();
    if (left + rect.width > window.innerWidth) {
        left = clientX - rect.width - 15;
    }
    if (top + rect.height > window.innerHeight) {
        top = clientY - rect.height - 15;
    }
    if (top < 0) top = 10;
    if (left < 0) left = 10;
    
    tooltipPanel.style.left = left + 'px';
    tooltipPanel.style.top = top + 'px';
}

function hideTooltip() {
    if (tooltipPanel) {
        tooltipPanel.style.display = 'none';
    }
}

export function updateMinimap() {
    const canvas = document.getElementById('minimapCanvas');
    if (!canvas || !minimapPanel || minimapPanel.style.display !== 'flex') return;
    
    const ctx = canvas.getContext('2d');
    const baseSize = 1500;
    const worldSize = 100000;
    
    // Limpiar canvas
    ctx.fillStyle = '#1a1a2a';
    ctx.fillRect(0, 0, baseSize, baseSize);
    
    // Guardar estado
    ctx.save();
    
    // Aplicar transformación para zoom y offset
    ctx.translate(minimapOffsetX, minimapOffsetY);
    ctx.scale(minimapZoom, minimapZoom);
    
    // Dibujar cuadrícula
    if (minimapZoom > 0.2) {
        ctx.strokeStyle = '#2a2a4a';
        ctx.lineWidth = 1 / minimapZoom;
        const gridStep = 10000;
        const gridStepMap = (gridStep / worldSize) * baseSize;
        for (let x = 0; x < baseSize; x += gridStepMap) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, baseSize);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, x);
            ctx.lineTo(baseSize, x);
            ctx.stroke();
        }
    }
    
    // Dibujar edificios
    for (let b of buildings) {
        const x = (b.x + b.w/2) / worldSize * baseSize;
        const y = (b.y + b.h/2) / worldSize * baseSize;
        const w = (b.w / worldSize) * baseSize;
        const h = (b.h / worldSize) * baseSize;
        
        if (b.hasGuardians === true) {
            ctx.fillStyle = COLORS.friendlyBuilding;
        } else {
            ctx.fillStyle = COLORS.enemyBuilding;
        }
        ctx.fillRect(x - w/2, y - h/2, w, h);
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 1.5 / minimapZoom;
        ctx.strokeRect(x - w/2, y - h/2, w, h);
        
        if (minimapZoom > 0.6) {
            ctx.fillStyle = '#ffdd99';
            ctx.font = `${Math.max(8, 11 / minimapZoom)}px monospace`;
            ctx.textAlign = "center";
            let shortName = b.name;
            if (shortName.length > 12 && minimapZoom < 1.2) shortName = shortName.substring(0, 10) + "..";
            ctx.fillText(shortName, x, y + h/2 + 12);
        }
    }
    
    // Dibujar enemigos
    for (let spawner of caveSpawners) {
        const allEnemies = spawner.getAllEnemies();
        for (let e of allEnemies) {
            const x = e.x / worldSize * baseSize;
            const y = e.y / worldSize * baseSize;
            const size = Math.max(3, 7 / minimapZoom);
            
            if (e.isBoss) {
                ctx.fillStyle = COLORS.boss;
                ctx.beginPath();
                ctx.rect(x - size, y - size, size * 2, size * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = COLORS.enemy;
                ctx.beginPath();
                ctx.arc(x, y, size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
    
    // Dibujar guardianes
    if (window.guardiansManager && window.guardiansManager.guardians) {
        for (let g of window.guardiansManager.guardians) {
            const x = g.x / worldSize * baseSize;
            const y = g.y / worldSize * baseSize;
            const size = Math.max(3, 5 / minimapZoom);
            ctx.fillStyle = COLORS.guardian;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    // Dibujar jugador
    if (player) {
        const x = player.x / worldSize * baseSize;
        const y = player.y / worldSize * baseSize;
        const pulse = Math.sin(Date.now() * 0.008) * 2;
        const size = Math.max(6, 10 / minimapZoom) + pulse;
        
        ctx.fillStyle = COLORS.player;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 / minimapZoom;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.stroke();
    }
    
    ctx.restore();
}

export function openMinimap() {
    if (!minimapPanel) initMinimap();
    minimapPanel.style.display = 'flex';
    isOpen = true;
    
    centerOnPlayer();
    updateMinimap();
    
    if (window.minimapInterval) clearInterval(window.minimapInterval);
    window.minimapInterval = setInterval(() => {
        if (isOpen) updateMinimap();
        else clearInterval(window.minimapInterval);
    }, 300);
}

function centerOnPlayer() {
    if (!player) return;
    const baseSize = 1500;
    const worldSize = 100000;
    const playerMapX = (player.x / worldSize) * baseSize;
    const playerMapY = (player.y / worldSize) * baseSize;
    const canvas = document.getElementById('minimapCanvas');
    if (canvas && canvas.parentElement) {
        const container = canvas.parentElement;
        const containerRect = container.getBoundingClientRect();
        const centerX = containerRect.width / 2;
        const centerY = containerRect.height / 2;
        minimapOffsetX = centerX - playerMapX;
        minimapOffsetY = centerY - playerMapY;
        limitOffsets();
    }
}

export function closeMinimap() {
    if (minimapPanel) {
        minimapPanel.style.display = 'none';
    }
    isOpen = false;
    hideTooltip();
    if (window.minimapInterval) {
        clearInterval(window.minimapInterval);
        window.minimapInterval = null;
    }
}