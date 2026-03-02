import { Entity, Vector, EnemySubType } from './types';
import { TILE_SIZE, COLORS, SCREEN_HEIGHT } from './constants';

export class LevelGenerator {
  static generate(level: number): Entity[] {
    const isKingLevel = level % 20 === 0;
    if (isKingLevel) {
      return this.generateKingArena(level);
    }

    const isBossLevel = level % 5 === 0;
    if (isBossLevel) {
      return this.generateBossArena(level);
    }

    const entities: Entity[] = [];
    const levelWidth = 2000 + level * 500;
    const groundY = SCREEN_HEIGHT - TILE_SIZE * 2;

    // 1. Generate Ground
    for (let x = 0; x < levelWidth; x += TILE_SIZE) {
      // Create gaps
      if (x > 400 && Math.random() < 0.15 + (level * 0.02)) {
        x += TILE_SIZE * 2; // Gap size
        continue;
      }

      entities.push({
        id: `ground-${x}`,
        type: 'platform',
        pos: { x, y: groundY },
        vel: { x: 0, y: 0 },
        width: TILE_SIZE,
        height: TILE_SIZE * 2,
        color: COLORS.PLATFORM,
      });
    }

    // 2. Generate Platforms
    for (let x = 300; x < levelWidth - 400; x += TILE_SIZE * 4) {
      if (Math.random() < 0.6) {
        const height = groundY - TILE_SIZE * (2 + Math.floor(Math.random() * 4));
        const width = TILE_SIZE * (2 + Math.floor(Math.random() * 3));
        
        for (let i = 0; i < width; i += TILE_SIZE) {
          entities.push({
            id: `platform-${x}-${i}`,
            type: 'platform',
            pos: { x: x + i, y: height },
            vel: { x: 0, y: 0 },
            width: TILE_SIZE,
            height: TILE_SIZE / 2,
            color: COLORS.PLATFORM,
          });
        }

        // Add coins on platforms
        if (Math.random() < 0.7) {
          entities.push({
            id: `coin-${x}`,
            type: 'coin',
            pos: { x: x + width / 2 - 10, y: height - 30 },
            vel: { x: 0, y: 0 },
            width: 20,
            height: 20,
            color: COLORS.COIN,
          });
        }
      }
    }

    // 3. Generate Enemies
    const baseEnemyCount = 5 + Math.floor(level / 10) * 10;
    const enemyCount = baseEnemyCount + Math.floor(Math.random() * 5);
    
    for (let i = 0; i < enemyCount; i++) {
      const x = 600 + Math.random() * (levelWidth - 1000);
      const enemyTypeRoll = Math.random();
      let subType: EnemySubType = 'swordsman';
      let health = 1 + Math.floor(level / 5);
      let color = COLORS.ENEMY;
      let isFlying = false;

      if (level >= 5 && enemyTypeRoll > 0.8) {
        subType = 'archer';
        color = '#A52A2A'; // Brown for archers
      } else if (level >= 10 && enemyTypeRoll > 0.6) {
        subType = 'spearman';
        color = '#708090'; // Slate for spearmen
      } else if (level >= 15 && enemyTypeRoll > 0.4) {
        subType = 'musketeer';
        color = '#4682B4'; // Steel blue for musketeers
      } else if (level >= 25 && enemyTypeRoll > 0.2) {
        subType = 'valkyrie';
        color = '#FFD700'; // Gold for valkyries
        isFlying = true;
      }

      entities.push({
        id: `enemy-${level}-${i}`,
        type: 'enemy',
        subType,
        pos: { x, y: isFlying ? groundY - 200 : groundY - TILE_SIZE },
        vel: { x: -1.5 - (level * 0.1), y: 0 },
        width: TILE_SIZE,
        height: TILE_SIZE,
        color,
        health,
        maxHealth: health,
        isFlying,
        shootCooldown: 120 - Math.min(60, level * 2),
        shootTimer: Math.random() * 60,
      });
    }

    // 4. Generate Vines
    for (let x = 800; x < levelWidth - 600; x += TILE_SIZE * 12) {
      if (Math.random() < 0.4) {
        entities.push({
          id: `vine-${x}`,
          type: 'vine',
          pos: { x, y: 50 },
          vel: { x: 0, y: 0 },
          width: 10,
          height: 300,
          color: '#228B22',
        });
      }
    }

    // 5. Goal
    entities.push({
      id: 'goal',
      type: 'goal',
      pos: { x: levelWidth - 150, y: groundY - TILE_SIZE * 3 },
      vel: { x: 0, y: 0 },
      width: TILE_SIZE * 3,
      height: TILE_SIZE * 3,
      color: COLORS.GOAL,
    });

    return entities;
  }

  static generateBossArena(level: number): Entity[] {
    const entities: Entity[] = [];
    const arenaWidth = 1500;
    const groundY = SCREEN_HEIGHT - TILE_SIZE * 2;

    // Ground
    for (let x = 0; x < arenaWidth; x += TILE_SIZE) {
      entities.push({
        id: `boss-ground-${x}`,
        type: 'platform',
        pos: { x, y: groundY },
        vel: { x: 0, y: 0 },
        width: TILE_SIZE,
        height: TILE_SIZE * 2,
        color: COLORS.PLATFORM,
      });
    }

    // Vertical Platforms (Donkey Kong style)
    const layers = 4;
    const layerHeight = 150;
    for (let i = 1; i <= layers; i++) {
      const y = groundY - i * layerHeight;
      const width = arenaWidth * 0.7;
      const xStart = (i % 2 === 0) ? 0 : arenaWidth - width;
      
      for (let x = 0; x < width; x += TILE_SIZE) {
        entities.push({
          id: `boss-platform-${i}-${x}`,
          type: 'platform',
          pos: { x: xStart + x, y },
          vel: { x: 0, y: 0 },
          width: TILE_SIZE,
          height: TILE_SIZE / 2,
          color: COLORS.PLATFORM,
        });
      }

      // Add vine to connect layers
      const vineX = (i % 2 === 0) ? width - 50 : arenaWidth - width + 50;
      entities.push({
        id: `boss-vine-${i}`,
        type: 'vine',
        pos: { x: vineX, y: y },
        vel: { x: 0, y: 0 },
        width: 10,
        height: layerHeight + 20,
        color: '#228B22',
      });
    }

    // Boss at the top
    const bossNames = ['Cristóbal Colón', 'Nicolás de Ovando', 'Francisco de Bobadilla', 'Diego Colón', 'Hernán Cortés'];
    const bossName = bossNames[(Math.floor(level / 5) - 1) % bossNames.length];
    const topY = groundY - layers * layerHeight;
    const bossX = (layers % 2 === 0) ? 100 : arenaWidth - 300;

    entities.push({
      id: `boss-${level}`,
      type: 'boss',
      pos: { x: bossX, y: topY - TILE_SIZE * 2 },
      vel: { x: -1, y: 0 },
      width: TILE_SIZE * 2,
      height: TILE_SIZE * 2,
      color: '#FF0000',
      health: 10 + level * 2,
      maxHealth: 10 + level * 2,
      name: bossName,
    });

    // Goal behind the boss or at the very top
    entities.push({
      id: 'goal',
      type: 'goal',
      pos: { x: (layers % 2 === 0) ? 0 : arenaWidth - 150, y: topY - TILE_SIZE * 3 },
      vel: { x: 0, y: 0 },
      width: TILE_SIZE * 3,
      height: TILE_SIZE * 3,
      color: COLORS.GOAL,
    });

    return entities;
  }

  static generateKingArena(level: number): Entity[] {
    const entities: Entity[] = [];
    const arenaWidth = 2500;
    const groundY = SCREEN_HEIGHT - TILE_SIZE * 2;

    // Ground
    for (let x = 0; x < arenaWidth; x += TILE_SIZE) {
      entities.push({
        id: `king-ground-${x}`,
        type: 'platform',
        pos: { x, y: groundY },
        vel: { x: 0, y: 0 },
        width: TILE_SIZE,
        height: TILE_SIZE * 2,
        color: COLORS.PLATFORM,
      });
    }

    // Vertical Platforms (More complex Donkey Kong style)
    const layers = 6;
    const layerHeight = 150;
    for (let i = 1; i <= layers; i++) {
      const y = groundY - i * layerHeight;
      const width = arenaWidth * 0.8;
      const xStart = (i % 2 === 0) ? 0 : arenaWidth - width;
      
      for (let x = 0; x < width; x += TILE_SIZE) {
        entities.push({
          id: `king-platform-${i}-${x}`,
          type: 'platform',
          pos: { x: xStart + x, y },
          vel: { x: 0, y: 0 },
          width: TILE_SIZE,
          height: TILE_SIZE / 2,
          color: COLORS.PLATFORM,
        });
      }

      // Add vines
      const vineX1 = xStart + 100;
      const vineX2 = xStart + width - 100;
      entities.push({
        id: `king-vine-${i}-1`,
        type: 'vine',
        pos: { x: vineX1, y: y },
        vel: { x: 0, y: 0 },
        width: 10,
        height: layerHeight + 20,
        color: '#228B22',
      });
      entities.push({
        id: `king-vine-${i}-2`,
        type: 'vine',
        pos: { x: vineX2, y: y },
        vel: { x: 0, y: 0 },
        width: 10,
        height: layerHeight + 20,
        color: '#228B22',
      });
    }

    // King at the top
    const kingNames = ['Rey Carlos I', 'Rey Felipe II', 'Rey Fernando el Católico'];
    const kingName = kingNames[(Math.floor(level / 20) - 1) % kingNames.length];
    const topY = groundY - layers * layerHeight;
    const kingX = arenaWidth / 2 - TILE_SIZE;

    entities.push({
      id: `king-${level}`,
      type: 'king',
      pos: { x: kingX, y: topY - TILE_SIZE * 3 },
      vel: { x: 0, y: 0 },
      width: TILE_SIZE * 3,
      height: TILE_SIZE * 3,
      color: '#FFD700', // Gold color for King
      health: 50 + level,
      maxHealth: 50 + level,
      name: kingName,
    });

    // Subordinates (50 enemies)
    // We'll place some initially, and the engine will spawn more
    for (let i = 0; i < 15; i++) {
      const layer = Math.floor(Math.random() * layers);
      const x = Math.random() * arenaWidth;
      const subTypes: EnemySubType[] = ['swordsman', 'archer', 'spearman', 'musketeer', 'valkyrie'];
      const subType = subTypes[Math.floor(Math.random() * subTypes.length)];
      const isFlying = subType === 'valkyrie';

      entities.push({
        id: `subordinate-${i}`,
        type: 'enemy',
        subType,
        pos: { x, y: isFlying ? groundY - layer * layerHeight - 200 : groundY - layer * layerHeight - TILE_SIZE },
        vel: { x: (Math.random() - 0.5) * 4, y: 0 },
        width: TILE_SIZE,
        height: TILE_SIZE,
        color: subType === 'archer' ? '#A52A2A' : (subType === 'musketeer' ? '#4682B4' : (subType === 'valkyrie' ? '#FFD700' : COLORS.ENEMY)),
        health: 2,
        maxHealth: 2,
        isFlying,
        shootCooldown: 120,
        shootTimer: Math.random() * 60,
      });
    }

    // Goal
    entities.push({
      id: 'goal',
      type: 'goal',
      pos: { x: arenaWidth - 150, y: topY - TILE_SIZE * 3 },
      vel: { x: 0, y: 0 },
      width: TILE_SIZE * 3,
      height: TILE_SIZE * 3,
      color: COLORS.GOAL,
    });

    return entities;
  }
}
