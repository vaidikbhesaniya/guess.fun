'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Socket } from 'socket.io-client';
import gsap from 'gsap';

interface Player {
  id: string;
  name: string;
  ready: boolean;
  alive: boolean;
  score: number;
}

interface GamePlayProps {
  socket: Socket | null;
  onGameEnd: () => void;
}

export default function GamePlay({ socket, onGameEnd }: GamePlayProps) {
  const [currentRound, setCurrentRound] = useState(1);
  const [players, setPlayers] = useState<Player[]>([]);
  const [myChoice, setMyChoice] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [submittedCount, setSubmittedCount] = useState(0);
  const [totalAlive, setTotalAlive] = useState(0);
  const [showRoundResult, setShowRoundResult] = useState(false);
  const [roundResult, setRoundResult] = useState<{
    round: number;
    choices: Record<string, number>;
    target: number;
    winner: string;
    eliminated: string;
  } | null>(null);
  const [gameWinner, setGameWinner] = useState<Player | null>(null);
  const [showGameEnd, setShowGameEnd] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const hasStartedTimer = useRef(false);

  // Start timer immediately on mount
  useEffect(() => {
    if (!hasStartedTimer.current) {
      hasStartedTimer.current = true;
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('game-started', (data) => {
      console.log('Game started with players:', data.players);
      setCurrentRound(data.round);
      setPlayers(data.players);
      setTotalAlive(data.players.filter((p: Player) => p.alive).length);
      setHasSubmitted(false);
      setMyChoice('');
      setSubmittedCount(0);
    });

    socket.on('choice-submitted', (data) => {
      setSubmittedCount(data.totalSubmitted);
      setTotalAlive(data.totalAlive);
    });

    socket.on('round-ended', (data) => {
      // Stop timer when round ends
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      
      setRoundResult(data);
      setPlayers(data.players);
      setShowRoundResult(true);
      
      if (resultRef.current) {
        gsap.fromTo(
          resultRef.current,
          { scale: 0, rotation: -180 },
          { scale: 1, rotation: 0, duration: 0.8, ease: 'back.out(1.7)' }
        );
      }

      setTimeout(() => {
        setShowRoundResult(false);
      }, 4500);
    });

    socket.on('next-round', (data) => {
      setCurrentRound(data.round);
      setPlayers(data.players);
      setHasSubmitted(false);
      setMyChoice('');
      setSubmittedCount(0);
      setTotalAlive(data.players.filter((p: Player) => p.alive).length);
      setTimeLeft(60);
      
      // Start new timer for next round
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    });

    socket.on('game-ended', (data) => {
      setGameWinner(data.winner);
      setPlayers(data.players);
      setShowGameEnd(true);
    });

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      socket.off('game-started');
      socket.off('choice-submitted');
      socket.off('round-ended');
      socket.off('next-round');
      socket.off('game-ended');
    };
  }, [socket]);

  const handleSubmitChoice = () => {
    const choice = parseInt(myChoice);
    
    if (isNaN(choice) || choice < 1 || choice > 100) {
      alert('Please enter a number between 1 and 100');
      return;
    }

    if (socket) {
      socket.emit('submit-choice', { choice });
      setHasSubmitted(true);
    }
  };

  const handleRandomChoice = () => {
    const random = Math.floor(Math.random() * 100) + 1;
    setMyChoice(random.toString());
  };

  const currentPlayer = players.find(p => p.id === socket?.id);
  const isAlive = currentPlayer?.alive ?? true; // Default to true until we know otherwise
  const alivePlayers = players.filter(p => p.alive);

  // Auto-submit when timer reaches 0
  useEffect(() => {
    if (timeLeft === 0 && !hasSubmitted && isAlive && socket) {
      const randomChoice = Math.floor(Math.random() * 100) + 1;
      socket.emit('submit-choice', { choice: randomChoice });
      setHasSubmitted(true);
      setMyChoice(randomChoice.toString());
    }
  }, [timeLeft, hasSubmitted, isAlive, socket]);

  if (showGameEnd) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white/10 backdrop-blur-lg rounded-3xl p-12 max-w-2xl w-full shadow-2xl text-center"
        >
          <motion.h1
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-6xl font-bold text-yellow-400 mb-8"
          >
            🏆 Game Over! 🏆
          </motion.h1>

          {gameWinner && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.4, type: 'spring' }}
              className="mb-8"
            >
              <p className="text-3xl text-white mb-4">Winner:</p>
              <p className="text-5xl font-bold text-yellow-400">{gameWinner.name}</p>
              <p className="text-2xl text-purple-200 mt-4">Score: {gameWinner.score}</p>
            </motion.div>
          )}

          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="bg-white/20 rounded-xl p-6 mb-8"
          >
            <h3 className="text-2xl font-bold text-white mb-4">Final Standings</h3>
            {players
              .sort((a, b) => b.score - a.score)
              .map((player, index) => (
                <div
                  key={player.id}
                  className="flex justify-between items-center py-2 border-b border-white/10 last:border-0"
                >
                  <span className="text-white">
                    {index + 1}. {player.name}
                  </span>
                  <span className="text-yellow-400 font-bold">{player.score} pts</span>
                </div>
              ))}
          </motion.div>

          <motion.button
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.8 }}
            onClick={onGameEnd}
            className="px-8 py-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xl font-bold rounded-xl hover:scale-105 transition-transform"
          >
            Back to Home
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-6xl w-full">
        {/* Round Header */}
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center mb-8"
        >
          <h1 className="text-6xl font-bold text-white mb-2">Round {currentRound}</h1>
          
          {/* Timer */}
          <div className={`text-5xl font-bold mb-4 ${timeLeft <= 10 ? 'text-red-400 animate-pulse' : 'text-yellow-400'}`}>
            {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
          </div>
          
          <p className="text-xl text-purple-200">
            {submittedCount} / {totalAlive} players submitted
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Side - Input */}
          <motion.div
            initial={{ x: -50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 shadow-2xl"
          >
            {isAlive ? (
              <>
                <h2 className="text-3xl font-bold text-white mb-6">Choose Your Number</h2>
                <p className="text-purple-200 mb-6">
                  Pick a number between 1 and 100. The player closest to 80% of the average wins!
                  The farthest gets eliminated.
                </p>

                {!hasSubmitted ? (
                  <>
                    <div className="mb-6">
                      <input
                        ref={inputRef}
                        type="number"
                        min="1"
                        max="100"
                        value={myChoice}
                        onChange={(e) => setMyChoice(e.target.value)}
                        placeholder="Enter 1-100"
                        className="w-full px-6 py-4 text-3xl text-center bg-white/20 border-2 border-white/30 rounded-xl text-white placeholder-white/50 focus:border-purple-400 focus:outline-none"
                      />
                    </div>

                    <div className="flex gap-4">
                      <button
                        onClick={handleRandomChoice}
                        className="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl transition-colors"
                      >
                        Random
                      </button>

                      <button
                        onClick={handleSubmitChoice}
                        disabled={!myChoice}
                        className="flex-1 px-6 py-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xl font-bold rounded-xl hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                      >
                        Submit
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                      className="text-6xl mb-4"
                    >
                      ⏳
                    </motion.div>
                    <p className="text-2xl text-white font-bold">Waiting for other players...</p>
                    <p className="text-xl text-purple-200 mt-2">You chose: {myChoice}</p>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring' }}
                  className="text-6xl mb-4"
                >
                  💀
                </motion.div>
                <p className="text-3xl text-red-400 font-bold mb-2">You&apos;ve been eliminated!</p>
                <p className="text-xl text-purple-200">Watch the remaining players battle it out</p>
              </div>
            )}
          </motion.div>

          {/* Right Side - Players */}
          <motion.div
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 shadow-2xl"
          >
            <h2 className="text-3xl font-bold text-white mb-6">Players</h2>
            
            <div className="space-y-3">
              {alivePlayers.map((player) => (
                <motion.div
                  key={player.id}
                  layout
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className={`bg-white/20 rounded-xl p-4 ${
                    player.id === socket?.id ? 'border-2 border-yellow-400' : ''
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-white font-bold">{player.name}</p>
                      <p className="text-sm text-purple-200">Score: {player.score}</p>
                    </div>
                    
                    {player.id === socket?.id && (
                      <span className="bg-yellow-400 text-black px-3 py-1 rounded-full text-sm font-bold">
                        You
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>

            {players.filter(p => !p.alive).length > 0 && (
              <>
                <h3 className="text-xl font-bold text-red-400 mt-6 mb-3">Eliminated</h3>
                <div className="space-y-2">
                  {players
                    .filter(p => !p.alive)
                    .map((player) => (
                      <div
                        key={player.id}
                        className="bg-red-900/30 rounded-xl p-3 opacity-60"
                      >
                        <p className="text-white">{player.name}</p>
                      </div>
                    ))}
                </div>
              </>
            )}
          </motion.div>
        </div>

        {/* Round Result Modal */}
        <AnimatePresence>
          {showRoundResult && roundResult && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50"
            >
              <motion.div
                ref={resultRef}
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, rotate: 180 }}
                className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-3xl p-12 max-w-2xl w-full shadow-2xl"
              >
                <h2 className="text-5xl font-bold text-white text-center mb-8">
                  Round {roundResult.round} Results
                </h2>

                <div className="bg-white/20 rounded-xl p-6 mb-6">
                  <p className="text-2xl text-white text-center mb-2">Target Number</p>
                  <p className="text-6xl font-bold text-yellow-400 text-center">
                    {roundResult.target.toFixed(2)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div className="bg-green-500/30 rounded-xl p-6 text-center">
                    <p className="text-xl text-white mb-2">🏆 Winner</p>
                    <p className="text-2xl font-bold text-white">
                      {players.find(p => p.id === roundResult.winner)?.name}
                    </p>
                  </div>

                  <div className="bg-red-500/30 rounded-xl p-6 text-center">
                    <p className="text-xl text-white mb-2">💀 Eliminated</p>
                    <p className="text-2xl font-bold text-white">
                      {players.find(p => p.id === roundResult.eliminated)?.name}
                    </p>
                  </div>
                </div>

                <div className="bg-white/20 rounded-xl p-4">
                  <p className="text-lg text-white mb-2 text-center">All Choices:</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {Object.entries(roundResult.choices).map(([playerId, choice]) => (
                      <div
                        key={playerId}
                        className={`px-4 py-2 rounded-lg font-bold ${
                          playerId === roundResult.winner
                            ? 'bg-green-500 text-white'
                            : playerId === roundResult.eliminated
                            ? 'bg-red-500 text-white'
                            : 'bg-white/30 text-white'
                        }`}
                      >
                        {choice}
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
