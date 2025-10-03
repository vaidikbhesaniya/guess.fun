'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';

interface IntroScreenProps {
  onStateChange: (state: 'intro' | 'lobby' | 'playing') => void;
}

export default function IntroScreen({ onStateChange }: IntroScreenProps) {
  const [showModal, setShowModal] = useState<'create' | 'join' | null>(null);
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (titleRef.current) {
      gsap.fromTo(
        titleRef.current,
        { scale: 0.5, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1, ease: 'elastic.out(1, 0.5)' }
      );
    }
  }, []);

  const handleCreateRoom = () => {
    if (playerName.trim()) {
      localStorage.setItem('playerName', playerName);
      localStorage.setItem('roomAction', 'create');
      onStateChange('lobby');
    }
  };

  const handleJoinRoom = () => {
    if (playerName.trim() && roomCode.trim()) {
      localStorage.setItem('playerName', playerName);
      localStorage.setItem('roomCode', roomCode.toUpperCase());
      localStorage.setItem('roomAction', 'join');
      onStateChange('lobby');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center">
        <motion.h1
          ref={titleRef}
          className="text-8xl font-bold text-white mb-4"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          guess.fun
        </motion.h1>
        
        <motion.p
          className="text-xl text-purple-200 mb-12"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
        >
          The ultimate guessing game. Survive by being closest to 80% of the average!
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row gap-6 justify-center"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
        >
          <button
            onClick={() => setShowModal('create')}
            className="px-8 py-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xl font-bold rounded-xl hover:scale-105 transition-transform shadow-2xl"
          >
            Create Room
          </button>
          
          <button
            onClick={() => setShowModal('join')}
            className="px-8 py-4 bg-gradient-to-r from-blue-500 to-cyan-600 text-white text-xl font-bold rounded-xl hover:scale-105 transition-transform shadow-2xl"
          >
            Join Room
          </button>
        </motion.div>
      </div>

      {/* Create Room Modal */}
      {showModal === 'create' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
          onClick={() => setShowModal(null)}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-8 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Create Room</h2>
            
            <input
              type="text"
              placeholder="Enter your name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-6 text-lg focus:border-purple-500 focus:outline-none text-gray-800"
              maxLength={20}
            />
            
            <div className="flex gap-4">
              <button
                onClick={() => setShowModal(null)}
                className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
              
              <button
                onClick={handleCreateRoom}
                disabled={!playerName.trim()}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold rounded-lg hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                Create
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Join Room Modal */}
      {showModal === 'join' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
          onClick={() => setShowModal(null)}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-8 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-3xl font-bold text-gray-800 mb-6">Join Room</h2>
            
            <input
              type="text"
              placeholder="Enter your name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-4 text-lg focus:border-blue-500 focus:outline-none text-gray-800"
              maxLength={20}
            />
            
            <input
              type="text"
              placeholder="Enter room code"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-6 text-lg focus:border-blue-500 focus:outline-none text-gray-800 uppercase"
              maxLength={6}
            />
            
            <div className="flex gap-4">
              <button
                onClick={() => setShowModal(null)}
                className="flex-1 px-6 py-3 bg-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
              
              <button
                onClick={handleJoinRoom}
                disabled={!playerName.trim() || !roomCode.trim()}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-600 text-white font-bold rounded-lg hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                Join
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
