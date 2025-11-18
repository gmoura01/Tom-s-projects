import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GameState, GameStats, TeamUpgrades, WeaponType, SkinType } from '../types';
import { UPGRADES } from '../constants';

interface UIProps {
  gameState: GameState;
  stats: GameStats;
  money: number;
  upgrades: TeamUpgrades;
  playerSkin: SkinType;
  onSetPlayerSkin: (skin: SkinType) => void;
  onStartGame: () => void;
  onNextWave: () => void;
  onReturnToMenu: () => void;
  onBuyUpgrade: (id: keyof TeamUpgrades) => void;
}

const UIButton: React.FC<{onClick: () => void, children: React.ReactNode, className?: string}> = ({ onClick, children, className }) => (
  <button
    onClick={onClick}
    className={`px-8 py-3 bg-blue-600 text-white border-2 border-blue-800 rounded-md hover:bg-blue-700 hover:text-gray-100 transition-all text-xl font-bold uppercase tracking-widest shadow-lg ${className}`}
  >
    {children}
  </button>
);

const SkinButton: React.FC<{onClick: () => void, children: React.ReactNode, isActive: boolean}> = ({ onClick, children, isActive }) => (
    <button
        onClick={onClick}
        className={`px-6 py-2 border-2 rounded-md transition-all text-lg font-bold uppercase tracking-widest ${
            isActive 
            ? 'bg-blue-600 text-white border-blue-800 shadow-lg' 
            : 'bg-white text-blue-700 border-blue-300 hover:bg-blue-100'
        }`}
    >
        {children}
    </button>
);

const MainMenu: React.FC<{onStartGame: () => void; playerSkin: SkinType; onSetPlayerSkin: (skin: SkinType) => void;}> = ({ onStartGame, playerSkin, onSetPlayerSkin }) => (
  <div className="absolute inset-0 bg-sky-100 bg-opacity-90 flex flex-col justify-center items-center gap-6">
    <h1 className="text-8xl font-black text-blue-800 drop-shadow-[0_2px_1px_rgba(0,0,0,0.2)]">
      MILITARY STRIKE FORCE
    </h1>
    <p className="text-2xl text-blue-700">The zombie soldiers are coming. Hold the line.</p>
    
    <div className="mt-4 flex flex-col items-center gap-4">
        <h2 className="text-xl text-blue-800 font-semibold">CHOOSE YOUR SKIN</h2>
        <div className="flex gap-4">
            <SkinButton onClick={() => onSetPlayerSkin(SkinType.CARBON_FIBER_CHOPPER)} isActive={playerSkin === SkinType.CARBON_FIBER_CHOPPER}>Carbon Chopper</SkinButton>
            <SkinButton onClick={() => onSetPlayerSkin(SkinType.MILITARY_CAMO_CHOPPER)} isActive={playerSkin === SkinType.MILITARY_CAMO_CHOPPER}>Military Camo</SkinButton>
            <SkinButton onClick={() => onSetPlayerSkin(SkinType.MEME_SOLDIER)} isActive={playerSkin === SkinType.MEME_SOLDIER}>Meme Soldier</SkinButton>
        </div>
    </div>
    
    <UIButton onClick={onStartGame} className="mt-8">Start New Game</UIButton>
  </div>
);

const HUD: React.FC<{stats: GameStats}> = ({ stats }) => (
    <div className="absolute bottom-0 left-0 right-0 p-4 bg-white/70 backdrop-blur-sm text-gray-800 flex justify-between items-center text-2xl font-semibold rounded-t-lg">
        <div>
            <span className="font-bold text-red-600">HEALTH: </span>{stats.health}
        </div>
        <div className="text-center">
            <div><span className="font-bold">WAVE: </span>{stats.wave} | <span className="font-bold">ZOMBIES: </span>{stats.zombiesLeft}</div>
            <div><span className="font-bold text-blue-600">SQUAD: </span>{stats.soldiersLeft}</div>
        </div>
        <div>
            <span className="font-bold">{stats.weapon.toUpperCase()}: </span>{stats.ammo === Infinity ? '∞' : stats.ammo}
        </div>
    </div>
);

const UpgradeScreen: React.FC<{money: number, upgrades: TeamUpgrades, onBuyUpgrade: (id: keyof TeamUpgrades) => void, onNextWave: () => void, wave: number}> = ({ money, upgrades, onBuyUpgrade, onNextWave, wave }) => (
    <div className="absolute inset-0 bg-sky-100 bg-opacity-95 flex flex-col justify-center items-center gap-4 p-8 overflow-y-auto">
        <h2 className="text-6xl font-black text-blue-800">WAVE {wave} COMPLETE</h2>
        <p className="text-2xl text-blue-600">Funds Available: ${money}</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8 w-full max-w-6xl">
            {UPGRADES.map(upgrade => {
                const currentLevel = upgrades[upgrade.id];
                const cost = upgrade.cost + (currentLevel * upgrade.costIncrease);
                const canAfford = money >= cost;
                const isMaxLevel = currentLevel >= upgrade.maxLevel;

                return (
                    <div key={upgrade.id} className="bg-white rounded-lg shadow-md border-2 border-blue-200 p-4 flex flex-col gap-2">
                        <h3 className="text-2xl font-bold text-blue-800">{upgrade.name} <span className="text-lg text-blue-600">(Lvl {currentLevel}/{upgrade.maxLevel})</span></h3>
                        <p className="text-gray-700 h-12 flex-grow">{upgrade.description}</p>
                        <button 
                            onClick={() => onBuyUpgrade(upgrade.id)}
                            disabled={!canAfford || isMaxLevel}
                            className="mt-auto px-4 py-2 bg-blue-600 text-white border border-blue-800 rounded-md disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed hover:bg-blue-700 transition"
                        >
                            {isMaxLevel ? 'MAX LEVEL' : `Upgrade ($${cost})`}
                        </button>
                    </div>
                );
            })}
        </div>
        <UIButton onClick={onNextWave} className="mt-8">Start Next Wave</UIButton>
    </div>
);

const GameOverZombieMesh = React.memo(({ position }: { position: [number, number, number] }) => {
    const ref = useRef<THREE.Group>(null!);

    useFrame(({ camera }) => {
        if (ref.current) {
            const targetPosition = new THREE.Vector3(camera.position.x, ref.current.position.y, camera.position.z);
            ref.current.lookAt(targetPosition);
        }
    });

    return (
        <group ref={ref} position={position}>
            <mesh position={[0, 1.25, 0]}>
                <boxGeometry args={[0.5, 0.5, 0.5]} />
                <meshStandardMaterial color="#3a5a40" />
            </mesh>
            <mesh position={[0, 0.55, 0]}>
                <boxGeometry args={[0.8, 1.1, 0.4]} />
                <meshStandardMaterial color="#588157" />
            </mesh>
        </group>
    );
});

const GameOverScene = () => {
    const zombies = useMemo(() => {
        const positions: [number, number, number][] = [];
        const rows = 5;
        const cols = 10;
        const spacing = 2.5;
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const x = (col - (cols - 1) / 2) * spacing;
                const z = -8 - row * (spacing + 0.5);
                positions.push([x, 0, z]);
            }
        }
        return positions;
    }, []);

    return (
        <Canvas camera={{ position: [0, 1.5, 0], fov: 70 }}>
            <ambientLight intensity={0.3} />
            <directionalLight position={[0, 3, 5]} intensity={1.5} color="#ff4444" />
            <fog attach="fog" args={['#111111', 10, 40]} />
            {zombies.map((pos, i) => <GameOverZombieMesh key={i} position={pos} />)}
        </Canvas>
    );
};

const EndScreen: React.FC<{title: string, subtitle: string, onAction: () => void, actionText: string}> = ({ title, subtitle, onAction, actionText }) => (
    <div className="absolute inset-0 bg-black">
        <div className="absolute inset-0 z-0 opacity-70">
            <GameOverScene />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent flex flex-col justify-center items-center gap-6 text-center z-10">
            <h1 className="text-9xl font-black text-red-600 drop-shadow-[0_4px_2px_rgba(0,0,0,0.8)]">{title}</h1>
            <p className="text-3xl text-gray-200 drop-shadow-[0_2px_1px_rgba(0,0,0,0.8)]">{subtitle}</p>
            <UIButton onClick={onAction} className="mt-8 bg-red-700 border-red-900 hover:bg-red-800">{actionText}</UIButton>
        </div>
    </div>
);

const AimingReticle: React.FC<{ weapon: WeaponType }> = ({ weapon }) => {
    if (weapon === WeaponType.ASSAULT) {
        return <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-red-500 rounded-full border border-white" />;
    }
    if (weapon === WeaponType.SNIPER) {
        return (
            <div className="absolute inset-0 pointer-events-none flex justify-center items-center" style={{ background: 'radial-gradient(circle, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 30vh, rgba(0,0,0,0.85) 35vh)' }}>
                <div className="w-[60vh] h-[60vh] relative">
                    <div className="absolute inset-0 rounded-full border border-gray-500 opacity-20"></div>
                    <div className="absolute top-[10%] left-1/2 -translate-x-1/2 h-[35%] w-0.5 bg-black"></div>
                    <div className="absolute bottom-[10%] left-1/2 -translate-x-1/2 h-[35%] w-0.5 bg-black"></div>
                    <div className="absolute left-[10%] top-1/2 -translate-y-1/2 w-[35%] h-0.5 bg-black"></div>
                    <div className="absolute right-[10%] top-1/2 -translate-y-1/2 w-[35%] h-0.5 bg-black"></div>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 h-full w-1.5 bg-black/70"></div>
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1.5 bg-black/70"></div>
                </div>
            </div>
        );
    }
    return null;
};


const UI: React.FC<UIProps> = ({ gameState, stats, money, upgrades, playerSkin, onSetPlayerSkin, onStartGame, onNextWave, onReturnToMenu, onBuyUpgrade }) => {
  return (
    <>
      {gameState === 'menu' && <MainMenu onStartGame={onStartGame} playerSkin={playerSkin} onSetPlayerSkin={onSetPlayerSkin} />}
      {gameState === 'playing' && <HUD stats={stats} />}
      {(gameState === 'upgrades' || gameState === 'won') && <UpgradeScreen money={money} upgrades={upgrades} onBuyUpgrade={onBuyUpgrade} onNextWave={onNextWave} wave={stats.wave} />}
      {gameState === 'gameOver' && <EndScreen title="GAME OVER" subtitle="The horde has overcome you." onAction={onReturnToMenu} actionText="Return to Menu" />}
      
      {gameState === 'playing' && !stats.isAiming && <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white/80 rounded-full" />}
      
      {gameState === 'playing' && stats.isAiming && <AimingReticle weapon={stats.weapon} />}
    </>
  );
};

export default UI;
