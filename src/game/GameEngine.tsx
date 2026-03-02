import React, { useEffect, useRef, useState } from 'react';
import { Entity, GameState, Vector, ShopItem, Dialogue, EnemySubType } from './types';
import { GRAVITY, JUMP_FORCE, MOVE_SPEED, FRICTION, TILE_SIZE, SCREEN_WIDTH, SCREEN_HEIGHT, COLORS, TAINO_SYMBOLS } from './constants';
import { LevelGenerator } from './LevelGenerator';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Heart, Coins, ArrowRight, RefreshCcw, ShoppingBag, Sword, Shirt, Check } from 'lucide-react';
import confetti from 'canvas-confetti';

const GENERATED_WEAPONS: ShopItem[] = Array.from({ length: 97 }, (_, i) => {
  const level = i + 1;
  const colors = ['#8B4513', '#2F4F4F', '#FFD700', '#C0C0C0', '#B87333', '#4682B4', '#556B2F', '#8B0000', '#4B0082', '#000000'];
  return {
    id: `spear_gen_${level}`,
    name: `Lanza de Poder Nivel ${level}`,
    price: 100 + level * 150,
    type: 'weapon',
    description: `Una lanza forjada con materiales del nivel ${level}.`,
    color: colors[i % colors.length]
  };
});

const SHOP_ITEMS: ShopItem[] = [
  { id: 'spear_basic', name: 'Lanza de Madera', price: 0, type: 'weapon', description: 'Tu arma inicial.' },
  { id: 'spear_obsidian', name: 'Lanza de Obsidiana', price: 500, type: 'weapon', description: 'Más daño y alcance.', color: '#2F4F4F' },
  { id: 'spear_gold', name: 'Lanza Real', price: 1500, type: 'weapon', description: 'El arma de un verdadero Cacique.', color: '#FFD700' },
  ...GENERATED_WEAPONS,
  { id: 'outfit_basic', name: 'Taparrabos Simple', price: 0, type: 'outfit', description: 'Vestimenta básica.' },
  { id: 'outfit_warrior', name: 'Pintura de Guerra', price: 300, type: 'outfit', description: 'Aumenta tu presencia.', color: '#8B0000' },
  { id: 'outfit_chief', name: 'Plumas de Cacique', price: 1000, type: 'outfit', description: 'Liderazgo supremo.', color: '#FF4500' },
  { id: 'outfit_spirit', name: 'Manto de los Cemies', price: 2500, type: 'outfit', description: 'Protección espiritual.', color: '#40E0D0' },
  { id: 'outfit_night', name: 'Sombra de la Selva', price: 5000, type: 'outfit', description: 'Sigilo absoluto.', color: '#191970' },
  { id: 'outfit_sun', name: 'Armadura del Sol', price: 10000, type: 'outfit', description: 'Brillo divino.', color: '#FFD700' },
  { id: 'outfit_blood', name: 'Furia de Maguana', price: 20000, type: 'outfit', description: 'Poder ancestral desatado.', color: '#FF0000' },
];

interface GameEngineProps {
  user: any;
  onLogout: () => void;
}

export const GameEngine: React.FC<GameEngineProps> = ({ user, onLogout }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>({
    player: {
      id: 'player',
      type: 'player',
      pos: { x: 100, y: 100 },
      vel: { x: 0, y: 0 },
      width: TILE_SIZE,
      height: TILE_SIZE,
      color: COLORS.PLAYER,
      isGrounded: false,
      health: 3,
      maxHealth: 3,
      direction: 'right',
      animationFrame: 0,
      attackTimer: 0,
      invulnTimer: 0,
      jumpCount: 0,
      isSwinging: false,
      swingAngle: 0,
      swingVel: 0,
    },
    entities: [],
    camera: { x: 0, y: 0 },
    score: 0,
    level: 1,
    status: 'start',
    inventory: {
      weapon: 'spear_basic',
      outfit: 'outfit_basic',
    },
    ownedItems: ['spear_basic', 'outfit_basic'],
    dialogueQueue: [],
    spawnTimer: 0,
    enemiesDefeatedInLevel: 0,
  });

  const keys = useRef<{ [key: string]: boolean }>({});
  const requestRef = useRef<number>(0);

  const initLevel = (level: number) => {
    const levelEntities = LevelGenerator.generate(level).map(e => ({
      ...e,
      direction: 'left' as const,
      animationFrame: 0,
    }));
    
    setGameState(prev => {
      const isBossLevel = level % 5 === 0;
      const isKingLevel = level % 20 === 0;
      const boss = levelEntities.find(e => e.type === 'boss' || e.type === 'king');
      const dialogueQueue: Dialogue[] = [];

      if (isKingLevel && boss) {
        dialogueQueue.push(
          { speaker: boss.name || 'Rey', text: '¡Soy el soberano de estas tierras por mandato divino! ¡Acabad con este rebelde!' },
          { speaker: 'Caonabo', text: 'Tu mandato no tiene poder aquí. Mis ancestros me guían para expulsarte.' }
        );
      } else if (isBossLevel && boss) {
        dialogueQueue.push(
          { speaker: boss.name || 'Enemigo', text: '¡Caonabo! Tu resistencia termina aquí. Esta tierra ahora pertenece a la Corona.' },
          { speaker: 'Caonabo', text: '¡Jamás! Mientras respire, la Maguana será libre de vuestra codicia.' }
        );
      }

      return {
        ...prev,
        level,
        status: dialogueQueue.length > 0 ? 'dialogue' : 'playing',
        entities: levelEntities,
        spawnTimer: 0,
        enemiesDefeatedInLevel: 0,
        player: {
          ...prev.player,
          pos: { x: 100, y: 100 },
          vel: { x: 0, y: 0 },
          isGrounded: false,
          direction: 'right',
          animationFrame: 0,
          jumpCount: 0,
          isSwinging: false,
        },
        camera: { x: 0, y: 0 },
        dialogueQueue,
        currentDialogue: dialogueQueue[0],
      };
    });
  };

  const nextDialogue = () => {
    setGameState(prev => {
      const nextQueue = prev.dialogueQueue.slice(1);
      if (nextQueue.length === 0) {
        return { ...prev, status: 'playing', dialogueQueue: [], currentDialogue: undefined };
      }
      return { ...prev, dialogueQueue: nextQueue, currentDialogue: nextQueue[0] };
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => (keys.current[e.code] = true);
    const handleKeyUp = (e: KeyboardEvent) => (keys.current[e.code] = false);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const update = () => {
    if (gameState.status !== 'playing') return;

    setGameState(prev => {
      const newPlayer = { ...prev.player };
      const newEntities = prev.entities.map(e => ({ ...e }));
      let newScore = prev.score;
      let newStatus = prev.status;
      let newLevel = prev.level;

      // 1. Player Input
      if (newPlayer.isSwinging) {
        // Swinging physics
        newPlayer.swingVel = (newPlayer.swingVel || 0) + Math.cos(newPlayer.swingAngle || 0) * 0.01;
        if (keys.current['ArrowLeft'] || keys.current['KeyA']) newPlayer.swingVel -= 0.005;
        if (keys.current['ArrowRight'] || keys.current['KeyD']) newPlayer.swingVel += 0.005;
        newPlayer.swingVel *= 0.99; // Air friction
        newPlayer.swingAngle = (newPlayer.swingAngle || 0) + newPlayer.swingVel;

        const vine = prev.entities.find(e => e.id === newPlayer.attachedVineId);
        if (vine) {
          newPlayer.pos.x = vine.pos.x + Math.sin(newPlayer.swingAngle || 0) * vine.height;
          newPlayer.pos.y = vine.pos.y + Math.cos(newPlayer.swingAngle || 0) * vine.height - newPlayer.height;
        }

        if (keys.current['ArrowUp'] || keys.current['KeyW'] || keys.current['Space'] || keys.current['KeyX']) {
          newPlayer.isSwinging = false;
          newPlayer.vel.y = JUMP_FORCE;
          newPlayer.vel.x = (newPlayer.swingVel || 0) * 50;
          newPlayer.jumpCount = 1;
        }
      } else {
        if (keys.current['ArrowLeft'] || keys.current['KeyA']) {
          newPlayer.vel.x -= 1;
          newPlayer.direction = 'left';
        }
        if (keys.current['ArrowRight'] || keys.current['KeyD']) {
          newPlayer.vel.x += 1;
          newPlayer.direction = 'right';
        }

        // Jump Input (Double Jump)
        if (keys.current['ArrowUp'] || keys.current['KeyW'] || keys.current['Space']) {
          if (newPlayer.isGrounded) {
            newPlayer.vel.y = JUMP_FORCE;
            newPlayer.isGrounded = false;
            newPlayer.jumpCount = 1;
            keys.current['ArrowUp'] = false; // Prevent hold
            keys.current['KeyW'] = false;
            keys.current['Space'] = false;
          } else if ((newPlayer.jumpCount || 0) < 2) {
            newPlayer.vel.y = JUMP_FORCE;
            newPlayer.jumpCount = 2;
            keys.current['ArrowUp'] = false;
            keys.current['KeyW'] = false;
            keys.current['Space'] = false;
          }
        }
      }
      
      // Attack Input (F)
      if (keys.current['KeyF'] && (newPlayer.attackTimer || 0) <= 0) {
        newPlayer.isAttacking = true;
        newPlayer.attackTimer = 20; // 20 frames of attack
      }

      if ((newPlayer.attackTimer || 0) > 0) {
        newPlayer.attackTimer = (newPlayer.attackTimer || 0) - 1;
        if (newPlayer.attackTimer <= 0) newPlayer.isAttacking = false;
      }

      if ((newPlayer.invulnTimer || 0) > 0) {
        newPlayer.invulnTimer = (newPlayer.invulnTimer || 0) - 1;
      }

      // Animation frame update
      if (Math.abs(newPlayer.vel.x) > 0.5) {
        newPlayer.animationFrame = (newPlayer.animationFrame || 0) + 0.2;
      } else {
        newPlayer.animationFrame = 0;
      }

      // 2. Physics & Gravity
      if (!newPlayer.isSwinging) {
        newPlayer.vel.x *= FRICTION;
        newPlayer.vel.y += GRAVITY;
        newPlayer.pos.x += newPlayer.vel.x;
        newPlayer.pos.y += newPlayer.vel.y;
      }

      // 3. Enemy & Boss & King Movement & AI
      const isKingLevel = newLevel % 20 === 0;
      const king = newEntities.find(e => e.type === 'king' && !e.isDead);
      
      if (isKingLevel && king) {
        let newSpawnTimer = (prev.spawnTimer || 0) + 1;
        if (newSpawnTimer > 120 && (prev.enemiesDefeatedInLevel || 0) < 50) { // Spawn every 2 seconds
          newSpawnTimer = 0;
          const subTypes: EnemySubType[] = ['swordsman', 'archer', 'spearman', 'musketeer', 'valkyrie'];
          const subType = subTypes[Math.floor(Math.random() * subTypes.length)];
          const isFlying = subType === 'valkyrie';
          
          newEntities.push({
            id: `subordinate-spawn-${Date.now()}`,
            type: 'enemy',
            subType,
            pos: { x: king.pos.x + (Math.random() - 0.5) * 200, y: king.pos.y + 50 },
            vel: { x: (Math.random() - 0.5) * 5, y: 0 },
            width: TILE_SIZE,
            height: TILE_SIZE,
            color: subType === 'archer' ? '#A52A2A' : (subType === 'musketeer' ? '#4682B4' : (subType === 'valkyrie' ? '#FFD700' : COLORS.ENEMY)),
            health: 2,
            maxHealth: 2,
            direction: 'left',
            animationFrame: 0,
            isFlying,
            shootCooldown: 120,
            shootTimer: 0,
          });
        }
        prev.spawnTimer = newSpawnTimer;
      }

      newEntities.forEach(e => {
        if ((e.type === 'enemy' || e.type === 'boss' || e.type === 'king') && !e.isDead) {
          const distToPlayer = Math.abs(newPlayer.pos.x - e.pos.x);
          const dir = newPlayer.pos.x > e.pos.x ? 1 : -1;
          
          if (e.type === 'enemy') {
            if (e.subType === 'archer' || e.subType === 'musketeer') {
              // Keep distance
              if (distToPlayer < 300) {
                e.vel.x = -dir * 2;
              } else if (distToPlayer > 500) {
                e.vel.x = dir * 2;
              } else {
                e.vel.x = 0;
              }
              
              // Shoot
              e.shootTimer = (e.shootTimer || 0) + 1;
              if (e.shootTimer > (e.shootCooldown || 120) && distToPlayer < 600) {
                e.shootTimer = 0;
                newEntities.push({
                  id: `proj-${Date.now()}-${Math.random()}`,
                  type: 'projectile',
                  pos: { x: e.pos.x + e.width/2, y: e.pos.y + e.height/2 },
                  vel: { x: dir * (e.subType === 'musketeer' ? 8 : 5), y: 0 },
                  width: 10,
                  height: 5,
                  color: e.subType === 'musketeer' ? '#000' : '#8B4513',
                  ownerId: e.id,
                });
              }
            } else if (e.subType === 'valkyrie') {
              // Fly above player
              const targetY = newPlayer.pos.y - 150;
              e.pos.y += (targetY - e.pos.y) * 0.05;
              e.vel.x = dir * 3;
              
              // Shoot downwards
              e.shootTimer = (e.shootTimer || 0) + 1;
              if (e.shootTimer > 90 && distToPlayer < 400) {
                e.shootTimer = 0;
                newEntities.push({
                  id: `proj-${Date.now()}-${Math.random()}`,
                  type: 'projectile',
                  pos: { x: e.pos.x + e.width/2, y: e.pos.y + e.height/2 },
                  vel: { x: dir * 4, y: 4 },
                  width: 8,
                  height: 8,
                  color: '#FFD700',
                  ownerId: e.id,
                });
              }
            } else if (e.subType === 'spearman') {
              e.vel.x = dir * 1.5;
              if (distToPlayer < 150 && Math.random() < 0.02) {
                e.vel.x = dir * 8; // Lunge
              }
            } else {
              // Swordsman
              e.vel.x = dir * (2 + newLevel * 0.1);
            }
          } else {
            // Boss & King AI
            if (distToPlayer < 400) {
              const speed = e.type === 'king' ? 0.8 : 1.2;
              e.vel.x = dir * speed;
              
              if (Math.random() < 0.02 && e.isGrounded) {
                e.vel.y = JUMP_FORCE * 0.8;
                e.isGrounded = false;
              }
            }
          }

          if (!e.isFlying) {
            e.vel.y += GRAVITY;
            e.pos.y += e.vel.y;
          }
          e.pos.x += e.vel.x;
          
          e.animationFrame = (e.animationFrame || 0) + 0.1;
          e.direction = e.vel.x > 0 ? 'right' : 'left';
        }
      });

      // Update Projectiles
      newEntities.forEach(e => {
        if (e.type === 'projectile' && !e.isDead) {
          e.pos.x += e.vel.x;
          e.pos.y += e.vel.y;
          
          if (checkCollision(e, newPlayer) && (newPlayer.invulnTimer || 0) <= 0) {
            newPlayer.health = (newPlayer.health || 0) - 1;
            newPlayer.invulnTimer = 60;
            e.isDead = true;
            if (newPlayer.health <= 0) newStatus = 'lost';
          }
          
          // Collision with platforms
          const hitPlatform = activeEntities.some(p => p.type === 'platform' && checkCollision(e, p));
          if (hitPlatform) e.isDead = true;
        }
      });

      // 4. Collisions
      newPlayer.isGrounded = false;
      const activeEntities = newEntities.filter(e => !e.isDead);

      for (const entity of activeEntities) {
        // Vine interaction
        if (entity.type === 'vine' && !newPlayer.isSwinging) {
          const dist = Math.sqrt(Math.pow(newPlayer.pos.x - entity.pos.x, 2) + Math.pow(newPlayer.pos.y - (entity.pos.y + entity.height), 2));
          if (dist < 50 && keys.current['KeyX']) {
            newPlayer.isSwinging = true;
            newPlayer.attachedVineId = entity.id;
            newPlayer.swingAngle = 0;
            newPlayer.swingVel = newPlayer.vel.x * 0.01;
            newPlayer.vel = { x: 0, y: 0 };
          }
        }

        // Enemy & Boss & King AI ground collision
        if (entity.type === 'platform') {
          newEntities.forEach(e => {
            if ((e.type === 'enemy' || e.type === 'boss' || e.type === 'king') && checkCollision(e, entity)) {
              resolveCollision(e, entity);
            }
          });
        }

        if (checkCollision(newPlayer, entity)) {
          if (entity.type === 'platform') {
            resolveCollision(newPlayer, entity);
            newPlayer.jumpCount = 0;
          } else if (entity.type === 'coin') {
            entity.isDead = true;
            newScore += 10;
          } else if (entity.type === 'enemy' || entity.type === 'boss' || entity.type === 'king') {
            // Player Attack
            if (newPlayer.isAttacking) {
              entity.health = (entity.health || 0) - 1;
              entity.pos.x += newPlayer.direction === 'right' ? 30 : -30; // Knockback
              if (entity.health <= 0) {
                entity.isDead = true;
                if (entity.type === 'enemy') prev.enemiesDefeatedInLevel = (prev.enemiesDefeatedInLevel || 0) + 1;
                newScore += entity.type === 'king' ? 5000 : (entity.type === 'boss' ? 1000 : 100);
                
                if (entity.type === 'boss' || entity.type === 'king') {
                  newStatus = 'dialogue';
                  const dialogueQueue: Dialogue[] = [
                    { speaker: entity.name || 'Líder', text: '¡No puede ser! Mi ejército... mi corona...' },
                    { speaker: 'Caonabo', text: 'Tu poder era falso, basado en el miedo. El nuestro es real, basado en la tierra.' }
                  ];
                  prev.dialogueQueue = dialogueQueue;
                  prev.currentDialogue = dialogueQueue[0];
                }

                // Spawn coins
                const coinCount = entity.type === 'king' ? 100 : (entity.type === 'boss' ? 20 : 3);
                for(let i=0; i<coinCount; i++) {
                  newEntities.push({
                    id: `coin-drop-${Date.now()}-${i}`,
                    type: 'coin',
                    pos: { x: entity.pos.x + (i*10), y: entity.pos.y },
                    vel: { x: (Math.random()-0.5)*8, y: -8 },
                    width: 20,
                    height: 20,
                    color: COLORS.COIN,
                  });
                }
              }
              newPlayer.attackTimer = 0; // Reset attack on hit
              newPlayer.isAttacking = false;
            } 
            // Stomp enemy
            else if (newPlayer.vel.y > 0 && newPlayer.pos.y < entity.pos.y - 10) {
              entity.health = (entity.health || 0) - 1;
              newPlayer.vel.y = JUMP_FORCE / 2;
              if (entity.health <= 0) {
                entity.isDead = true;
                if (entity.type === 'enemy') prev.enemiesDefeatedInLevel = (prev.enemiesDefeatedInLevel || 0) + 1;
                newScore += entity.type === 'king' ? 5000 : (entity.type === 'boss' ? 1000 : 50);
              }
            } 
            // Damage player
            else if ((newPlayer.invulnTimer || 0) <= 0) {
              newPlayer.health = (newPlayer.health || 0) - 1;
              newPlayer.invulnTimer = 60; // 1 second invulnerability
              newPlayer.pos.x += newPlayer.pos.x > entity.pos.x ? 50 : -50; // Knockback
              if (newPlayer.health <= 0) newStatus = 'lost';
            }
          } else if (entity.type === 'goal') {
            // Goal only active if King is dead in King levels
            const kingAlive = newEntities.some(e => e.type === 'king' && !e.isDead);
            if (!kingAlive) {
              newStatus = 'won';
              confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 }
              });
            }
          }
        }
      }

      // Update dropped coins physics
      newEntities.forEach(e => {
        if (e.type === 'coin' && e.vel.y !== 0) {
          e.vel.y += GRAVITY;
          e.pos.x += e.vel.x;
          e.pos.y += e.vel.y;
          if (e.pos.y > SCREEN_HEIGHT - TILE_SIZE*2) {
            e.pos.y = SCREEN_HEIGHT - TILE_SIZE*2;
            e.vel.y = 0;
            e.vel.x = 0;
          }
        }
      });

      // 5. Death by falling
      if (newPlayer.pos.y > SCREEN_HEIGHT) {
        newStatus = 'lost';
      }

      // 6. Camera Follow
      const newCamera = {
        x: Math.max(0, newPlayer.pos.x - SCREEN_WIDTH / 2),
        y: Math.min(0, newPlayer.pos.y - SCREEN_HEIGHT / 2),
      };

      return {
        ...prev,
        player: newPlayer,
        entities: newEntities,
        camera: newCamera,
        score: newScore,
        status: newStatus,
        level: newLevel,
      };
    });

    requestRef.current = requestAnimationFrame(update);
  };

  const checkCollision = (a: Entity, b: Entity) => {
    return (
      a.pos.x < b.pos.x + b.width &&
      a.pos.x + a.width > b.pos.x &&
      a.pos.y < b.pos.y + b.height &&
      a.pos.y + a.height > b.pos.y
    );
  };

  const resolveCollision = (player: Entity, platform: Entity) => {
    const overlapX = Math.min(player.pos.x + player.width, platform.pos.x + platform.width) - Math.max(player.pos.x, platform.pos.x);
    const overlapY = Math.min(player.pos.y + player.height, platform.pos.y + platform.height) - Math.max(player.pos.y, platform.pos.y);

    if (overlapX > overlapY) {
      if (player.pos.y < platform.pos.y) {
        player.pos.y = platform.pos.y - player.height;
        player.vel.y = 0;
        player.isGrounded = true;
      } else {
        player.pos.y = platform.pos.y + platform.height;
        player.vel.y = 0;
      }
    } else {
      if (player.pos.x < platform.pos.x) {
        player.pos.x = platform.pos.x - player.width;
        player.vel.x = 0;
      } else {
        player.pos.x = platform.pos.x + platform.width;
        player.vel.x = 0;
      }
    }
  };

  useEffect(() => {
    if (gameState.status === 'playing') {
      requestRef.current = requestAnimationFrame(update);
    } else {
      cancelAnimationFrame(requestRef.current);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState.status]);

  const drawCharacter = (ctx: CanvasRenderingContext2D, entity: Entity) => {
    const { pos, width, height, direction, animationFrame, type, subType, isAttacking, invulnTimer, health, maxHealth, name } = entity;
    const frame = Math.floor(animationFrame || 0) % 4;
    const isPlayer = type === 'player';
    const isBoss = type === 'boss';
    const isKing = type === 'king';
    
    // Invulnerability flicker
    if (invulnTimer && Math.floor(invulnTimer / 5) % 2 === 0) return;

    ctx.save();
    ctx.translate(pos.x + width / 2, pos.y + height / 2);
    if (direction === 'left') ctx.scale(-1, 1);
    
    if (isKing) ctx.scale(2.5, 2.5);
    else if (isBoss) ctx.scale(1.5, 1.5); // Bosses are bigger

    // Colors
    const skinColor = isPlayer ? '#8B4513' : (isKing ? '#F5DEB3' : '#FFDAB9'); // Taino vs European
    let clothColor = isPlayer ? '#F27D26' : (isKing ? '#FFD700' : '#708090'); // Orange vs Gold vs Steel
    let weaponColor = isPlayer ? '#8B4513' : '#708090';

    if (isPlayer) {
      const currentOutfit = SHOP_ITEMS.find(i => i.id === gameState.inventory.outfit);
      if (currentOutfit?.color) clothColor = currentOutfit.color;
      
      const currentWeapon = SHOP_ITEMS.find(i => i.id === gameState.inventory.weapon);
      if (currentWeapon?.color) weaponColor = currentWeapon.color;
    }

    if (isBoss) {
      clothColor = '#4B0082'; // Royal purple for bosses
    }

    if (type === 'enemy') {
      if (subType === 'archer') clothColor = '#A52A2A';
      else if (subType === 'musketeer') clothColor = '#4682B4';
      else if (subType === 'valkyrie') clothColor = '#FFF';
    }

    // Animation values
    const legSwing = Math.sin(animationFrame || 0) * 12;
    const armSwing = isAttacking ? -1.5 : Math.cos(animationFrame || 0) * 0.5;

    // Wings for Valkyrie
    if (subType === 'valkyrie') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.ellipse(-15, -10, 20, 10, Math.sin(Date.now() / 100) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Health Bar for enemies & Bosses & Kings
    if (!isPlayer && health && maxHealth) {
      const showBar = health < maxHealth || isBoss || isKing;
      if (showBar) {
        ctx.save();
        if (isKing) ctx.scale(0.4, 0.4);
        else if (isBoss) ctx.scale(0.66, 0.66);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(-30, -60, 60, 6);
        ctx.fillStyle = (isBoss || isKing) ? '#FFD700' : '#FF0000';
        ctx.fillRect(-30, -60, 60 * (health / maxHealth), 6);
        
        if ((isBoss || isKing) && name) {
          ctx.fillStyle = '#FFF';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(name, 0, -70);
        }
        ctx.restore();
      }
    }

    // 1. Far Leg (Back)
    ctx.fillStyle = isPlayer ? '#5D2E0C' : '#D2B48C'; // Darker version for depth
    ctx.fillRect(-legSwing - 2, 5, 6, 10);

    // 2. Body (Profile)
    ctx.fillStyle = clothColor;
    ctx.fillRect(-8, -15, 14, 25);
    if (!isPlayer && !isKing) {
      ctx.fillStyle = subType === 'valkyrie' ? '#FFD700' : '#B0C4DE';
      ctx.fillRect(-8, -15, 14, 15);
    } else if (isKing) {
      ctx.fillStyle = '#FFD700'; // Gold armor
      ctx.fillRect(-8, -15, 14, 15);
    }

    // 3. Head (Profile)
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(2, -22, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Crown for King
    if (isKing) {
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.moveTo(-8, -32);
      ctx.lineTo(-8, -42);
      ctx.lineTo(-4, -35);
      ctx.lineTo(0, -42);
      ctx.lineTo(4, -35);
      ctx.lineTo(8, -42);
      ctx.lineTo(8, -32);
      ctx.fill();
    }
    
    // Face detail (Nose/Eye)
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(8, -24, 2, 2); // Eye

    // Hair/Helmet/Outfits
    if (isPlayer) {
      ctx.fillStyle = '#000';
      ctx.fillRect(-6, -32, 16, 10); // Black hair
      ctx.fillStyle = clothColor;
      ctx.fillRect(-8, -28, 18, 2); // Headband
      
      if (gameState.inventory.outfit === 'outfit_chief') {
        ctx.fillStyle = '#FF4500';
        ctx.beginPath();
        ctx.moveTo(-5, -32);
        ctx.lineTo(0, -45);
        ctx.lineTo(5, -32);
        ctx.fill();
      } else if (gameState.inventory.outfit === 'outfit_sun') {
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for(let i=0; i<8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          ctx.moveTo(Math.cos(ang)*12, -22 + Math.sin(ang)*12);
          ctx.lineTo(Math.cos(ang)*18, -22 + Math.sin(ang)*18);
        }
        ctx.stroke();
      } else if (gameState.inventory.outfit === 'outfit_blood') {
        ctx.strokeStyle = '#FF0000';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(2, -22, 15, 0, Math.PI*2);
        ctx.stroke();
      }
    } else if (!isKing) {
      ctx.fillStyle = subType === 'valkyrie' ? '#FFD700' : '#4682B4';
      ctx.beginPath();
      ctx.arc(2, -25, 11, Math.PI, 0); // Steel helmet
      ctx.fill();
    }

    // 4. Far Arm (Back)
    ctx.fillStyle = isPlayer ? '#5D2E0C' : '#D2B48C';
    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(-armSwing);
    ctx.fillRect(-2, 0, 4, 12);
    ctx.restore();

    // 5. Near Leg (Front)
    ctx.fillStyle = skinColor;
    ctx.fillRect(legSwing - 2, 5, 6, 10);

    // 6. Near Arm (Front)
    ctx.fillStyle = skinColor;
    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(armSwing);
    ctx.fillRect(-2, 0, 4, 12);
    
    // Weapon
    if (isPlayer) {
      ctx.fillStyle = weaponColor;
      if (isAttacking) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(0, -25, 2, 35); // Lunge with spear
      } else {
        ctx.fillRect(2, 8, 2, 22); // Carry spear
      }
    } else {
      ctx.fillStyle = isKing ? '#FFD700' : '#708090';
      if (subType === 'archer') {
        // Draw Bow
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(10, 0, 15, -Math.PI/2, Math.PI/2);
        ctx.stroke();
      } else if (subType === 'musketeer') {
        // Draw Rifle
        ctx.fillStyle = '#333';
        ctx.fillRect(2, 5, 20, 4);
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(2, 7, 8, 4);
      } else if (subType === 'spearman') {
        // Draw Spear
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(2, -10, 2, 30);
        ctx.fillStyle = '#708090';
        ctx.beginPath();
        ctx.moveTo(1, -10);
        ctx.lineTo(3, -10);
        ctx.lineTo(2, -18);
        ctx.fill();
      } else {
        // Sword
        ctx.fillRect(2, 8, 12, 2); // Sword pointing forward
      }
    }
    ctx.restore();

    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Realistic Forest Background
    // Sky Gradient
    const skyGradient = ctx.createLinearGradient(0, 0, 0, SCREEN_HEIGHT);
    skyGradient.addColorStop(0, '#87CEEB'); // Deep sky blue
    skyGradient.addColorStop(1, '#E0F6FF'); // Light blue
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    ctx.save();
    ctx.translate(-gameState.camera.x, -gameState.camera.y);

    // Distant Mountains (Parallax-ish)
    ctx.fillStyle = '#A8C3BC';
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 400 - gameState.camera.x * 0.1, SCREEN_HEIGHT - 100 - gameState.camera.y * 0.05);
      ctx.lineTo(i * 400 + 200 - gameState.camera.x * 0.1, SCREEN_HEIGHT - 400 - gameState.camera.y * 0.05);
      ctx.lineTo(i * 400 + 400 - gameState.camera.x * 0.1, SCREEN_HEIGHT - 100 - gameState.camera.y * 0.05);
      ctx.fill();
    }

    // Midground Trees
    for (let i = 0; i < 50; i++) {
      const x = i * 150 - gameState.camera.x * 0.3;
      const y = SCREEN_HEIGHT - 300 - gameState.camera.y * 0.1;
      ctx.fillStyle = '#2D5A27'; // Dark forest green
      ctx.fillRect(x, y, 20, 200); // Trunk
      ctx.beginPath();
      ctx.arc(x + 10, y - 20, 40, 0, Math.PI * 2);
      ctx.fill();
    }

    // Foreground details (Palm trees)
    ctx.font = '40px serif';
    for (let i = 0; i < 100; i++) {
        ctx.fillText(TAINO_SYMBOLS.TREE, i * 300, SCREEN_HEIGHT - 120);
    }

    gameState.entities.forEach(e => {
      if (e.isDead) return;
      
      if (e.type === 'platform') {
        // Realistic Ground
        const groundGrad = ctx.createLinearGradient(e.pos.x, e.pos.y, e.pos.x, e.pos.y + e.height);
        groundGrad.addColorStop(0, '#5A5A40'); // Top soil
        groundGrad.addColorStop(1, '#3D3D2B'); // Deep earth
        ctx.fillStyle = groundGrad;
        ctx.fillRect(e.pos.x, e.pos.y, e.width, e.height);
        
        // Grass top
        ctx.fillStyle = '#4A773C';
        ctx.fillRect(e.pos.x, e.pos.y, e.width, 5);
      } else if (e.type === 'vine') {
        ctx.strokeStyle = '#228B22';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(e.pos.x, e.pos.y);
        
        // If player is swinging on this vine, draw it curved
        if (gameState.player.isSwinging && gameState.player.attachedVineId === e.id) {
          ctx.lineTo(gameState.player.pos.x + gameState.player.width/2, gameState.player.pos.y + gameState.player.height/2);
        } else {
          ctx.lineTo(e.pos.x, e.pos.y + e.height);
        }
        ctx.stroke();
        
        // Leaves
        ctx.fillStyle = '#32CD32';
        for(let j=0; j<5; j++) {
          ctx.beginPath();
          ctx.ellipse(e.pos.x, e.pos.y + (j*60), 10, 5, Math.PI/4, 0, Math.PI*2);
          ctx.fill();
        }
      } else if (e.type === 'coin') {
        ctx.font = '20px serif';
        ctx.fillText(TAINO_SYMBOLS.COIN, e.pos.x, e.pos.y + 20);
      } else if (e.type === 'enemy' || e.type === 'boss' || e.type === 'king') {
        drawCharacter(ctx, e);
      } else if (e.type === 'goal') {
        // Goal only visible if King is dead in King levels
        const isKingLevel = gameState.level % 20 === 0;
        const kingAlive = gameState.entities.some(ent => ent.type === 'king' && !ent.isDead);
        if (!isKingLevel || !kingAlive) {
          ctx.save();
          // Draw a Giant Golden Jungle Tree
          ctx.translate(e.pos.x + e.width / 2, e.pos.y + e.height);
          
          // Trunk
          ctx.fillStyle = '#DAA520'; // Goldenrod
          ctx.fillRect(-15, -120, 30, 120);
          
          // Leaves (Giant Golden Tree)
          ctx.fillStyle = '#FFD700'; // Gold
          
          // Main canopy
          ctx.beginPath();
          ctx.arc(0, -140, 80, 0, Math.PI * 2);
          ctx.fill();
          
          // Side canopies
          ctx.beginPath();
          ctx.arc(-60, -110, 60, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.beginPath();
          ctx.arc(60, -110, 60, 0, Math.PI * 2);
          ctx.fill();
          
          // Glow effect
          ctx.shadowBlur = 30;
          ctx.shadowColor = '#FFD700';
          ctx.strokeStyle = '#FFF';
          ctx.lineWidth = 3;
          ctx.stroke();
          
          // Taino symbol on the trunk
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#FFF';
          ctx.font = '20px serif';
          ctx.textAlign = 'center';
          ctx.fillText(TAINO_SYMBOLS.GOAL, 0, -60);
          
          ctx.restore();
        }
      }
    });

    // Draw Projectiles
    gameState.entities.forEach(e => {
      if (e.type === 'projectile' && !e.isDead) {
        ctx.fillStyle = e.color;
        ctx.beginPath();
        if (e.width > e.height) {
          // Arrow or bullet
          ctx.fillRect(e.pos.x, e.pos.y, e.width, e.height);
        } else {
          ctx.arc(e.pos.x + e.width/2, e.pos.y + e.height/2, e.width/2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // Draw Player
    drawCharacter(ctx, gameState.player);

    ctx.restore();
  }, [gameState]);

  const handleBuy = (item: ShopItem) => {
    if (gameState.ownedItems.includes(item.id)) {
      // Equip
      setGameState(prev => ({
        ...prev,
        inventory: {
          ...prev.inventory,
          [item.type]: item.id
        }
      }));
    } else if (gameState.score >= item.price) {
      // Buy and equip
      setGameState(prev => ({
        ...prev,
        score: prev.score - item.price,
        ownedItems: [...prev.ownedItems, item.id],
        inventory: {
          ...prev.inventory,
          [item.type]: item.id
        }
      }));
    }
  };

  return (
    <div className="relative w-full h-screen flex flex-col items-center justify-center bg-stone-900 overflow-hidden font-sans">
      {/* HUD */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start z-10 pointer-events-none">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-4 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
            <div className="flex items-center gap-2 text-white">
              <Heart className="w-5 h-5 text-red-500 fill-red-500" />
              <span className="font-bold">{gameState.player.health}</span>
            </div>
            <div className="w-px h-4 bg-white/20" />
            <div className="flex items-center gap-2 text-white">
              <Coins className="w-5 h-5 text-yellow-400" />
              <span className="font-bold">{gameState.score}</span>
            </div>
          </div>
          <div className="bg-black/40 backdrop-blur-md px-4 py-1 rounded-full border border-white/10 self-start">
            <span className="text-white/60 text-xs uppercase tracking-widest font-semibold">Nivel {gameState.level}</span>
          </div>
          <button 
            onClick={() => setGameState(prev => ({ ...prev, status: prev.status === 'shop' ? 'playing' : 'shop' }))}
            className="bg-orange-600 hover:bg-orange-500 text-white px-4 py-2 rounded-full border border-white/10 self-start pointer-events-auto flex items-center gap-2 text-sm font-bold transition-all"
          >
            <ShoppingBag className="w-4 h-4" /> TIENDA
          </button>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-3 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 pointer-events-auto">
            <img src={user.photoURL} alt={user.displayName} className="w-8 h-8 rounded-full border border-white/20" referrerPolicy="no-referrer" />
            <span className="text-white text-sm font-medium">{user.displayName}</span>
            <button onClick={onLogout} className="text-white/40 hover:text-white transition-colors">
              <RefreshCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Game Canvas */}
      <div className="relative border-8 border-stone-800 rounded-2xl shadow-2xl overflow-hidden bg-white">
        <canvas
          ref={canvasRef}
          width={SCREEN_WIDTH}
          height={SCREEN_HEIGHT}
          className="block"
        />

        {/* Overlays */}
        <AnimatePresence>
          {gameState.status === 'start' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center p-8 backdrop-blur-sm"
            >
              <h1 className="text-6xl font-black text-white mb-4 tracking-tighter italic">CAONABO</h1>
              <p className="text-stone-400 max-w-md mb-8 leading-relaxed">
                El Cacique de la Maguana despierta. Recupera el oro de tu pueblo y defiende tu tierra de los invasores.
              </p>
              <button
                onClick={() => initLevel(1)}
                className="bg-orange-600 hover:bg-orange-500 text-white px-10 py-4 rounded-full font-bold text-xl transition-all hover:scale-105 active:scale-95 shadow-lg shadow-orange-900/40"
              >
                EMPEZAR AVENTURA
              </button>
              <div className="mt-12 grid grid-cols-3 gap-8 text-stone-500 text-xs uppercase tracking-[0.2em]">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 border border-stone-700 rounded-lg flex items-center justify-center text-lg">A</div>
                  <span>Izquierda</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 border border-stone-700 rounded-lg flex items-center justify-center text-lg">W</div>
                  <span>Saltar</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 border border-stone-700 rounded-lg flex items-center justify-center text-lg">D</div>
                  <span>Derecha</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 border border-stone-700 rounded-lg flex items-center justify-center text-lg">F</div>
                  <span>Atacar</span>
                </div>
              </div>
            </motion.div>
          )}

          {gameState.status === 'won' && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute inset-0 bg-emerald-900/90 flex flex-col items-center justify-center text-center p-8 backdrop-blur-md"
            >
              <Trophy className="w-24 h-24 text-yellow-400 mb-6" />
              <h2 className="text-5xl font-black text-white mb-2">¡VICTORIA!</h2>
              <p className="text-emerald-200 mb-8">Has liberado esta región de la isla.</p>
              <div className="flex gap-4">
                <button
                  onClick={() => initLevel(gameState.level + 1)}
                  className="bg-white text-emerald-900 px-8 py-3 rounded-full font-bold flex items-center gap-2 hover:bg-emerald-50 transition-colors"
                >
                  SIGUIENTE MUNDO <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          )}

          {gameState.status === 'lost' && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute inset-0 bg-red-950/90 flex flex-col items-center justify-center text-center p-8 backdrop-blur-md"
            >
              <h2 className="text-5xl font-black text-white mb-2">CAÍSTE</h2>
              <p className="text-red-300 mb-8">La historia te necesita, Caonabo. Inténtalo de nuevo.</p>
              <button
                onClick={() => initLevel(gameState.level)}
                className="bg-white text-red-950 px-8 py-3 rounded-full font-bold flex items-center gap-2 hover:bg-red-50 transition-colors"
              >
                REINTENTAR <RefreshCcw className="w-5 h-5" />
              </button>
            </motion.div>
          )}

          {gameState.status === 'shop' && (
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="absolute inset-0 bg-stone-900/95 flex flex-col p-12 backdrop-blur-xl overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-12">
                <div>
                  <h2 className="text-4xl font-black text-white tracking-tighter italic">TIENDA DE LA MAGUANA</h2>
                  <p className="text-stone-400">Intercambia tu oro por equipo superior.</p>
                </div>
                <button 
                  onClick={() => setGameState(prev => ({ ...prev, status: 'playing' }))}
                  className="bg-white/10 hover:bg-white/20 text-white p-4 rounded-full transition-all"
                >
                  <RefreshCcw className="w-6 h-6" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-8">
                {SHOP_ITEMS.map(item => {
                  const isOwned = gameState.ownedItems.includes(item.id);
                  const isEquipped = gameState.inventory[item.type] === item.id;
                  const canAfford = gameState.score >= item.price;

                  return (
                    <div 
                      key={item.id}
                      className={`p-6 rounded-3xl border transition-all ${isEquipped ? 'bg-orange-600/20 border-orange-500' : 'bg-white/5 border-white/10'}`}
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className={`p-3 rounded-2xl ${item.type === 'weapon' ? 'bg-blue-500/20' : 'bg-purple-500/20'}`}>
                          {item.type === 'weapon' ? <Sword className="w-6 h-6 text-blue-400" /> : <Shirt className="w-6 h-6 text-purple-400" />}
                        </div>
                        <div className="flex items-center gap-1 text-yellow-400 font-bold">
                          <Coins className="w-4 h-4" /> {item.price}
                        </div>
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2">{item.name}</h3>
                      <p className="text-stone-400 text-sm mb-6">{item.description}</p>
                      
                      <button
                        onClick={() => handleBuy(item)}
                        disabled={!isOwned && !canAfford}
                        className={`w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                          isEquipped ? 'bg-orange-500 text-white' : 
                          isOwned ? 'bg-white/10 text-white hover:bg-white/20' : 
                          canAfford ? 'bg-white text-stone-900 hover:bg-stone-200' : 
                          'bg-white/5 text-stone-600 cursor-not-allowed'
                        }`}
                      >
                        {isEquipped ? <><Check className="w-4 h-4" /> EQUIPADO</> : 
                         isOwned ? 'EQUIPAR' : 
                         `COMPRAR POR ${item.price}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {gameState.status === 'dialogue' && gameState.currentDialogue && (
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="absolute bottom-0 left-0 w-full p-8 bg-black/90 backdrop-blur-lg border-t border-white/10 flex flex-col items-center z-50"
            >
              <div className="max-w-2xl w-full">
                <div className="flex items-center gap-4 mb-4">
                  <div className={`px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${gameState.currentDialogue.speaker === 'Caonabo' ? 'bg-orange-600 text-white' : 'bg-stone-700 text-stone-300'}`}>
                    {gameState.currentDialogue.speaker}
                  </div>
                </div>
                <p className="text-xl text-white leading-relaxed mb-8 min-h-[4rem]">
                  "{gameState.currentDialogue.text}"
                </p>
                <button 
                  onClick={nextDialogue}
                  className="bg-white text-black px-8 py-3 rounded-full font-bold self-end flex items-center gap-2 hover:bg-stone-200 transition-all ml-auto"
                >
                  CONTINUAR <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-8 text-stone-600 text-[10px] uppercase tracking-[0.3em] font-bold">
        República Dominicana • Historia Taína • 1492
      </div>
    </div>
  );
};
