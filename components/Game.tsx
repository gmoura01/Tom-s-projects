import React, { useRef, useEffect, useState, Suspense, useCallback, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Plane } from '@react-three/drei';
import * as THREE from 'three';
import { useKeyboardControls } from '../hooks/useKeyboardControls';
import { Weapon, WeaponType, GameStats, TeamUpgrades, SoldierState, SkinType } from '../types';
import { 
    PLAYER_SPEED, PLAYER_ROTATION_SPEED, WEAPONS, ZOMBIES_PER_WAVE, ZOMBIE_INITIAL_HEALTH, 
    ZOMBIE_SPEED, ZOMBIE_DAMAGE, ZOMBIE_ATTACK_RATE, ARENA_SIZE, MONEY_PER_KILL, MONEY_PER_WAVE,
    PLAYER_RADIUS, ZOMBIE_RADIUS, PLAYER_INITIAL_HEALTH, SOLDIER_INITIAL_HEALTH, SOLDIER_SPEED,
    SOLDIER_DAMAGE, SOLDIER_FIRE_RATE, SOLDIER_RADIUS, SOLDIER_RANGE, INITIAL_SOLDIERS
} from '../constants';

type ZombieState = { id: number; position: THREE.Vector3; health: number; ref: React.RefObject<THREE.Group>; lastAttackTime: number; };
type BulletState = { id: number; position: THREE.Vector3; velocity: THREE.Vector3; damage: number; ref: React.RefObject<THREE.Group>; isPlayer: boolean; };
type ExplosionState = { id: number; position: THREE.Vector3; };

const AssaultRifleMesh = React.memo(({ isReloading, reloadTime }: { isReloading: boolean, reloadTime: number }) => {
    const groupRef = useRef<THREE.Group>(null!);
    const reloadProgress = useRef(0);

    useFrame((_, delta) => {
        if (!groupRef.current) return;
        if (isReloading) reloadProgress.current = Math.min(1, reloadProgress.current + delta / reloadTime);
        else reloadProgress.current = Math.max(0, reloadProgress.current - delta / (reloadTime * 0.5));
        const reloadPhase = Math.sin(reloadProgress.current * Math.PI);
        groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, reloadPhase * -0.2, delta * 15);
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, reloadPhase * (Math.PI / 6), delta * 15);
    });

    return (
        <group ref={groupRef}>
            <mesh position={[0, 0, 0]}><boxGeometry args={[0.1, 0.15, 0.6]} /><meshStandardMaterial color="#222" roughness={0.4} metalness={0.2} /></mesh>
            <mesh position={[0, 0.03, 0.6]}><cylinderGeometry args={[0.02, 0.02, 0.6]} /><meshStandardMaterial color="#111" roughness={0.2} metalness={0.5} /></mesh>
            <mesh position={[0, -0.15, 0.1]}><boxGeometry args={[0.08, 0.2, 0.2]} /><meshStandardMaterial color="#333" roughness={0.4} metalness={0.2} /></mesh>
            <mesh position={[0, -0.02, -0.45]}><boxGeometry args={[0.07, 0.1, 0.3]} /><meshStandardMaterial color="#222" roughness={0.4} metalness={0.2} /></mesh>
        </group>
    );
});

const SniperRifleMesh = React.memo(({ isReloading, reloadTime }: { isReloading: boolean, reloadTime: number }) => {
    const groupRef = useRef<THREE.Group>(null!);
    const reloadProgress = useRef(0);
    useFrame((_, delta) => {
        if (!groupRef.current) return;
        if (isReloading) reloadProgress.current = Math.min(1, reloadProgress.current + delta / reloadTime);
        else reloadProgress.current = Math.max(0, reloadProgress.current - delta / (reloadTime * 0.5));
        const reloadPhase = Math.sin(reloadProgress.current * Math.PI);
        groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, reloadPhase * -0.3, delta * 15);
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, reloadPhase * (Math.PI / 5), delta * 15);
    });
    return (
        <group ref={groupRef}>
            <mesh position={[0, 0, 0]}><boxGeometry args={[0.08, 0.12, 1.2]} /><meshStandardMaterial color="#3a3a3a" roughness={0.4} metalness={0.2} /></mesh>
            <mesh position={[0, 0, 0.85]}><cylinderGeometry args={[0.025, 0.025, 0.5]} /><meshStandardMaterial color="#111" roughness={0.2} metalness={0.5} /></mesh>
            <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.05, 0.05, 0.4]} /><meshStandardMaterial color="#1f1f1f" roughness={0.1} metalness={0.3} /></mesh>
        </group>
    );
});

const SwordMesh = React.memo(({ swinging }: { swinging: boolean; }) => {
    const groupRef = useRef<THREE.Group>(null!);
    useFrame((_, delta) => {
        if (!groupRef.current) return;
        const targetRotation = swinging ? -Math.PI / 1.5 : 0;
        const targetZ = swinging ? 0.5 : 0;
        groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, delta * 20);
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotation, delta * 20);
    });
    return (
        <group rotation={[0, 0, Math.PI / 8]} ref={groupRef}>
            <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.04, 0.05, 0.3]} /><meshStandardMaterial color="#4a4a4a" roughness={0.3} metalness={0.5}/></mesh>
            <mesh position={[0, 0.15, 0]} rotation={[0,0,Math.PI/2]}><boxGeometry args={[0.04, 0.2, 0.04]} /><meshStandardMaterial color="#333333" roughness={0.2} metalness={0.7} /></mesh>
            <mesh position={[0, 0.65, 0]}><boxGeometry args={[0.02, 1, 0.15]} /><meshStandardMaterial color="#c0c0c0" roughness={0.1} metalness={0.9} /></mesh>
        </group>
    );
});

const ZombieMesh = React.memo(({ zombieRef }: { zombieRef: React.RefObject<THREE.Group> }) => (
    <group ref={zombieRef}>
        <mesh castShadow position={[0, 1.25, 0]}><boxGeometry args={[0.5, 0.5, 0.5]} /><meshStandardMaterial color="#3a5a40" /></mesh>
        <mesh castShadow position={[0, 0.55, 0]}><boxGeometry args={[0.8, 1.1, 0.4]} /><meshStandardMaterial color="#588157" /></mesh>
    </group>
));

const SoldierMesh = React.memo(({ soldierRef }: { soldierRef: React.RefObject<THREE.Group> }) => {
    const carbonFiberMaterial = <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.7} />;
    const neonMaterial = <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={6} toneMapped={false} />;
    return (
        <group ref={soldierRef}>
            <mesh castShadow position={[0, 0.55, 0]}><boxGeometry args={[0.7, 1.0, 0.4]} />{carbonFiberMaterial}</mesh>
            <mesh castShadow position={[0, 1.25, 0]}><boxGeometry args={[0.5, 0.5, 0.5]} />{carbonFiberMaterial}</mesh>
            <mesh position={[0, 1.3, 0.255]}><boxGeometry args={[0.4, 0.1, 0.02]} />{neonMaterial}</mesh>
            <group position={[-0.45, 0.9, 0]}><mesh castShadow><boxGeometry args={[0.3, 0.4, 0.5]} />{carbonFiberMaterial}</mesh><mesh position={[0, 0, 0.255]}><boxGeometry args={[0.31, 0.41, 0.05]} />{neonMaterial}</mesh><pointLight color="#00ffff" intensity={5} distance={3} decay={2}/></group>
            <group position={[0.45, 0.9, 0]}><mesh castShadow><boxGeometry args={[0.3, 0.4, 0.5]} />{carbonFiberMaterial}</mesh><mesh position={[0, 0, 0.255]}><boxGeometry args={[0.31, 0.41, 0.05]} />{neonMaterial}</mesh><pointLight color="#00ffff" intensity={5} distance={3} decay={2}/></group>
        </group>
    );
});

const HelicopterMesh = React.memo(({ skinType }: { skinType: SkinType }) => {
    const mainRotorRef = useRef<THREE.Group>(null!);
    const tailRotorRef = useRef<THREE.Group>(null!);
    useFrame((_, delta) => {
        if (mainRotorRef.current) mainRotorRef.current.rotation.y += 25 * delta;
        if (tailRotorRef.current) tailRotorRef.current.rotation.x += 40 * delta;
    });
    const materials = useMemo(() => {
        if (skinType === SkinType.CARBON_FIBER_CHOPPER) {
            return { body: <meshStandardMaterial color="#1a1a1a" roughness={0.4} metalness={0.7} />, glass: <meshStandardMaterial color="lightblue" transparent opacity={0.3} />, neon: <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={8} toneMapped={false} />, rotor: <meshStandardMaterial color="#333" />, neonColor: "#00ffff" };
        }
        return { body: <meshStandardMaterial color="#556B2F" />, glass: <meshStandardMaterial color="grey" transparent opacity={0.4} />, neon: null, rotor: <meshStandardMaterial color="#222" />, neonColor: "" };
    }, [skinType]);
    return (
        <group scale={0.8}>
            <mesh castShadow position={[0, 0.6, 0]}><boxGeometry args={[1, 0.8, 3]} />{materials.body}</mesh>
            <mesh position={[0, 0.8, 1.2]}><boxGeometry args={[0.9, 0.6, 0.8]} />{materials.glass}</mesh>
            <mesh castShadow position={[0, 0.6, -2.5]}><boxGeometry args={[0.3, 0.4, 2]} />{materials.body}</mesh>
            <mesh castShadow position={[0, 1, -3.5]}><boxGeometry args={[0.15, 0.8, 0.4]} />{materials.body}</mesh>
            <group ref={mainRotorRef} position={[0, 1.1, 0.2]}><mesh><boxGeometry args={[0.1, 0.2, 0.1]} />{materials.rotor}</mesh><mesh rotation-y={Math.PI / 2}><boxGeometry args={[4, 0.05, 0.2]} />{materials.rotor}</mesh><mesh><boxGeometry args={[4, 0.05, 0.2]} />{materials.rotor}</mesh></group>
            <group ref={tailRotorRef} position={[0.22, 1, -3.5]}><mesh><boxGeometry args={[0.1, 0.1, 0.1]} />{materials.rotor}</mesh><mesh><boxGeometry args={[0.05, 1, 0.1]} />{materials.rotor}</mesh></group>
            <mesh castShadow position={[0.5, 0, 0.5]}><boxGeometry args={[0.1, 0.1, 2.5]}/>{materials.rotor}</mesh>
            <mesh castShadow position={[-0.5, 0, 0.5]}><boxGeometry args={[0.1, 0.1, 2.5]}/>{materials.rotor}</mesh>
            {materials.neon && (<group><mesh position={[0.55, 0.6, 0]}><boxGeometry args={[0.05, 0.1, 3]} />{materials.neon}</mesh><mesh position={[-0.55, 0.6, 0]}><boxGeometry args={[0.05, 0.1, 3]} />{materials.neon}</mesh><pointLight color={materials.neonColor} intensity={15} distance={5} decay={2}/></group>)}
        </group>
    );
});

const MemeSoldierMesh = React.memo(() => {
    const armRef = useRef<THREE.Group>(null!);
    useFrame(({ clock }) => { if (armRef.current) armRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 10) * 0.8; });
    const suitMaterial = <meshStandardMaterial color="#222" roughness={0.6} metalness={0.1} />;
    const skinMaterial = <meshStandardMaterial color="#FFFFFF" roughness={0.8} />;
    return (
        <group>
            <mesh castShadow position={[0, 1.25, 0]}><boxGeometry args={[0.5, 0.5, 0.5]} />{skinMaterial}</mesh>
            <mesh castShadow position={[0, 0.55, 0]}><boxGeometry args={[0.8, 1.1, 0.4]} />{suitMaterial}</mesh>
            <group ref={armRef} position={[-0.6, 0.8, 0]}><mesh><boxGeometry args={[0.2, 1.2, 0.2]}/></mesh><mesh position={[0, 0.6, 0]}><boxGeometry args={[0.25, 0.25, 0.25]}/>{skinMaterial}</mesh></group>
            <group position={[0.6, 0.4, 0]}><mesh><boxGeometry args={[0.2, 0.8, 0.2]}/>{suitMaterial}</mesh></group>
        </group>
    );
});

interface PlayerMeshProps { currentWeapon: WeaponType; isReloading: boolean; isSwinging: boolean; weaponConfig: Weapon; playerSkin: SkinType; }

const PlayerMesh = React.memo(React.forwardRef<THREE.Group, PlayerMeshProps>(({ currentWeapon, isReloading, isSwinging, weaponConfig, playerSkin }, ref) => {
    const PlayerModel = useMemo(() => {
        switch(playerSkin) {
            case SkinType.CARBON_FIBER_CHOPPER:
            case SkinType.MILITARY_CAMO_CHOPPER: return <HelicopterMesh skinType={playerSkin} />;
            case SkinType.MEME_SOLDIER: return <MemeSoldierMesh />;
            default: return null;
        }
    }, [playerSkin]);
    const weaponPosition = useMemo(() => {
         switch(playerSkin) {
            case SkinType.CARBON_FIBER_CHOPPER:
            case SkinType.MILITARY_CAMO_CHOPPER: return [-0.7, 0.6, 0.5] as const;
            case SkinType.MEME_SOLDIER: return [0.4, 0.8, 0.4] as const;
            default: return [-0.3, 0.8, 0.4] as const;
        }
    }, [playerSkin]);
    return (
        <group ref={ref}>
            <group rotation={[0, Math.PI, 0]}>
                {PlayerModel}
                <group position={new THREE.Vector3(...weaponPosition)}>
                    {currentWeapon === WeaponType.ASSAULT && <AssaultRifleMesh isReloading={isReloading} reloadTime={weaponConfig.reloadTime} />}
                    {currentWeapon === WeaponType.SNIPER && <SniperRifleMesh isReloading={isReloading} reloadTime={weaponConfig.reloadTime} />}
                    {currentWeapon === WeaponType.SWORD && <SwordMesh swinging={isSwinging} />}
                </group>
            </group>
        </group>
    );
}));

const BulletMesh = React.memo(({ bulletRef }: { bulletRef: React.RefObject<THREE.Group> }) => (
    <group ref={bulletRef}><mesh><sphereGeometry args={[0.1, 8, 8]} /><meshStandardMaterial color="#ADFF2F" emissive="#ADFF2F" emissiveIntensity={4} /></mesh><pointLight color="#ADFF2F" intensity={5} distance={3} /></group>
));

const ExplosionParticles = React.memo(({ position, onComplete }: { position: THREE.Vector3; onComplete: () => void }) => {
    const pointsRef = useRef<THREE.Points>(null!);
    const materialRef = useRef<THREE.PointsMaterial>(null!);
    const { clock } = useThree();
    const startTime = useRef(clock.getElapsedTime());
    const duration = 0.7;
    const particles = useMemo(() => {
        const positions = new Float32Array(50 * 3); const velocities: THREE.Vector3[] = [];
        for (let i = 0; i < 50; i++) { positions.set([position.x, position.y + 0.5, position.z], i * 3); velocities.push(new THREE.Vector3((Math.random() - 0.5) * 10, Math.random() * 10, (Math.random() - 0.5) * 10)); }
        return { positions, velocities };
    }, [position]);
    useFrame((state, delta) => {
        const elapsedTime = state.clock.getElapsedTime() - startTime.current;
        if (elapsedTime > duration) { onComplete(); return; }
        if (pointsRef.current && materialRef.current) {
          const positions = pointsRef.current.geometry.attributes.position.array as Float32Array;
          for (let i = 0; i < 50; i++) { const i3 = i * 3; positions[i3] += particles.velocities[i].x * delta; positions[i3+1] += particles.velocities[i].y * delta; positions[i3+2] += particles.velocities[i].z * delta; particles.velocities[i].y -= 20 * delta; }
          pointsRef.current.geometry.attributes.position.needsUpdate = true; materialRef.current.opacity = 1.0 - (elapsedTime / duration);
        }
    });
    return (<points ref={pointsRef}><bufferGeometry><bufferAttribute attach="attributes-position" count={50} array={particles.positions} itemSize={3} /></bufferGeometry><pointsMaterial ref={materialRef} color="#FF4500" size={0.2} transparent blending={THREE.AdditiveBlending} /></points>);
});

function GameScene({ onGameWin, onGameOver, onStatsUpdate, teamUpgrades, wave, playerSkin }: { onGameWin: (money: number) => void; onGameOver: () => void; onStatsUpdate: (stats: GameStats) => void; teamUpgrades: TeamUpgrades; wave: number; playerSkin: SkinType; }) {
    const { camera, scene } = useThree();
    const keys = useKeyboardControls();
    const audioContext = useRef<AudioContext | null>(null);
    const playerHealth = useRef(PLAYER_INITIAL_HEALTH + (teamUpgrades.playerHealth * 20));
    const playerPosition = useRef(new THREE.Vector3(0, 0, 10));
    const playerRotation = useRef(new THREE.Euler(0, Math.PI, 0, 'YXZ'));
    const playerModelRef = useRef<THREE.Group>(null!);
    const smoothedLookAt = useRef(new THREE.Vector3(0, 1.2, 0));
    const [currentWeapon, setCurrentWeapon] = useState<WeaponType>(WeaponType.ASSAULT);
    const weaponConfig = useRef(WEAPONS[currentWeapon]);
    const ammo = useRef(weaponConfig.current.ammo);
    const lastShotTime = useRef(0);
    const [isReloading, setIsReloading] = useState(false);
    const [isSwinging, setIsSwinging] = useState(false);
    const [isAiming, setIsAiming] = useState(false);
    const mKeyWasPressed = useRef(false);
    const zombies = useRef<ZombieState[]>([]);
    const soldiers = useRef<SoldierState[]>([]);
    const bullets = useRef<BulletState[]>([]);
    const [explosions, setExplosions] = useState<ExplosionState[]>([]);
    const nextId = useRef(0);
    const [zombieComponents, setZombieComponents] = useState<React.ReactElement[]>([]);
    const [soldierComponents, setSoldierComponents] = useState<React.ReactElement[]>([]);
    const [bulletComponents, setBulletComponents] = useState<React.ReactElement[]>([]);
    const prevEntityCounts = useRef({ zombies: 0, soldiers: 0, bullets: 0 });
    const lastHelicopterSoundTime = useRef(0);
    
    useEffect(() => { scene.background = new THREE.Color('#0a0a0a'); return () => { scene.background = null; }; }, [scene]);
    useEffect(() => { if (!audioContext.current) audioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)(); }, []);

    const playSound = useCallback((type: 'shoot' | 'hit' | 'explode' | 'swoosh' | 'reload', volume = 1) => { /* ... sound implementation ... */ }, []);
    const playHelicopterSound = useCallback(() => {
        if (!audioContext.current || audioContext.current.state === 'suspended') audioContext.current?.resume();
        if (!audioContext.current) return; const ctx = audioContext.current;
        const playWord = (time: number, pitch: number) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.connect(g).connect(ctx.destination); o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch, ctx.currentTime + time); g.gain.setValueAtTime(0.1, ctx.currentTime + time); g.gain.linearRampToValueAtTime(0, ctx.currentTime + time + 0.2); o.start(ctx.currentTime + time); o.stop(ctx.currentTime + time + 0.2); };
        const sequence = () => { playWord(0, 220); playWord(0.15, 260); playWord(0.3, 240); playWord(0.45, 220); };
        sequence(); setTimeout(sequence, 700);
    }, []);

    const resetGameState = useCallback(() => {
    zombies.current = [];
    soldiers.current = [];
    bullets.current = [];
    setExplosions([]);
    playerHealth.current = PLAYER_INITIAL_HEALTH + teamUpgrades.playerHealth * 20;
    playerPosition.current.set(0, 0, 10);
    playerRotation.current.set(0, Math.PI, 0);

    for (let i = 0; i < ZOMBIES_PER_WAVE * wave; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = ARENA_SIZE / 2.5 + Math.random() * 5;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      zombies.current.push({
        id: nextId.current++,
        position: new THREE.Vector3(x, 0, z),
        health: ZOMBIE_INITIAL_HEALTH * (1 + (wave - 1) * 0.1),
        ref: React.createRef(),
        lastAttackTime: 0,
      });
    }

    for (let i = 0; i < INITIAL_SOLDIERS; i++) {
        const x = (Math.random() - 0.5) * 5;
        const z = 12 + (Math.random() - 0.5) * 5;
        soldiers.current.push({
            id: nextId.current++,
            position: new THREE.Vector3(x, 0, z),
            health: SOLDIER_INITIAL_HEALTH,
            ref: React.createRef(),
            targetId: null,
            lastShotTime: 0
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wave, teamUpgrades]);

    useEffect(() => resetGameState(), [resetGameState]);

    useEffect(() => {
        const weapon = WEAPONS[currentWeapon];
        let damageMultiplier = 1;
        if (currentWeapon === WeaponType.ASSAULT) damageMultiplier += teamUpgrades.assaultDamage * 0.1;
        if (currentWeapon === WeaponType.SNIPER) damageMultiplier += teamUpgrades.sniperDamage * 0.1;
        
        weaponConfig.current = {
            ...weapon,
            damage: weapon.damage * damageMultiplier,
            ammo: weapon.ammo + Math.floor((weapon.ammo * teamUpgrades.ammoCapacity * 0.1))
        };
        
        if(!isReloading && currentWeapon !== WeaponType.SWORD) {
            ammo.current = weaponConfig.current.ammo;
        }
    }, [currentWeapon, teamUpgrades, isReloading]);

    const addBullet = useCallback((pos: THREE.Vector3, vel: THREE.Vector3, dmg: number, isPlayer: boolean) => {
        bullets.current.push({
            id: nextId.current++,
            position: pos.clone(),
            velocity: vel,
            damage: dmg,
            ref: React.createRef(),
            isPlayer,
        });
    }, []);

    useFrame((state, delta) => {
        const time = state.clock.getElapsedTime();

        if (keys['KeyM'] && !mKeyWasPressed.current) { setIsAiming(prev => !prev); }
        mKeyWasPressed.current = !!keys['KeyM'];
        
        if (keys['ArrowLeft'] || keys['KeyA']) playerRotation.current.y += PLAYER_ROTATION_SPEED * delta;
        if (keys['ArrowRight'] || keys['KeyD']) playerRotation.current.y -= PLAYER_ROTATION_SPEED * delta;
        
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(playerRotation.current);
        const right = new THREE.Vector3(1, 0, 0).applyEuler(playerRotation.current);
        const finalMovement = new THREE.Vector3();
        
        if (keys['ArrowUp'] || keys['KeyW']) finalMovement.add(forward);
        if (keys['ArrowDown'] || keys['KeyS']) finalMovement.sub(forward);

        if (finalMovement.lengthSq() > 0) {
            const speed = isAiming ? PLAYER_SPEED / 2 : PLAYER_SPEED;
            playerPosition.current.add(finalMovement.normalize().multiplyScalar(speed * delta));
            if (playerSkin === SkinType.MEME_SOLDIER && time > lastHelicopterSoundTime.current + 2) {
                playHelicopterSound();
                lastHelicopterSoundTime.current = time;
            }
        }
        
        playerPosition.current.x = Math.max(-ARENA_SIZE/2 + PLAYER_RADIUS, Math.min(ARENA_SIZE/2 - PLAYER_RADIUS, playerPosition.current.x));
        playerPosition.current.z = Math.max(-ARENA_SIZE/2 + PLAYER_RADIUS, Math.min(ARENA_SIZE/2 - PLAYER_RADIUS, playerPosition.current.z));
        
        if (playerModelRef.current) {
            playerModelRef.current.position.copy(playerPosition.current);
            playerModelRef.current.rotation.copy(playerRotation.current);
        }

        const baseOffset = playerSkin === SkinType.MEME_SOLDIER ? new THREE.Vector3(0, 4, 7) : new THREE.Vector3(0, 5, 8);
        const aimingOffset = playerSkin === SkinType.MEME_SOLDIER ? new THREE.Vector3(1.5, 2.5, 4) : new THREE.Vector3(2, 3, 5);
        const currentOffset = isAiming ? aimingOffset : baseOffset;

        currentOffset.applyEuler(playerRotation.current);
        const targetCameraPos = playerPosition.current.clone().add(currentOffset);
        camera.position.lerp(targetCameraPos, delta * 5);
        const immediateLookAtTarget = playerPosition.current.clone().add(new THREE.Vector3(0, 1.2, 0));
        smoothedLookAt.current.lerp(immediateLookAtTarget, delta * 5);
        camera.lookAt(smoothedLookAt.current);

        const targetFov = isAiming ? (currentWeapon === WeaponType.SNIPER ? 40 : 60) : 75;
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, delta * 10);
        camera.updateProjectionMatrix();

        if (keys['Digit1']) setCurrentWeapon(WeaponType.ASSAULT);
        if (keys['Digit2']) setCurrentWeapon(WeaponType.SNIPER);
        if (keys['Digit3']) setCurrentWeapon(WeaponType.SWORD);

        if (keys['Space'] && time > lastShotTime.current && !isReloading) {
            const fireRate = weaponConfig.current.fireRate;
            if (time > lastShotTime.current + 1 / fireRate) {
                if (currentWeapon === WeaponType.SWORD) {
                     if (!isSwinging) {
                        setIsSwinging(true);
                        playSound('swoosh');
                        setTimeout(() => setIsSwinging(false), 300);
                        zombies.current.forEach(z => {
                            if (z.position.distanceTo(playerPosition.current) < weaponConfig.current.range) {
                                z.health -= weaponConfig.current.damage;
                                playSound('hit');
                            }
                        });
                     }
                } else if (ammo.current > 0) {
                    ammo.current--;
                    const bulletVelocity = new THREE.Vector3(0, 0, -150).applyEuler(camera.rotation);
                    addBullet(camera.position, bulletVelocity, weaponConfig.current.damage, true);
                    playSound('shoot', 0.5);
                } else {
                    setIsReloading(true);
                    playSound('reload');
                    setTimeout(() => {
                        ammo.current = weaponConfig.current.ammo;
                        setIsReloading(false);
                    }, weaponConfig.current.reloadTime * 1000);
                }
                lastShotTime.current = time;
            }
        }
        
        bullets.current = bullets.current.filter(b => {
            b.position.add(b.velocity.clone().multiplyScalar(delta));
            if (b.ref.current) b.ref.current.position.copy(b.position);
            return Math.abs(b.position.x) < ARENA_SIZE / 2 && Math.abs(b.position.z) < ARENA_SIZE / 2;
        });

        soldiers.current.forEach(soldier => { /* soldier AI implementation would go here */ });
        zombies.current.forEach(zombie => { /* zombie AI and collision */ });

        if (zombies.current.length !== prevEntityCounts.current.zombies) {
            setZombieComponents(zombies.current.map(z => <ZombieMesh key={z.id} zombieRef={z.ref} />));
            prevEntityCounts.current.zombies = zombies.current.length;
        }
        if (soldiers.current.length !== prevEntityCounts.current.soldiers) {
            setSoldierComponents(soldiers.current.map(s => <SoldierMesh key={s.id} soldierRef={s.ref} />));
            prevEntityCounts.current.soldiers = soldiers.current.length;
        }
        if (bullets.current.length !== prevEntityCounts.current.bullets) {
            setBulletComponents(bullets.current.map(b => <BulletMesh key={b.id} bulletRef={b.ref} />));
            prevEntityCounts.current.bullets = bullets.current.length;
        }

        if (playerHealth.current <= 0) { onGameOver(); }
        onStatsUpdate({ health: Math.max(0, Math.round(playerHealth.current)), ammo: currentWeapon === WeaponType.SWORD ? Infinity : ammo.current, zombiesLeft: zombies.current.length, soldiersLeft: soldiers.current.length, wave, weapon: currentWeapon, isAiming });
        if (zombies.current.length === 0 && playerHealth.current > 0) { onGameWin((ZOMBIES_PER_WAVE * wave * MONEY_PER_KILL) + (MONEY_PER_WAVE * wave)); }
    });

    return (
        <>
            <ambientLight intensity={0.1} />
            <fog attach="fog" args={['#000000', 10, ARENA_SIZE * 0.7]} />
            <group>
                <Plane args={[ARENA_SIZE, ARENA_SIZE]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                    <meshStandardMaterial color="#2a2a2a" />
                </Plane>
            </group>
            <pointLight position={[0, 8, 0]} intensity={150} distance={25} color="#ffcc99" castShadow decay={2} />
            <pointLight position={[-15, 4, -15]} intensity={100} distance={20} color="#ff9977" castShadow decay={2} />
            <pointLight position={[15, 4, 15]} intensity={100} distance={20} color="#99aaff" castShadow decay={2} />
            <PlayerMesh ref={playerModelRef} currentWeapon={currentWeapon} isReloading={isReloading} isSwinging={isSwinging} weaponConfig={weaponConfig.current} playerSkin={playerSkin} />
            {zombieComponents} {soldierComponents} {bulletComponents}
            {explosions.map(e => <ExplosionParticles key={e.id} position={e.position} onComplete={() => setExplosions(prev => prev.filter(exp => exp.id !== e.id))} />)}
        </>
    );
}

const Game: React.FC<{ onGameWin: (money: number) => void; onGameOver: () => void; onStatsUpdate: (stats: GameStats) => void; teamUpgrades: TeamUpgrades; wave: number; playerSkin: SkinType;}> = (props) => {
    return (
        <div className="absolute top-0 left-0 w-full h-full cursor-crosshair">
            <Canvas shadows gl={{ antialias: true }} camera={{ fov: 75, near: 0.1, far: 1000 }}>
                <Suspense fallback={null}><GameScene {...props} /></Suspense>
            </Canvas>
        </div>
    );
};

export default Game;
