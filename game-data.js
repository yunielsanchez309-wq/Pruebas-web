// game-data.js - Datos centralizados del juego

// ==================== ITEMS ====================
export const itemsDB = {
    // Alimentos (stackable)
    apple: {
        id: 'apple', name: 'Manzana', icon: '🍎', type: 'food', price: 15,
        stackable: true, maxStack: 20,
        description: '🍽️ Fruta fresca que regenera vida.',
        buff: { type: 'healthRegen', amount: 5, duration: 10, remaining: 10 }
    },
    bread: {
        id: 'bread', name: 'Pan', icon: '🍞', type: 'food', price: 12,
        stackable: true, maxStack: 20,
        description: '🍽️ Pan artesanal para recuperar maná.',
        buff: { type: 'manaRegen', amount: 3, duration: 10, remaining: 10 }
    },
    cheese: {
        id: 'cheese', name: 'Queso', icon: '🧀', type: 'food', price: 20,
        stackable: true, maxStack: 20,
        description: '🍽️ Queso añejo, regenera vida rápidamente.',
        buff: { type: 'healthRegen', amount: 8, duration: 8, remaining: 8 }
    },
    
    // Pociones (stackable)
    potionHealth: {
        id: 'potionHealth', name: 'Poción de vida', icon: '🧪', type: 'potion',
        effect: 'health', value: 40, price: 50,
        stackable: true, maxStack: 10,
        description: '🧪 Restaura 40 puntos de vida instantáneamente.'
    },
    potionMana: {
        id: 'potionMana', name: 'Poción de maná', icon: '🔮', type: 'potion',
        effect: 'mana', value: 35, price: 45,
        stackable: true, maxStack: 10,
        description: '🔮 Restaura 35 puntos de maná instantáneamente.'
    },
    potionGreaterHealth: {
        id: 'potionGreaterHealth', name: 'Poción mayor de vida', icon: '💊', type: 'potion',
        effect: 'health', value: 80, price: 90,
        stackable: true, maxStack: 10,
        description: '💊 Restaura 80 puntos de vida. ¡Poderosa!'
    },
    
    // Equipo (NO stackable - son únicos)
    wizardHat: {
        id: 'wizardHat', name: 'Sombrero del brujo DEATHBRY', icon: '🧙',
        type: 'armor', slot: 'head', price: 300,
        stackable: false,
        description: '🧙 Un sombrero legendario imbuido con magia ancestral.',
        stats: { health: 65, mana: 60, damage: 30, absorption: 50, manaRegen: 8, healthRegen: 3, speed: 50 }
    },
    hoodOfShadows: {
        id: 'hoodOfShadows', name: 'Capucha sombría', icon: '😈',
        type: 'armor', slot: 'head', price: 150,
        stackable: false,
        description: '😈 Capucha que te permite moverte sigilosamente.',
        stats: { health: 30, mana: 20, damage: 15, absorption: 10, speed: 20 }
    },
    nightCloak: {
        id: 'nightCloak', name: 'Capa de la noche', icon: '🌙',
        type: 'armor', slot: 'back', price: 100,
        stackable: false,
        description: '🌙 Capa oscura que absorbe la luz de la luna.',
        stats: { health: 5, mana: 15, damage: 4, absorption: 2, manaRegen: 2 }
    },
    capeOfWinds: {
        id: 'capeOfWinds', name: 'Capa de los vientos', icon: '💨',
        type: 'armor', slot: 'back', price: 120,
        stackable: false,
        description: '💨 Te otorga velocidad y agilidad.',
        stats: { health: 10, mana: 5, speed: 35, absorption: 5 }
    },
    leatherBoots: {
        id: 'leatherBoots', name: 'Botas veloces', icon: '👢',
        type: 'armor', slot: 'feet', price: 80,
        stackable: false,
        description: '👢 Botas de cuero encantadas con velocidad.',
        stats: { health: 10, mana: 0, damage: 1, absorption: 3, speed: 50 }
    },
    bootsOfTitan: {
        id: 'bootsOfTitan', name: 'Botas del titán', icon: '🥾',
        type: 'armor', slot: 'feet', price: 200,
        stackable: false,
        description: '🥾 Botas pesadas que otorgan gran resistencia.',
        stats: { health: 40, absorption: 15, speed: -10 }
    },
    robeOfMagi: {
        id: 'robeOfMagi', name: 'Túnica del mago', icon: '👘',
        type: 'armor', slot: 'chest', price: 180,
        stackable: false,
        description: '👘 Túnica tejida con hilos de maná puro.',
        stats: { health: 25, mana: 40, manaRegen: 5, damage: 10 }
    },
    ringOfPower: {
        id: 'ringOfPower', name: 'Anillo de poder', icon: '💍',
        type: 'armor', slot: 'fingers', price: 250,
        stackable: false,
        description: '💍 Un anillo que aumenta todas tus estadísticas.',
        stats: { health: 20, mana: 20, damage: 12, absorption: 8, speed: 15 }
    }
};

// ==================== PODERES ====================
export const powersDB = {
    explosion: {
        id: 'explosion',
        name: 'Explosión Arcana',
        icon: '💥',
        description: 'Causa una explosión en área que daña a todos los enemigos en un radio de 90px.',
        manaCost: 25,
        cooldown: 2.2,
        baseDamage: 48,
        radius: 90,
        animation: 'explosion'
    },
    ray: {
        id: 'ray',
        name: 'Rayo de Luz',
        icon: '⚡',
        description: 'Dispara un rayo al enemigo más cercano (máx 700px). Daño concentrado.',
        manaCost: 15,
        cooldown: 1.5,
        baseDamage: 68,
        maxDistance: 700,
        animation: 'lightning'
    }
};

// ==================== EDIFICIOS ====================
export const buildingsDB = {
    house: {
        id: 'house',
        name: 'Casa',
        description: 'Un hogar cálido y acogedor. Aquí puedes encontrar vendedores amigables.',
        width: 300,
        height: 200,
        interiorSize: { w: 300, h: 200 },
        doorOffset: { x: 0, y: -100 },
        interiorOffset: { x: -50, y: -20 },
        vendorCount: 2
    },
    ancientCave: {
        id: 'ancientCave',
        name: 'Cueva antigua',
        description: 'Una cueva misteriosa que guarda secretos ancestrales.',
        width: 160,
        height: 140,
        interiorSize: { w: 160, h: 140 },
        doorOffset: { x: 80, y: 0 },
        interiorOffset: { x: 40, y: 20 }
    },
    dangerCave: {
        id: 'dangerCave',
        name: 'Cueva de los peligros',
        description: '⚠️ ¡Peligro! La guarida del jefe. Enemigos poderosos te esperan.',
        width: 400,
        height: 400,
        interiorSize: { w: 400, h: 400 },
        doorOffset: { x: 90, y: 0 },
        interiorOffset: { x: 50, y: 40 },
        isDungeon: true
    },
    goblinCave: {
        id: 'goblinCave',
        name: 'Cueva Goblin',
        description: '👺 Una cueva infestada de goblins. ¡Cuidado con sus trampas!',
        width: 200,
        height: 180,
        interiorSize: { w: 200, h: 180 },
        doorOffset: { x: 0, y: -90 },
        interiorOffset: { x: -30, y: -10 },
        enemyEmoji: '👺'
    },
    orcCave: {
        id: 'orcCave',
        name: 'Cueva Orco',
        description: '👹 Guarida de orcos. Bestias fuertes y resistentes.',
        width: 220,
        height: 190,
        interiorSize: { w: 220, h: 190 },
        doorOffset: { x: 0, y: -95 },
        interiorOffset: { x: -35, y: -15 },
        enemyEmoji: '👹'
    }
};

// ==================== ENEMIGOS (BESTIARIO) ====================
export const enemiesDB = {
    goblin: {
        id: 'goblin',
        name: 'Goblin',
        icon: '👺',
        emoji: '👺',
        baseHealth: 80,
        baseDamage: 12,
        baseSpeed: 110,
        baseXP: 20,
        description: 'Una criatura pequeña pero agresiva. Ataca en grupo y es escurridiza.',
        previewColor: '#3a6a3a'
    },
    orc: {
        id: 'orc',
        name: 'Orco',
        icon: '👹',
        emoji: '👹',
        baseHealth: 150,
        baseDamage: 20,
        baseSpeed: 85,
        baseXP: 35,
        description: 'Un guerrero corpulento con gran resistencia. Sus golpes son poderosos.',
        previewColor: '#6a3a2a'
    },
    darkMage: {
        id: 'darkMage',
        name: 'Mago Oscuro',
        icon: '🧙',
        emoji: '🧙',
        baseHealth: 100,
        baseDamage: 25,
        baseSpeed: 95,
        baseXP: 40,
        description: 'Lanza hechizos desde la distancia. Peligroso si no se le detiene rápido.',
        previewColor: '#3a2a6a'
    },
    skeleton: {
        id: 'skeleton',
        name: 'Esqueleto',
        icon: '💀',
        emoji: '💀',
        baseHealth: 90,
        baseDamage: 15,
        baseSpeed: 100,
        baseXP: 25,
        description: '💀 Un esqueleto reanimado. Frágil pero rápido.',
        previewColor: '#aaaaaa'
    },
    wolf: {
        id: 'wolf',
        name: 'Lobo',
        icon: '🐺',
        emoji: '🐺',
        baseHealth: 70,
        baseDamage: 18,
        baseSpeed: 130,
        baseXP: 22,
        description: '🐺 Lobo salvaje que ataca en manada. Muy veloz.',
        previewColor: '#8a8a6a'
    },
    boss: {
        id: 'boss',
        name: 'Guardián del Abismo',
        icon: '👑',
        emoji: '👑',
        baseHealth: 500,
        baseDamage: 30,
        baseSpeed: 60,
        baseXP: 300,
        description: '👑 El jefe supremo de esta mazmorra. Enfréntalo con todo tu poder.',
        previewColor: '#6a1a1a'
    }
};

// Función para obtener vista previa del enemigo
export function getEnemyPreview(enemyId) {
    return enemiesDB[enemyId] || null;
}

// ==================== VENDEDORES ====================
export const vendorInventories = {
    foodVendor: {
        name: 'Vendedor de alimentos',
        items: ['apple', 'bread', 'cheese']
    },
    potionVendor: {
        name: 'Alquimista',
        items: ['potionHealth', 'potionMana', 'potionGreaterHealth']
    },
    gearVendor: {
        name: 'Equipador',
        items: ['wizardHat', 'nightCloak', 'leatherBoots', 'hoodOfShadows', 'capeOfWinds', 'robeOfMagi']
    },
    rareVendor: {
        name: 'Vendedor raro',
        items: ['ringOfPower', 'bootsOfTitan', 'potionGreaterHealth']
    }
};

// Función helper para obtener item por ID
export function getItemById(id) {
    return itemsDB[id] ? { ...itemsDB[id] } : null;
}

// Función helper para obtener descripción formateada del item
export function getItemDescription(item) {
    if (!item) return '';
    
    let desc = item.description || '';
    
    if (item.type === 'armor' && item.stats) {
        desc += '\n\n📊 Estadísticas:';
        if (item.stats.health) desc += `\n❤️ +${item.stats.health} Vida`;
        if (item.stats.mana) desc += `\n✨ +${item.stats.mana} Maná`;
        if (item.stats.damage) desc += `\n⚔️ +${item.stats.damage} Daño`;
        if (item.stats.absorption) desc += `\n🛡️ +${item.stats.absorption} Absorción`;
        if (item.stats.speed) desc += `\n🏃 ${item.stats.speed > 0 ? '+' : ''}${item.stats.speed} Velocidad`;
        if (item.stats.manaRegen) desc += `\n💙 +${item.stats.manaRegen} Regen maná/s`;
        if (item.stats.healthRegen) desc += `\n💚 +${item.stats.healthRegen} Regen vida/s`;
    }
    
    if (item.type === 'potion') {
        desc += `\n💊 Restaura ${item.value} de ${item.effect === 'health' ? 'vida' : 'maná'}.`;
    }
    
    if (item.type === 'food') {
        desc += `\n🍽️ Efecto: ${item.buff.type === 'healthRegen' ? 'Regenera vida' : 'Regenera maná'} +${item.buff.amount}/seg durante ${item.buff.duration}s.`;
    }
    
    return desc;
}