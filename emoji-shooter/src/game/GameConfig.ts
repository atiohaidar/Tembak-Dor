/**
 * Centralized game configuration constants
 * Untuk memudahkan tuning dan reusability
 */

// ==================== PLAYER ====================
export const PLAYER = {
    EMOJI: "👆",
    FONT_SIZE: "40px",

    // Physics
    HITBOX_SIZE: 30,
    HITBOX_OFFSET: 5,
    MOVE_SPEED: 300,

    // Visual Effects
    GLOW: {
        COLOR: 0x00ffff,
        ALPHA_INNER: 0.3,
        ALPHA_OUTER: 0.2,
        SIZE_MIN: 30,
        SIZE_MAX: 45,
        PULSE_DURATION: 800
    },

    // Trail
    TRAIL: {
        SPEED: 100,
        LIFESPAN: 300,
        FREQUENCY: 50
    }
} as const;

// ==================== BULLET ====================
export const BULLET = {
    EMOJI: "🔵",
    FONT_SIZE: "24px",
    SPEED: 600,

    // Physics
    HITBOX_RADIUS: 8,
    HITBOX_OFFSET: 4,

    // Trail Effect
    TRAIL: {
        MAX_LENGTH: 8,
        COLOR_START: { r: 255, g: 255, b: 0 },    // Yellow
        COLOR_END: { r: 255, g: 100, b: 0 },      // Orange
        MAX_THICKNESS: 4,
        ALPHA: 0.6
    }
} as const;

// ==================== ENEMY ====================
export const ENEMY = {
    EMOJI: "👾",
    FONT_SIZE: "36px",
    SPAWN_SPEED_Y: 150,

    // Physics
    HITBOX_SIZE: 30,
    HITBOX_OFFSET: 2,

    // Animation
    WOBBLE: {
        ANGLE: 5,
        SCALE_MIN: 0.9,
        SCALE_MAX: 1.1,
        DURATION: 500
    }
} as const;

// ==================== EFFECTS ====================
export const EFFECTS = {
    // Screen Shake Intensity
    SHAKE: {
        LIGHT: { duration: 50, intensity: 0.002 },
        MEDIUM: { duration: 150, intensity: 0.01 },
        HEAVY: { duration: 400, intensity: 0.02 }
    },

    // Explosion
    EXPLOSION: {
        PARTICLE_COUNT: 50,
        LIFESPAN: 800,
        SPEED_MIN: 100,
        SPEED_MAX: 300,
        GRAVITY_Y: 100
    },

    // Muzzle Flash
    MUZZLE_FLASH: {
        RADIUS: 12,
        COLOR: 0xffff00,
        ALPHA: 0.9,
        DURATION: 80
    },

    // Damage
    DAMAGE: {
        FLASH_DURATION: 200,
        FLASH_COLOR: { r: 255, g: 0, b: 0 }
    }
} as const;

// ==================== UI ====================
export const UI = {
    FONT_FAMILY: '"Press Start 2P"',

    HUD_HEIGHT: 60,

    COLORS: {
        PANEL_BG: 0x000000,
        PANEL_ALPHA: 0.8,
        PROGRESS_BAR_BG: 0x333333,
        PROGRESS_BAR_FILL: 0x00ff00,
        PROGRESS_BAR_BORDER: 0xffffff
    },

    ICONS: {
        HEART: "❤️"
    },

    SCORE: {
        FONT_SIZE: "20px",
        COLOR: "#fff",
        POP_SCALE: 1.5,
        POP_DURATION: 200
    },

    LIVES: {
        FONT_SIZE: "24px",
        COLOR: "#ff4444"
    },

    FLOATING_TEXT: {
        FONT_SIZE: "20px",
        COLOR: "#ffff00",
        RISE_DISTANCE: 50,
        DURATION: 800
    }
} as const;

// ==================== GAME ====================
export const GAME = {
    SPAWN_INTERVAL: 1800,  // ms between enemy spawns (base) - lebih lambat di awal
    KILL_SCORE: 10,
    STARTING_LIVES: 3,

    // Wave System
    WAVE: {
        ENEMIES_PER_WAVE: 8,             // lebih sedikit musuh per wave
        SPAWN_RATE_DECREASE: 80,         // ms lebih cepat per wave (gradual)
        MIN_SPAWN_INTERVAL: 500,         // fastest spawn rate
        ENEMY_SPEED_INCREASE: 15,        // lebih lambat peningkatan kecepatan
        BOSS_EVERY_N_WAVES: 5
    },

    // Combo System
    COMBO: {
        DECAY_TIME: 2500,                // lebih lama decay untuk casual play
        MAX_MULTIPLIER: 10,
        MULTIPLIERS: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    }
} as const;

// ==================== POWER-UPS ====================
export const POWERUPS = {
    DROP_CHANCE: 0.2,               // 20% chance to drop on kill
    DURATION: 5000,                 // how long effect lasts
    FALL_SPEED: 100,

    TYPES: {
        DOUBLE_SHOT: {
            emoji: "🔫",
            color: 0x00ff00,
            duration: 8000
        },
        SHIELD: {
            emoji: "🛡️",
            color: 0x00ffff,
            duration: 5000
        },
        SPEED_BOOST: {
            emoji: "⚡",
            color: 0xffff00,
            duration: 6000,
            multiplier: 1.5
        },
        BOMB: {
            emoji: "💣",
            color: 0xff0000,
            duration: 0  // instant effect
        },
        TIME_FREEZE: {
            emoji: "⏱️",
            color: 0xff00ff,
            duration: 3000,
            slowFactor: 0.3  // enemies move at 30% speed
        },
        MULTI_SHOT: {
            emoji: "🎯",
            color: 0xff8800,
            duration: 6000,
            bulletCount: 3,
            spreadAngle: 0.3  // radians
        },
        EXTRA_LIFE: {
            emoji: "❤️",
            color: 0xff4444,
            duration: 0  // instant effect
        }
    }
} as const;

// ==================== ENEMY VARIANTS ====================
export const ENEMY_VARIANTS = {
    BASIC: {
        emoji: "👾",
        hp: 1,
        score: 10,
        speed: 150
    },
    ZIGZAG: {
        emoji: "👻",
        hp: 1,
        score: 15,
        speed: 120,
        zigzagAmplitude: 80,
        zigzagFrequency: 2
    },
    TANK: {
        emoji: "👹",
        hp: 3,
        score: 30,
        speed: 80,
        fontSize: "48px"
    },
    SHOOTER: {
        emoji: "👽",
        hp: 2,
        score: 25,
        speed: 100,
        shootInterval: 2000,
        bulletSpeed: 200
    }
} as const;

// ==================== BOSS ====================
export const BOSS = {
    emoji: "🤖",
    fontSize: "80px",
    hp: 50,
    score: 500,
    speed: 30,

    ATTACKS: {
        BURST: { bulletCount: 8, interval: 3000 },
        LASER: { width: 40, duration: 1500 },
        SUMMON: { enemyCount: 4, interval: 5000 }
    },

    HEALTH_BAR: {
        width: 200,
        height: 20,
        yOffset: -60,
        bgColor: 0x333333,
        fgColor: 0xff0000
    }
} as const;

// ==================== COIN ====================
export const COIN = {
    EMOJI: "🪙",
    FONT_SIZE: "20px",
    DROP_CHANCE: 0.4,       // 40% chance to drop on enemy kill
    VALUE_MIN: 1,
    VALUE_MAX: 3,
    FALL_SPEED: 120
} as const;

// ==================== SHOP ====================
export const SHOP = {
    ITEMS: {
        EXTRA_LIFE: {
            id: "extra_life",
            name: "Extra Life",
            emoji: "❤️",
            price: 50,
            description: "+1 starting life"
        },
        SHIELD_START: {
            id: "shield_start",
            name: "Shield Start",
            emoji: "🛡️",
            price: 30,
            description: "Start with shield"
        },
        COIN_MAGNET: {
            id: "coin_magnet",
            name: "Coin Magnet",
            emoji: "🧲",
            price: 40,
            description: "+50% coin drops"
        },
        RAPID_FIRE: {
            id: "rapid_fire",
            name: "Rapid Fire",
            emoji: "🔥",
            price: 60,
            description: "Faster shooting"
        },
        BIG_BULLETS: {
            id: "big_bullets",
            name: "Big Bullets",
            emoji: "🎱",
            price: 45,
            description: "Larger bullets"
        }
    }
} as const;

