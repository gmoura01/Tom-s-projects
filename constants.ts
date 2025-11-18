import { Weapon, WeaponType, Upgrade, TeamUpgrades } from './types';

export const INITIAL_MONEY = 0;
export const ZOMBIES_PER_WAVE = 5;
export const MONEY_PER_KILL = 10;
export const MONEY_PER_WAVE = 100;

export const PLAYER_INITIAL_HEALTH = 100;
export const PLAYER_SPEED = 5;
export const PLAYER_ROTATION_SPEED = 2;
export const PLAYER_RADIUS = 0.5;

export const ZOMBIE_INITIAL_HEALTH = 50;
export const ZOMBIE_SPEED = 1.5;
export const ZOMBIE_DAMAGE = 10;
export const ZOMBIE_ATTACK_RATE = 1; // attacks per second
export const ZOMBIE_RADIUS = 0.4;
export const ARENA_SIZE = 50;

export const INITIAL_SOLDIERS = 1;
export const SOLDIER_INITIAL_HEALTH = 100;
export const SOLDIER_SPEED = 2;
export const SOLDIER_DAMAGE = 8;
export const SOLDIER_FIRE_RATE = 4; // shots per second
export const SOLDIER_RADIUS = 0.5;
export const SOLDIER_RANGE = 30;

export const WEAPONS: Record<WeaponType, Weapon> = {
  [WeaponType.ASSAULT]: {
    type: WeaponType.ASSAULT,
    damage: 10,
    ammo: 30,
    fireRate: 8,
    range: 100,
    reloadTime: 2,
  },
  [WeaponType.SNIPER]: {
    type: WeaponType.SNIPER,
    damage: 75,
    ammo: 5,
    fireRate: 0.8,
    range: 400,
    reloadTime: 3.5,
  },
  [WeaponType.SWORD]: {
    type: WeaponType.SWORD,
    damage: 50,
    ammo: Infinity,
    fireRate: 2, // swings per second
    range: 2.5,
    reloadTime: 0,
  },
};

export const UPGRADES: Upgrade[] = [
  { id: 'playerHealth', name: 'Body Armor', description: 'Increases max health by 20.', cost: 150, costIncrease: 100, maxLevel: 5 },
  { id: 'assaultDamage', name: 'Assault Rifle Power', description: 'Increases assault rifle damage.', cost: 200, costIncrease: 150, maxLevel: 5 },
  { id: 'sniperDamage', name: 'Sniper Rifle Power', description: 'Increases sniper rifle damage.', cost: 300, costIncrease: 200, maxLevel: 5 },
  { id: 'ammoCapacity', name: 'Extra Mags', description: 'Increases ammo capacity for all weapons.', cost: 100, costIncrease: 75, maxLevel: 5 },
];

export const INITIAL_UPGRADES: TeamUpgrades = {
  playerHealth: 0,
  assaultDamage: 0,
  sniperDamage: 0,
  ammoCapacity: 0,
};
