const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const CELL = 30;
const COLS = 20;
const ROWS = 15;
canvas.width = COLS * CELL;
canvas.height = ROWS * CELL + 80;

const originalMaze = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,1,0,1,1,1,0,1,1,0,1],
    [1,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,1],
    [1,0,0,0,0,1,1,0,1,1,1,1,0,1,1,0,0,0,0,1],
    [1,0,1,1,0,1,1,0,0,0,0,0,0,1,1,0,1,1,0,1],
    [1,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,1],
    [1,1,1,1,0,1,1,0,1,1,1,1,0,1,1,0,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,1,1,1,1,1,1,1,0,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,1,1,1,1,0,1,1,0,1,1,1,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,0,1,1,1,1,0,1,1,0,1,1,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];

const game = {
    player: { x: 1, y: 1, dir: 0, mouth: 0 },
    ghosts: [
        { x: 5, y: 8, dir: 0 },
        { x: 10, y: 8, dir: 0 },
        { x: 15, y: 8, dir: 0 }
    ],
    originalMaze: originalMaze,
    maze: originalMaze.map(row => [...row]),
    moves: [],
    replayMoves: [],
    replayIndex: 0,
    mode: 'FREE',
    score: 0,
    lives: 5,
    round: 1,
    pelletsLeft: originalMaze.flat().filter(c => c === 0).length,
    gameOver: false,
    lastMoveTime: 0,
    wrongMoveShake: 0,
    wrongMoveMessage: ''
};

function canMove(x, y) {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return false;
    return game.maze[y][x] !== 1;
}

function nextRound() {
    game.round++;
    game.replayMoves = [...game.replayMoves, ...game.moves];
    game.moves = [];
    game.replayIndex = 0;
    game.mode = 'REPLAY';
    
    game.maze = game.originalMaze.map(row => [...row]);
    game.pelletsLeft = game.maze.flat().filter(c => c === 0).length;
    game.player.x = 1;
    game.player.y = 1;
    
    game.ghosts[0].x = 5;
    game.ghosts[0].y = 8;
    game.ghosts[1].x = 10;
    game.ghosts[1].y = 8;
    game.ghosts[2].x = 15;
    game.ghosts[2].y = 8;
}

function loseLife() {
    game.lives--;
    
    if (game.lives <= 0) {
        game.replayMoves = [...game.replayMoves, ...game.moves];
        game.gameOver = true;
        
        setTimeout(() => {
            if (confirm('Game Over! Score: ' + game.score + '\nRejouer?')) {
                game.maze = game.originalMaze.map(row => [...row]);
                game.pelletsLeft = game.maze.flat().filter(c => c === 0).length;
                game.player.x = 1;
                game.player.y = 1;
                game.score = 0;
                game.lives = 5;
                game.round++;
                game.mode = game.replayMoves.length > 0 ? 'REPLAY' : 'FREE';
                game.moves = [];
                game.replayIndex = 0;
                game.gameOver = false;
                game.ghosts[0].x = 5;
                game.ghosts[0].y = 8;
                game.ghosts[1].x = 10;
                game.ghosts[1].y = 8;
                game.ghosts[2].x = 15;
                game.ghosts[2].y = 8;
            }
        }, 100);
    } else {
        game.replayMoves = [...game.replayMoves, ...game.moves];
        game.moves = [];
        game.replayIndex = 0;
        game.mode = game.replayMoves.length > 0 ? 'REPLAY' : 'FREE';
        
        game.player.x = 1;
        game.player.y = 1;
        game.ghosts[0].x = 5;
        game.ghosts[0].y = 8;
        game.ghosts[1].x = 10;
        game.ghosts[1].y = 8;
        game.ghosts[2].x = 15;
        game.ghosts[2].y = 8;
    }
}

function movePlayer(dir) {
    if (game.gameOver) return;
    
    const now = Date.now();
    if (now - game.lastMoveTime < 150) return;

    if (game.mode === 'REPLAY' && game.replayIndex < game.replayMoves.length) {
        const expectedDir = game.replayMoves[game.replayIndex];
        const dirNames = ['DROITE', 'BAS', 'GAUCHE', 'HAUT'];
        
        if (dir !== expectedDir) {
            game.wrongMoveShake = 10;
            game.wrongMoveMessage = 'Attendu: ' + dirNames[expectedDir] + ' / Recu: ' + dirNames[dir];
            setTimeout(() => { game.wrongMoveMessage = ''; }, 2000);
            return;
        }
    }

    const [dx, dy] = dirs[dir];
    const newX = game.player.x + dx;
    const newY = game.player.y + dy;

    if (canMove(newX, newY)) {
        game.player.x = newX;
        game.player.y = newY;
        game.player.dir = dir;
        game.lastMoveTime = now;

        if (game.mode === 'FREE') {
            game.moves.push(dir);
        } else {
            game.replayIndex++;
            if (game.replayIndex >= game.replayMoves.length) {
                game.mode = 'FREE';
            }
        }

        if (game.maze[newY][newX] === 0) {
            game.maze[newY][newX] = -1;
            game.score += 10;
            game.pelletsLeft--;
        }

        if (game.pelletsLeft === 0) {
            nextRound();
        }
    }
}

function moveGhosts() {
    if (game.gameOver) return;

    game.ghosts.forEach(ghost => {
        const possibleDirs = [];
        
        for (let i = 0; i < 4; i++) {
            const newX = ghost.x + dirs[i][0];
            const newY = ghost.y + dirs[i][1];
            if (canMove(newX, newY)) {
                possibleDirs.push(i);
            }
        }

        if (possibleDirs.length > 0) {
            let chosenDir;
            
            if (Math.random() < 0.8) {
                let bestDir = possibleDirs[0];
                let bestDist = 999;
                
                possibleDirs.forEach(dir => {
                    const newX = ghost.x + dirs[dir][0];
                    const newY = ghost.y + dirs[dir][1];
                    const dist = Math.abs(newX - game.player.x) + Math.abs(newY - game.player.y);
                    
                    if (dist < bestDist) {
                        bestDist = dist;
                        bestDir = dir;
                    }
                });
                
                chosenDir = bestDir;
            } else {
                chosenDir = possibleDirs[Math.floor(Math.random() * possibleDirs.length)];
            }
            
            ghost.x += dirs[chosenDir][0];
            ghost.y += dirs[chosenDir][1];
        }

        if (ghost.x === game.player.x && ghost.y === game.player.y) {
            loseLife();
        }
    });
}

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let shakeX = 0, shakeY = 0;
    if (game.wrongMoveShake > 0) {
        shakeX = (Math.random() - 0.5) * 5;
        shakeY = (Math.random() - 0.5) * 5;
        game.wrongMoveShake--;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Labyrinthe
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (game.maze[y][x] === 1) {
                ctx.fillStyle = '#FFF';
                ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
                ctx.strokeStyle = '#DDD';
                ctx.lineWidth = 1;
                ctx.strokeRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
            } else if (game.maze[y][x] === 0) {
                ctx.fillStyle = '#FFF';
                ctx.beginPath();
                ctx.arc(x * CELL + CELL/2, y * CELL + CELL/2, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // PacMan
    game.player.mouth = (game.player.mouth + 0.02) % (Math.PI / 3);
    const px = game.player.x * CELL + CELL/2;
    const py = game.player.y * CELL + CELL/2;
    const angle = game.player.dir * Math.PI / 2;
    
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(px, py, CELL/2 - 3, angle + game.player.mouth, angle + Math.PI * 2 - game.player.mouth);
    ctx.lineTo(px, py);
    ctx.fill();
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Fantômes
    game.ghosts.forEach(ghost => {
        const gx = ghost.x * CELL + CELL/2;
        const gy = ghost.y * CELL + CELL/2;
        
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.roundRect(gx - CELL/2 + 3, gy - CELL/2 + 3, CELL - 6, CELL - 6, 4);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(gx - 6, gy - 3, 3, 0, Math.PI * 2);
        ctx.arc(gx + 6, gy - 3, 3, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.restore();

    // Interface
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('SCORE ' + game.score, 10, ROWS * CELL + 30);
    ctx.fillText('VIES ' + game.lives, 200, ROWS * CELL + 30);
    ctx.fillText('ROUND ' + game.round, 380, ROWS * CELL + 30);
    
    if (game.mode === 'REPLAY') {
        ctx.fillStyle = '#FFF';
        ctx.fillRect(10, ROWS * CELL + 45, 580, 25);
        ctx.fillStyle = '#000';
        ctx.font = 'bold 14px monospace';
        ctx.fillText('REPLAY MODE: ' + game.replayIndex + '/' + game.replayMoves.length, 20, ROWS * CELL + 62);
    } else {
        ctx.fillStyle = '#FFF';
        ctx.font = '14px monospace';
        ctx.fillText('FREE MODE', 20, ROWS * CELL + 62);
    }
    
    if (game.wrongMoveMessage) {
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 16px monospace';
        const textWidth = ctx.measureText(game.wrongMoveMessage).width;
        ctx.fillRect(canvas.width/2 - textWidth/2 - 10, ROWS * CELL - 50, textWidth + 20, 30);
        ctx.fillStyle = '#000';
        ctx.fillText(game.wrongMoveMessage, canvas.width/2 - textWidth/2, ROWS * CELL - 28);
    }
}

let ghostTimer = 0;
function gameLoop() {
    draw();
    
    ghostTimer++;
    // Ralentissement des fantômes ici : bougent toutes les 30 frames au lieu de 20
    if (ghostTimer % 30 === 0) {
        moveGhosts();
    }
    
    requestAnimationFrame(gameLoop);
}

// Contrôles
document.addEventListener('keydown', (e) => {
    const keyMap = {
        'ArrowRight': 0, 'd': 0,
        'ArrowDown': 1, 's': 1,
        'ArrowLeft': 2, 'q': 2,
        'ArrowUp': 3, 'z': 3
    };

    const dir = keyMap[e.key];
    if (dir !== undefined) {
        e.preventDefault();
        movePlayer(dir);
    }
});

gameLoop();