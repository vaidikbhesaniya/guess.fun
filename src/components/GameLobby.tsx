'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Socket } from 'socket.io-client';

interface Player {
  id: string;
  name: string;
  ready: boolean;
  alive: boolean;
  score: number;
}

interface GameLobbyProps {
  socket: Socket | null;
  onGameStart: () => void;
  onBack: () => void;
}

export default function GameLobby({ socket, onGameStart, onBack }: GameLobbyProps) {
  const [roomCode, setRoomCode] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [allReady, setAllReady] = useState(false);
  const [error, setError] = useState('');
  const [showReminder, setShowReminder] = useState(false);
  const hasJoinedRef = useRef(false);

  // Separate effect for joining/creating room (runs once)
  useEffect(() => {
    if (!socket || hasJoinedRef.current) return;

    const playerName = localStorage.getItem('playerName') || 'Player';
    const action = localStorage.getItem('roomAction');
    const code = localStorage.getItem('roomCode');

    if (action === 'create') {
      socket.emit('create-room', { playerName });
      localStorage.removeItem('roomAction');
      hasJoinedRef.current = true;
    } else if (action === 'join' && code) {
      socket.emit('join-room', { code, playerName });
      localStorage.removeItem('roomAction');
      localStorage.removeItem('roomCode');
      hasJoinedRef.current = true;
    }
  }, [socket]);

  // Separate effect for socket listeners (always active)
  useEffect(() => {
    if (!socket) return;

    socket.on('room-created', (data) => {
      setRoomCode(data.code);
      setIsHost(data.isHost);
      setPlayers(data.players);
    });

    socket.on('room-joined', (data) => {
      setRoomCode(data.code);
      setIsHost(data.isHost);
      setPlayers(data.players);
    });

    socket.on('player-joined', (data) => {
      setPlayers(data.players);
    });

    socket.on('player-left', (data) => {
      setPlayers(data.players);
    });

    socket.on('player-ready-changed', (data) => {
      setPlayers(data.players);
      setAllReady(data.allReady);
    });

    socket.on('host-changed', (data) => {
      setPlayers(data.players);
      if (data.newHost === socket.id) {
        setIsHost(true);
      }
    });

    socket.on('game-started', () => {
      onGameStart();
    });

    socket.on('reminder', (data) => {
      setShowReminder(true);
      setTimeout(() => setShowReminder(false), 3000);
    });

    socket.on('error', (data) => {
      setError(data.message);
      setTimeout(() => setError(''), 3000);
    });

    return () => {
      socket.off('room-created');
      socket.off('room-joined');
      socket.off('player-joined');
      socket.off('player-left');
      socket.off('player-ready-changed');
      socket.off('host-changed');
      socket.off('game-started');
      socket.off('reminder');
      socket.off('error');
    };
  }, [socket, onGameStart]);

  const handleToggleReady = () => {
    if (socket && !isHost) {
      socket.emit('toggle-ready');
    }
  };

  const handleStartGame = () => {
    if (socket && isHost) {
      socket.emit('start-game');
    }
  };

  const handleRemindPlayers = () => {
    if (socket && isHost) {
      socket.emit('remind-players');
    }
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
  };

  const currentPlayer = players.find(p => p.id === socket?.id);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 max-w-4xl w-full shadow-2xl"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white mb-4">Game Lobby</h1>
          
          <div className="flex items-center justify-center gap-4 mb-4">
            <div className="bg-white/20 px-6 py-3 rounded-xl">
              <p className="text-sm text-purple-200 mb-1">Room Code</p>
              <p className="text-3xl font-bold text-white tracking-wider">{roomCode}</p>
            </div>
            
            <button
              onClick={copyRoomCode}
              className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors"
            >
              Copy
            </button>
          </div>

          {isHost && (
            <div className="inline-block bg-yellow-500 text-black px-4 py-1 rounded-full font-bold">
              You are the Host
            </div>
          )}
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-red-500 text-white px-6 py-3 rounded-lg mb-4 text-center"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reminder Message */}
        <AnimatePresence>
          {showReminder && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="bg-yellow-500 text-black px-6 py-3 rounded-lg mb-4 text-center font-bold"
            >
              🔔 The host is waiting for you to ready up!
            </motion.div>
          )}
        </AnimatePresence>

        {/* Players List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {players.map((player, index) => (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`bg-white/20 rounded-xl p-4 ${
                player.ready ? 'border-2 border-green-400' : 'border-2 border-transparent'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-white font-bold truncate">{player.name}</p>
                {player.id === socket?.id && (
                  <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded">You</span>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                <div
                  className={`w-3 h-3 rounded-full ${
                    player.ready ? 'bg-green-400' : 'bg-gray-400'
                  }`}
                />
                <p className="text-sm text-purple-200">
                  {player.ready ? 'Ready' : 'Not Ready'}
                </p>
              </div>
            </motion.div>
          ))}

          {/* Empty slots */}
          {Array.from({ length: 8 - players.length }).map((_, index) => (
            <div
              key={`empty-${index}`}
              className="bg-white/5 rounded-xl p-4 border-2 border-dashed border-white/20 flex items-center justify-center"
            >
              <p className="text-white/40">Waiting for player...</p>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={onBack}
            className="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white font-bold rounded-xl transition-colors"
          >
            Leave Room
          </button>

          {!isHost && (
            <button
              onClick={handleToggleReady}
              className={`flex-1 px-6 py-3 font-bold rounded-xl transition-all ${
                currentPlayer?.ready
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-green-500 hover:bg-green-600 text-white'
              }`}
            >
              {currentPlayer?.ready ? 'Not Ready' : 'Ready Up!'}
            </button>
          )}

          {isHost && (
            <>
              <button
                onClick={handleRemindPlayers}
                className="px-6 py-3 bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-xl transition-colors"
              >
                Remind Players
              </button>

              <button
                onClick={handleStartGame}
                disabled={!allReady || players.length < 2}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold rounded-xl hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {players.length < 2
                  ? 'Need 2+ Players'
                  : allReady
                  ? 'Start Game!'
                  : 'Waiting for Players...'}
              </button>
            </>
          )}
        </div>

        {/* Player Count */}
        <div className="text-center mt-6">
          <p className="text-purple-200">
            {players.length} / 8 Players
          </p>
        </div>
      </motion.div>
    </div>
  );
}
