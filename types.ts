// Fix: Import React to provide the 'React' namespace for types like React.RefObject.
import React from 'react';
import * as THREE from 'three';

export type GameState = 'menu' | 'playing' | 'upgrades' | 'gameOver' | 'won';

export enum WeaponType {
  ASSAULT = 'assault',
  SNIPER = 'sniper',
  SWORD = 'sword',
}

export enum SkinType {
  CARBON_FIBER_CHOPPER = 'CARBON_FIBER_CHOPPER',
  MILITARY_CAMO_CHOPPER = 'MILITARY_CAMO_CHOPPER',
  MEME_SOLDIER = 'MEME_SOLDIER',
}

export interface Weapon {
  type: WeaponType;
  damage: number;
  ammo: number;
  fireRate: number; // shots per second
  range: number;
  reloadTime: number;
}

export interface TeamUpgrades {
  playerHealth: number;
  assaultDamage: number;
  sniperDamage: number;
  ammoCapacity: number;
}

export interface GameStats {
  health: number;
  ammo: number;
  zombiesLeft: number;
  soldiersLeft: number;
  wave: number;
  weapon: WeaponType;
  isAiming: boolean;
}

export interface Upgrade {
  id: keyof TeamUpgrades;
  name: string;
  description: string;
  cost: number;
  costIncrease: number;
  maxLevel: number;
}

export interface SoldierState {
    id: number;
    position: THREE.Vector3;
    health: number;
    ref: React.RefObject<THREE.Group>;
    targetId: number | null; // zombie id
    lastShotTime: number;
}
