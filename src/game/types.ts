export type EntityType = 'player' | 'enemy' | 'platform' | 'coin' | 'goal' | 'vine' | 'boss' | 'king' | 'projectile';
export type EnemySubType = 'swordsman' | 'archer' | 'spearman' | 'valkyrie' | 'musketeer';

export interface Vector {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  type: EntityType;
  subType?: EnemySubType;
  pos: Vector;
  vel: Vector;
  width: number;
  height: number;
  color: string;
  isGrounded?: boolean;
  jumpCount?: number;
  health?: number;
  maxHealth?: number;
  isDead?: boolean;
  sprite?: string;
  direction?: 'left' | 'right';
  animationFrame?: number;
  isAttacking?: boolean;
  attackTimer?: number;
  invulnTimer?: number;
  isSwinging?: boolean;
  attachedVineId?: string;
  swingAngle?: number;
  swingVel?: number;
  name?: string;
  shootTimer?: number;
  shootCooldown?: number;
  isFlying?: boolean;
  ownerId?: string; // For projectiles
}

export interface Dialogue {
  speaker: string;
  text: string;
  onComplete?: () => void;
}

export interface ShopItem {
  id: string;
  name: string;
  price: number;
  type: 'weapon' | 'outfit';
  description: string;
  color?: string;
}

export interface GameState {
  player: Entity;
  entities: Entity[];
  camera: Vector;
  score: number;
  level: number;
  status: 'playing' | 'won' | 'lost' | 'start' | 'shop' | 'dialogue';
  inventory: {
    weapon: string;
    outfit: string;
  };
  ownedItems: string[];
  currentDialogue?: Dialogue;
  dialogueQueue: Dialogue[];
  spawnTimer?: number;
  enemiesDefeatedInLevel?: number;
}
