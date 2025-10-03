'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import IntroScreen from '@/components/IntroScreen';
import GameLobby from '@/components/GameLobby';
import GamePlay from '@/components/GamePlay';
import { useSocket } from '@/hooks/useSocket';

export default function Home() {
  const [gameState, setGameState] = useState<'intro' | 'lobby' | 'playing'>('intro');
  const { socket, isConnected } = useSocket();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="min-h-screen"
      >
        {gameState === 'intro' && (
          <IntroScreen onStateChange={setGameState} />
        )}
        
        {gameState === 'lobby' && (
          <GameLobby 
            socket={socket} 
            onGameStart={() => {
              // Small delay to ensure socket event is processed
              setTimeout(() => setGameState('playing'), 100);
            }}
            onBack={() => setGameState('intro')}
          />
        )}
        
        {gameState === 'playing' && (
          <GamePlay 
            socket={socket}
            onGameEnd={() => setGameState('intro')}
          />
        )}
      </motion.div>
    </div>
  );
}
