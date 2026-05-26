import { WORLD_SIZE } from './main.js';

export class Building {
    constructor(x, y, width, height, doorX, doorY, interiorX, interiorY, name, enemyEmoji = null, hasGuardians = true) {
        this.x = x;
        this.y = y;
        this.w = width;
        this.h = height;
        this.doorX = doorX;
        this.doorY = doorY;
        this.interiorX = interiorX;
        this.interiorY = interiorY;
        this.name = name;
        this.enemyEmoji = enemyEmoji;
        this.hasGuardians = hasGuardians;
        this.shopKeeper = null;
        this.vendors = [];
        this.enemies = [];
        this.boss = null;
    }

    draw(ctx, cameraX, cameraY, isInside = false) {
        const sx = this.x - cameraX;
        const sy = this.y - cameraY;
        
        if (isInside) {
            if (this.name === "Cueva de los peligros") {
                ctx.fillStyle = "#2a1a0a";
                ctx.fillRect(sx, sy, this.w, this.h);
                ctx.fillStyle = "#4a3a2a";
                for (let i = 0; i < 400; i++) {
                    ctx.fillRect(sx + Math.random() * this.w, sy + Math.random() * this.h, 2, 2);
                }
                ctx.fillStyle = "#5a4a3a";
                for (let i = 0; i < 20; i++) {
                    const x = sx + 30 + i * 35;
                    ctx.beginPath();
                    ctx.moveTo(x, sy);
                    ctx.lineTo(x + 10, sy + 30);
                    ctx.lineTo(x - 10, sy + 30);
                    ctx.fill();
                }
                ctx.fillStyle = "#3a2a1a";
                for (let i = 0; i < 60; i++) {
                    ctx.beginPath();
                    ctx.ellipse(sx + 20 + i * 20, sy + this.h - 20, 12, 6, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = "#88aaff";
                for (let i = 0; i < 15; i++) {
                    ctx.beginPath();
                    ctx.moveTo(sx + 50 + i * 50, sy + 70);
                    ctx.lineTo(sx + 55 + i * 50, sy + 100);
                    ctx.lineTo(sx + 45 + i * 50, sy + 100);
                    ctx.fill();
                }
                ctx.fillStyle = "#aa4444";
                ctx.beginPath();
                ctx.ellipse(sx + this.w - 80, sy + this.h / 2, 40, 40, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#ffaa66";
                ctx.font = "bold 20px monospace";
                ctx.fillText("BOSS", sx + this.w - 100, sy + this.h / 2);
            } else if (this.name === "Cueva Goblin") {
                ctx.fillStyle = "#2a3a1a";
                ctx.fillRect(sx, sy, this.w, this.h);
                ctx.fillStyle = "#4a6a2a";
                for (let i = 0; i < 200; i++) {
                    ctx.fillRect(sx + Math.random() * this.w, sy + Math.random() * this.h, 2, 2);
                }
                ctx.fillStyle = "#88aa44";
                ctx.font = "24px monospace";
                for (let i = 0; i < 8; i++) {
                    ctx.fillText("👺", sx + 20 + i * 25, sy + 30);
                    ctx.fillText("👺", sx + 20 + i * 25, sy + this.h - 20);
                }
            } else if (this.name === "Cueva Orco") {
                ctx.fillStyle = "#3a2a1a";
                ctx.fillRect(sx, sy, this.w, this.h);
                ctx.fillStyle = "#6a4a2a";
                for (let i = 0; i < 200; i++) {
                    ctx.fillRect(sx + Math.random() * this.w, sy + Math.random() * this.h, 3, 3);
                }
                ctx.fillStyle = "#cc8844";
                ctx.font = "24px monospace";
                for (let i = 0; i < 8; i++) {
                    ctx.fillText("👹", sx + 20 + i * 25, sy + 30);
                    ctx.fillText("👹", sx + 20 + i * 25, sy + this.h - 20);
                }
            } else {
                ctx.fillStyle = "#3a2a1a";
                ctx.fillRect(sx, sy, this.w, this.h);
                ctx.fillStyle = "#aa8866";
                ctx.fillRect(sx + this.w/2 - 40, sy + this.h/2 - 30, 80, 60);
                ctx.fillStyle = "#ccaa88";
                ctx.fillRect(sx + this.w/2 - 30, sy + this.h/2 - 20, 60, 40);
                ctx.fillStyle = "#8b5a2b";
                ctx.beginPath();
                ctx.ellipse(sx + this.w/2, sy + this.h/2, 15, 10, 0, 0, Math.PI*2);
                ctx.fill();
                ctx.fillStyle = "#ddccaa";
                ctx.fillRect(sx + 10, sy + 60, 40, 30);
                ctx.fillStyle = "#aa8866";
                ctx.fillRect(sx + 15, sy + 65, 30, 20);
                ctx.fillStyle = "#6a4a2a";
                ctx.fillRect(sx + this.w - 50, sy + 40, 40, 80);
                ctx.fillStyle = "#aa8866";
                for (let i = 0; i < 3; i++) {
                    ctx.fillRect(sx + this.w - 45, sy + 50 + i*25, 30, 5);
                }
            }
        } else {
            ctx.fillStyle = "#8a6a4a";
            ctx.fillRect(sx, sy, this.w, this.h);
            ctx.fillStyle = "#5a3a2a";
            ctx.fillRect(sx + 5, sy + 5, this.w - 10, this.h - 10);
            
            ctx.fillStyle = "#aaccff";
            ctx.fillRect(sx + 20, sy + 20, 20, 20);
            ctx.fillRect(sx + this.w - 40, sy + 20, 20, 20);
            
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + this.w / 2, sy - 25);
            ctx.lineTo(sx + this.w, sy);
            ctx.fillStyle = "#aa7755";
            ctx.fill();
            
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + this.w / 2, sy - 25);
            ctx.lineTo(sx + this.w, sy);
            ctx.strokeStyle = "#6a4a2a";
            ctx.lineWidth = 2;
            ctx.stroke();
            
            ctx.fillStyle = "#c9a87b";
            ctx.fillRect(this.doorX - cameraX - 15, this.doorY - cameraY - 25, 30, 50);
            ctx.fillStyle = "#8b5a2b";
            ctx.fillRect(this.doorX - cameraX - 3, this.doorY - cameraY - 12, 6, 25);
            
            ctx.fillStyle = "#ffcc88";
            ctx.beginPath();
            ctx.arc(this.doorX - cameraX + 10, this.doorY - cameraY - 5, 3, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = "#ffdd99";
            ctx.font = "bold 12px monospace";
            ctx.shadowBlur = 2;
            ctx.shadowColor = "black";
            ctx.textAlign = "center";
            ctx.fillText(this.name, this.doorX - cameraX, this.doorY - cameraY - 30);
            ctx.textAlign = "left";
            ctx.shadowBlur = 0;
            
            if (this.name.includes("Cueva")) {
                ctx.font = "20px monospace";
                ctx.fillStyle = "#ffaa66";
                ctx.fillText(this.name === "Cueva Goblin" ? "👺" : (this.name === "Cueva Orco" ? "👹" : "🕳️"), 
                    this.doorX - cameraX - 25, this.doorY - cameraY - 15);
            }
        }
    }

    collides(px, py, radius) {
        if (Math.hypot(px - this.doorX, py - this.doorY) < 45) return false;
        const left = this.x, right = this.x + this.w;
        const top = this.y, bottom = this.y + this.h;
        const closestX = Math.max(left, Math.min(px, right));
        const closestY = Math.max(top, Math.min(py, bottom));
        const dx = px - closestX;
        const dy = py - closestY;
        return (dx * dx + dy * dy) < radius * radius;
    }

    atDoor(px, py) {
        return Math.hypot(px - this.doorX, py - this.doorY) < 35;
    }
}

export function initBuildings() {
    const buildings = [];
    
    // Casa (centro)
    buildings.push(new Building(
        WORLD_SIZE / 2 - 150, WORLD_SIZE / 2 - 100, 300, 200,
        WORLD_SIZE / 2, WORLD_SIZE / 2 - 100,
        WORLD_SIZE / 2 - 50, WORLD_SIZE / 2 - 20,
        "Casa", null, true
    ));
    
    // Cueva antigua (a la derecha de la casa)
    buildings.push(new Building(
        WORLD_SIZE / 2 + 250, WORLD_SIZE / 2 - 80, 160, 140,
        WORLD_SIZE / 2 + 330, WORLD_SIZE / 2 - 80,
        WORLD_SIZE / 2 + 290, WORLD_SIZE / 2,
        "Cueva antigua", null, true
    ));
    
    // Cueva de los peligros (jefe - muy abajo a la derecha)
    buildings.push(new Building(
        WORLD_SIZE / 2 + 500, WORLD_SIZE / 2 + 400, 400, 400,
        WORLD_SIZE / 2 + 590, WORLD_SIZE / 2 + 400,
        WORLD_SIZE / 2 + 550, WORLD_SIZE / 2 + 440,
        "Cueva de los peligros", null, false
    ));
    
    // Cueva Goblin (arriba a la izquierda, muy lejos)
    buildings.push(new Building(
        WORLD_SIZE / 2 - 500, WORLD_SIZE / 2 - 450, 200, 180,
        WORLD_SIZE / 2 - 400, WORLD_SIZE / 2 - 450,
        WORLD_SIZE / 2 - 430, WORLD_SIZE / 2 - 360,
        "Cueva Goblin", "👺", false
    ));
    
    // Cueva Orco (izquierda, entre casa y cueva goblin)
    buildings.push(new Building(
        WORLD_SIZE / 2 - 750, WORLD_SIZE / 2 - 200, 220, 190,
        WORLD_SIZE / 2 - 640, WORLD_SIZE / 2 - 200,
        WORLD_SIZE / 2 - 680, WORLD_SIZE / 2 - 120,
        "Cueva Orco", "👹", false
    ));
    
    return buildings;
}