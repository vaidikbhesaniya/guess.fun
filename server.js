import { createServer } from 'http';
import next from 'next';
import { Server } from 'socket.io';
import { nanoid } from 'nanoid';

const dev = process.env.NODE_ENV !== 'production';
// On Render (and most PaaS), you must listen on 0.0.0.0 and the provided PORT
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
// Game state
const rooms = new Map();

// Room structure:
// {
//   code: string,
//   host: string (socketId),
//   players: Map<socketId, { id, name, ready, alive, score }>,
//   gameState: 'lobby' | 'playing' | 'finished',
//   currentRound: number,
//   roundData: { choices: Map<socketId, number>, target: number }
// }

function createRoom(hostSocketId, hostName) {
  const code = nanoid(6).toUpperCase();
  const room = {
    code,
    host: hostSocketId,
    players: new Map(),
    gameState: 'lobby',
    currentRound: 0,
    roundData: null,
  };
  
  room.players.set(hostSocketId, {
    id: hostSocketId,
    name: hostName,
    ready: true, // Host is always ready
    alive: true,
    score: 0,
  });
  
  rooms.set(code, room);
  return room;
}

function getRoomByCode(code) {
  return rooms.get(code);
}

function getRoomBySocketId(socketId) {
  for (const [code, room] of rooms.entries()) {
    if (room.players.has(socketId)) {
      return room;
    }
  }
  return null;
}

function getPlayerCount(room) {
  return room.players.size;
}

function getAlivePlayerCount(room) {
  return Array.from(room.players.values()).filter(p => p.alive).length;
}

function allPlayersReady(room) {
  if (room.players.size < 2) return false;
  // Host is always considered ready, check if all other players are ready
  const allReady = Array.from(room.players.values()).every(p => p.id === room.host || p.ready);
  console.log(`All players ready check: ${allReady}`);
  return allReady;
}

function calculateRoundResult(room) {
  const choices = Array.from(room.roundData.choices.values());
  const average = choices.reduce((a, b) => a + b, 0) / choices.length;
  const target = average * 0.8;
  
  room.roundData.target = target;
  
  // Find closest and farthest
  let closest = null;
  let farthest = null;
  let minDistance = Infinity;
  let maxDistance = -Infinity;
  
  for (const [socketId, choice] of room.roundData.choices.entries()) {
    const distance = Math.abs(choice - target);
    
    if (distance < minDistance) {
      minDistance = distance;
      closest = socketId;
    }
    
    if (distance > maxDistance) {
      maxDistance = distance;
      farthest = socketId;
    }
  }
  
  // Award point to winner
  if (closest && room.players.has(closest)) {
    room.players.get(closest).score++;
  }
  
  // Eliminate farthest
  if (farthest && room.players.has(farthest)) {
    room.players.get(farthest).alive = false;
  }
  
  return { target, winner: closest, eliminated: farthest };
}

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  const io = new Server(httpServer, {
    cors: {
      origin: '*',
    },
  });

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('create-room', ({ playerName }) => {
      const room = createRoom(socket.id, playerName);
      socket.join(room.code);
      
      console.log(`Room ${room.code} created by ${playerName}`);
      
      socket.emit('room-created', {
        code: room.code,
        isHost: true,
        players: Array.from(room.players.values()),
      });
    });

    socket.on('join-room', ({ code, playerName }) => {
      const room = getRoomByCode(code);
      
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        console.log(`Join failed: Room ${code} not found`);
        return;
      }
      
      if (room.gameState !== 'lobby') {
        socket.emit('error', { message: 'Game already in progress' });
        return;
      }
      
      if (room.players.size >= 8) {
        socket.emit('error', { message: 'Room is full' });
        return;
      }
      
      room.players.set(socket.id, {
        id: socket.id,
        name: playerName,
        ready: false,
        alive: true,
        score: 0,
      });
      
      socket.join(code);
      
      console.log(`Player ${playerName} joined room ${code}. Total players: ${room.players.size}`);
      
      socket.emit('room-joined', {
        code: room.code,
        isHost: false,
        players: Array.from(room.players.values()),
      });
      
      io.to(code).emit('player-joined', {
        players: Array.from(room.players.values()),
      });
    });

    socket.on('toggle-ready', () => {
      const room = getRoomBySocketId(socket.id);
      
      if (!room || !room.players.has(socket.id)) return;
      
      // Host cannot toggle ready status - they are always ready
      if (socket.id === room.host) return;
      
      const player = room.players.get(socket.id);
      player.ready = !player.ready;
      
      io.to(room.code).emit('player-ready-changed', {
        players: Array.from(room.players.values()),
        allReady: allPlayersReady(room),
      });
    });

    socket.on('start-game', () => {
      const room = getRoomBySocketId(socket.id);
      
      if (!room || room.host !== socket.id) {
        socket.emit('error', { message: 'Only host can start the game' });
        return;
      }
      
      // Check minimum players
      if (room.players.size < 2) {
        socket.emit('error', { message: 'Need at least 2 players to start' });
        return;
      }
      
      // Debug: Log player ready states
      console.log('Starting game check:');
      room.players.forEach((player, id) => {
        console.log(`  ${player.name} (${id === room.host ? 'HOST' : 'player'}): ${player.ready ? 'READY' : 'NOT READY'}`);
      });
      
      if (!allPlayersReady(room)) {
        socket.emit('error', { message: 'Not all players are ready' });
        return;
      }
      
      room.gameState = 'playing';
      room.currentRound = 1;
      room.roundData = {
        choices: new Map(),
        target: null,
      };
      
      io.to(room.code).emit('game-started', {
        round: room.currentRound,
        players: Array.from(room.players.values()),
      });
    });

    socket.on('remind-players', () => {
      const room = getRoomBySocketId(socket.id);
      
      if (!room || room.host !== socket.id) return;
      
      const notReadyPlayers = Array.from(room.players.values())
        .filter(p => !p.ready && p.id !== socket.id);
      
      notReadyPlayers.forEach(player => {
        io.to(player.id).emit('reminder', {
          message: 'The host is waiting for you to ready up!',
        });
      });
    });

    socket.on('submit-choice', ({ choice }) => {
      const room = getRoomBySocketId(socket.id);
      
      if (!room || room.gameState !== 'playing') return;
      
      const player = room.players.get(socket.id);
      if (!player || !player.alive) return;
      
      if (choice < 1 || choice > 100) {
        socket.emit('error', { message: 'Choice must be between 1 and 100' });
        return;
      }
      
      room.roundData.choices.set(socket.id, choice);
      
      io.to(room.code).emit('choice-submitted', {
        playerId: socket.id,
        totalSubmitted: room.roundData.choices.size,
        totalAlive: getAlivePlayerCount(room),
      });
      
      // Check if all alive players have submitted
      const alivePlayers = Array.from(room.players.values()).filter(p => p.alive);
      if (room.roundData.choices.size === alivePlayers.length) {
        // Calculate results
        const result = calculateRoundResult(room);
        
        io.to(room.code).emit('round-ended', {
          round: room.currentRound,
          choices: Object.fromEntries(room.roundData.choices),
          target: result.target,
          winner: result.winner,
          eliminated: result.eliminated,
          players: Array.from(room.players.values()),
        });
        
        // Check if game is over
        const aliveCount = getAlivePlayerCount(room);
        if (aliveCount <= 1) {
          const winner = Array.from(room.players.values()).find(p => p.alive);
          
          setTimeout(() => {
            io.to(room.code).emit('game-ended', {
              winner: winner || null,
              players: Array.from(room.players.values()),
            });
            
            room.gameState = 'finished';
          }, 3000);
        } else {
          // Start next round
          setTimeout(() => {
            room.currentRound++;
            room.roundData = {
              choices: new Map(),
              target: null,
            };
            
            io.to(room.code).emit('next-round', {
              round: room.currentRound,
              players: Array.from(room.players.values()),
            });
          }, 5000);
        }
      }
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
      
      const room = getRoomBySocketId(socket.id);
      if (!room) return;
      
      room.players.delete(socket.id);
      
      if (room.players.size === 0) {
        rooms.delete(room.code);
      } else if (room.host === socket.id) {
        // Transfer host to another player
        const newHost = Array.from(room.players.keys())[0];
        room.host = newHost;
        
        io.to(room.code).emit('host-changed', {
          newHost,
          players: Array.from(room.players.values()),
        });
      } else {
        io.to(room.code).emit('player-left', {
          playerId: socket.id,
          players: Array.from(room.players.values()),
        });
      }
    });
  });

  httpServer
    .once('error', (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, hostname, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });
});
