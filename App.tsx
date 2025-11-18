import React, { useState, useCallback, useMemo } from 'react';
import Game from './components/Game';
import UI from './components/UI';
import { GameState, GameStats, TeamUpgrades, SkinType } from './types';
import { INITIAL_MONEY, INITIAL_UPGRADES, UPGRADES, PLAYER_INITIAL_HEALTH, ZOMBIES_PER_WAVE, WEAPONS, INITIAL_SOLDIERS } from './constants';

function App() {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [money, setMoney] = useState(INITIAL_MONEY);
  const [teamUpgrades, setTeamUpgrades] = useState<TeamUpgrades>(INITIAL_UPGRADES);
  const [wave, setWave] = useState(1);
  const [playerSkin, setPlayerSkin] = useState<SkinType>(SkinType.CARBON_FIBER_CHOPPER);
  
  const initialPlayerHealth = useMemo(() => 
    PLAYER_INITIAL_HEALTH + (teamUpgrades.playerHealth * 20),
    [teamUpgrades.playerHealth]
  );
  
  const [gameStats, setGameStats] = useState<GameStats>({
    health: initialPlayerHealth,
    ammo: WEAPONS.assault.ammo,
    zombiesLeft: ZOMBIES_PER_WAVE * wave,
    soldiersLeft: 0,
    wave: 1,
    weapon: WEAPONS.assault.type,
    isAiming: false,
  });

  const handleGameWin = useCallback((earnedMoney: number) => {
    setMoney(prev => prev + earnedMoney);
    setGameState('upgrades');
  }, []);

  const handleGameOver = useCallback(() => {
    setGameState('gameOver');
  }, []);

  const handleStartGame = useCallback(() => {
    const newWave = 1;
    setWave(newWave);
    setMoney(INITIAL_MONEY);
    setTeamUpgrades(INITIAL_UPGRADES);
    setGameStats(prev => ({
      ...prev,
      health: PLAYER_INITIAL_HEALTH,
      zombiesLeft: ZOMBIES_PER_WAVE * newWave,
      soldiersLeft: INITIAL_SOLDIERS,
      wave: newWave,
      isAiming: false,
    }));
    setGameState('playing');
  }, []);

  const handleNextWave = useCallback(() => {
    const newWave = wave + 1;
    setWave(newWave);
     setGameStats(prev => ({
      ...prev,
      health: initialPlayerHealth,
      zombiesLeft: ZOMBIES_PER_WAVE * newWave,
      soldiersLeft: INITIAL_SOLDIERS,
      wave: newWave,
      isAiming: false,
    }));
    setGameState('playing');
  }, [wave, initialPlayerHealth]);
  
  const handleReturnToMenu = useCallback(() => {
    setGameState('menu');
  }, []);

  const handleBuyUpgrade = useCallback((upgradeId: keyof TeamUpgrades) => {
    const upgradeInfo = UPGRADES.find(u => u.id === upgradeId);
    if (!upgradeInfo) return;

    const currentLevel = teamUpgrades[upgradeId];

    if (currentLevel < upgradeInfo.maxLevel) {
      const cost = upgradeInfo.cost + (currentLevel * upgradeInfo.costIncrease);
      if (money >= cost) {
        setMoney(prev => prev - cost);
        setTeamUpgrades(prev => ({
          ...prev,
          [upgradeId]: prev[upgradeId] + 1,
        }));
      }
    }
  }, [money, teamUpgrades]);

  return (
    <main className="relative w-screen h-screen bg-black font-mono select-none">
      {gameState === 'playing' && (
        <Game
          onGameWin={handleGameWin}
          onGameOver={handleGameOver}
          onStatsUpdate={setGameStats}
          teamUpgrades={teamUpgrades}
          wave={wave}
          playerSkin={playerSkin}
          key={wave} // Force re-mount for new wave
        />
      )}
      <UI
        gameState={gameState}
        stats={gameStats}
        money={money}
        upgrades={teamUpgrades}
        playerSkin={playerSkin}
        onSetPlayerSkin={setPlayerSkin}
        onStartGame={handleStartGame}
        onNextWave={handleNextWave}
        onReturnToMenu={handleReturnToMenu}
        onBuyUpgrade={handleBuyUpgrade}
      />
    </main>
  );
}

export default App;
