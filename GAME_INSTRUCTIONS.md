# How to Play guess.fun 🎮

## Quick Start

1. **Install dependencies**: `npm install`
2. **Start the server**: `npm run dev`
3. **Open browser**: Navigate to `http://localhost:3000`

## Game Flow

### 1. Introduction Screen
- You'll see "guess.fun" with two buttons
- **Create Room**: Start a new game as host
- **Join Room**: Join an existing game with a code

### 2. Creating a Room
- Click "Create Room"
- Enter your player name
- You'll get a unique 6-character room code
- Share this code with friends

### 3. Joining a Room
- Click "Join Room"
- Enter your player name
- Enter the room code from your friend
- Click "Join"

### 4. Game Lobby
- **Host View**:
  - See all players in the room
  - Click "Remind Players" to notify unready players
  - Click "Start Game!" when all players are ready
  
- **Player View**:
  - See all players in the room
  - Click "Ready Up!" when you're ready to play
  - Wait for host to start the game

### 5. Playing the Game

#### Each Round:
1. **Choose a Number**: Pick any number between 1 and 100
2. **Submit**: Click submit or use the "Random" button
3. **Wait**: All players must submit their choices
4. **Results**: See who won and who got eliminated

#### Scoring Logic:
- Average of all choices is calculated
- Target = Average × 0.8
- **Winner**: Player closest to the target (gets 1 point)
- **Eliminated**: Player farthest from the target

#### Example:
```
Players choose: 50, 60, 70, 80
Average = (50 + 60 + 70 + 80) / 4 = 65
Target = 65 × 0.8 = 52

Results:
- Closest to 52: Player with 50 (WINS)
- Farthest from 52: Player with 80 (ELIMINATED)
```

### 6. Game End
- Game continues until only 1 player remains
- Final standings show all players ranked by score
- Click "Back to Home" to play again

## Strategy Tips 💡

1. **Think About Others**: Consider what numbers other players might choose
2. **Average Matters**: The target is 80% of the average, not 80% of 100
3. **Play Safe or Risky**: Lower numbers are safer but might not win
4. **Adapt**: Learn from previous rounds
5. **Psychology**: Try to predict your opponents' strategies

## Features

- **Real-time Updates**: See when players submit choices
- **Animations**: Smooth transitions and effects
- **Responsive**: Works on desktop and mobile
- **Room Codes**: Easy to share and join
- **Host Controls**: Manage the game flow
- **Score Tracking**: See who's winning

## Troubleshooting

### Can't connect?
- Make sure the server is running (`npm run dev`)
- Check that you're on `http://localhost:3000`
- Refresh the page

### Room not found?
- Double-check the room code
- Make sure the host hasn't left
- Room codes are case-insensitive

### Game stuck?
- Refresh the page
- Rejoin with the same room code
- Host can remind players

## Technical Details

- **Max Players**: 8 per room
- **Min Players**: 2 to start
- **Number Range**: 1-100
- **Calculation**: Target = (Average of all choices) × 0.8
- **Elimination**: One player per round
- **Victory**: Last player standing

Enjoy the game! 🎉
