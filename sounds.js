// sounds.js - Reproduce archivos de audio desde el directorio raíz
// Asegúrate de tener los siguientes archivos en la misma carpeta:
// damage.mp3, power.mp3, death.mp3, levelup.mp3, shop.mp3, crit.mp3

function playSound(filename, volume = 0.3) {
    try {
        const audio = new Audio(filename);
        audio.volume = volume;
        audio.play().catch(e => console.log("Audio error:", e));
    } catch (e) {
        console.log("Error playing sound:", e);
    }
}

export function playDamage() {
    playSound('damage.mp3', 0.25);
}

export function playPower() {
    playSound('power.mp3', 0.3);
}

export function playDeath() {
    playSound('death.mp3', 0.4);
}

export function playLevelUp() {
    playSound('levelup.mp3', 0.35);
}

export function playShop() {
    playSound('shop.mp3', 0.2);
}

export function playCrit() {
    playSound('crit.mp3', 0.3);
}