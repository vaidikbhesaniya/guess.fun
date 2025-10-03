# guess.fun - Multiplayer Guessing Game 🎮

A real-time multiplayer guessing game where players compete to survive by choosing numbers closest to 80% of the average!

## Game Rules 📋

1. **Room Setup**: 2-8 players can join a game room
2. **Each Round**: 
   - All alive players choose a number between 1-100
   - The average of all choices is calculated
   - Target = Average × 0.8
3. **Results**:
   - Player closest to the target wins the round and gets a point
   - Player farthest from the target gets eliminated
4. **Victory**: Last player standing wins the game!

## Features ✨

- Real-time multiplayer using Socket.io
- Beautiful animations with GSAP and Framer Motion
- Room-based gameplay with unique codes
- Host controls (start game, remind players)
- Ready-up system before game starts
- Live player status and scores
- Responsive design with Tailwind CSS

## Tech Stack 🛠️

- **Next.js 15** - React framework
- **Socket.io** - Real-time communication
- **GSAP** - Advanced animations
- **Framer Motion** - React animations
- **Tailwind CSS** - Styling
- **TypeScript** - Type safety

## Getting Started 🚀

### Installation

```bash
# Install dependencies
npm install
```

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to play the game!

### Build for Production

```bash
npm run build
npm start
```

## How to Play 🎯

1. **Start Screen**: Choose to create a room or join an existing one
2. **Create Room**: Enter your name and get a unique room code
3. **Join Room**: Enter your name and the room code
4. **Lobby**: 
   - Host shares the room code with friends
   - All players click "Ready Up"
   - Host can remind players or start the game
5. **Game Play**:
   - Choose a number between 1-100 each round
   - Submit your choice
   - Wait for results
   - Survive to win!

## Project Structure 📁

```
src/
├── app/
│   ├── page.tsx          # Main game orchestrator
│   ├── layout.tsx        # Root layout
│   └── globals.css       # Global styles
├── components/
│   ├── IntroScreen.tsx   # Landing page with create/join
│   ├── GameLobby.tsx     # Waiting room with ready system
│   └── GamePlay.tsx      # Main game interface
├── hooks/
│   └── useSocket.ts      # Socket.io connection hook
server.js                 # Custom Socket.io server
```

## Socket Events 📡

### Client → Server
- `create-room` - Create a new game room
- `join-room` - Join existing room
- `toggle-ready` - Toggle ready status
- `start-game` - Host starts the game
- `remind-players` - Host reminds unready players
- `submit-choice` - Submit number choice

### Server → Client
- `room-created` - Room creation confirmation
- `room-joined` - Join confirmation
- `player-joined` - New player joined
- `player-left` - Player disconnected
- `player-ready-changed` - Ready status updated
- `game-started` - Game begins
- `choice-submitted` - Choice recorded
- `round-ended` - Round results
- `next-round` - New round starts
- `game-ended` - Game over with winner

## Development Notes 💡

- The game uses a custom Next.js server (`server.js`) to integrate Socket.io
- Game state is managed server-side for security and synchronization
- Client-side components use React hooks for real-time updates
- Animations enhance user experience without affecting gameplay

## Future Enhancements 🔮

- [ ] Add sound effects
- [ ] Implement chat system
- [ ] Add game statistics
- [ ] Create leaderboards
- [ ] Add different game modes
- [ ] Implement reconnection logic
- [ ] Add spectator mode

## License 📄

MIT License - feel free to use this project for learning or fun!
