
class Tetris {
    constructor(canvas, scoreElement) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.scoreElement = scoreElement;

        this.gridSize = 30;
        this.cols = 10;
        this.rows = 20;

        this.canvas.width = this.cols * this.gridSize;
        this.canvas.height = this.rows * this.gridSize;

        this.grid = this.createGrid();
        this.score = 0;
        this.gameOver = false;
        this.paused = false;

        this.colors = [
            null,
            '#58a6ff', // I - Blue
            '#a371f7', // J - Purple
            '#d29922', // L - Orange
            '#ffd54f', // O - Yellow
            '#3fb950', // S - Green
            '#f85149', // T - Red
            '#58a6ff'  // Z - Cyan (reused blue for Z)
        ];

        this.pieces = 'IJLOSTZ';
        this.currentPiece = this.getRandomPiece();

        this.dropCounter = 0;
        this.dropInterval = 1000;
        this.lastTime = 0;

        this.onGameOver = null;
    }

    createGrid() {
        return Array.from({ length: this.rows }, () => Array(this.cols).fill(0));
    }

    getRandomPiece() {
        const type = this.pieces[Math.floor(Math.random() * this.pieces.length)];
        return this.createPiece(type);
    }

    createPiece(type) {
        if (type === 'I') {
            return {
                pos: { x: 3, y: 0 },
                matrix: [
                    [0, 1, 0, 0],
                    [0, 1, 0, 0],
                    [0, 1, 0, 0],
                    [0, 1, 0, 0],
                ],
                color: 1
            };
        } else if (type === 'J') {
            return {
                pos: { x: 3, y: 0 },
                matrix: [
                    [0, 2, 0],
                    [0, 2, 0],
                    [2, 2, 0],
                ],
                color: 2
            };
        } else if (type === 'L') {
            return {
                pos: { x: 3, y: 0 },
                matrix: [
                    [0, 3, 0],
                    [0, 3, 0],
                    [0, 3, 3],
                ],
                color: 3
            };
        } else if (type === 'O') {
            return {
                pos: { x: 4, y: 0 },
                matrix: [
                    [4, 4],
                    [4, 4],
                ],
                color: 4
            };
        } else if (type === 'S') {
            return {
                pos: { x: 3, y: 0 },
                matrix: [
                    [0, 5, 5],
                    [5, 5, 0],
                    [0, 0, 0],
                ],
                color: 5
            };
        } else if (type === 'T') {
            return {
                pos: { x: 3, y: 0 },
                matrix: [
                    [0, 6, 0],
                    [6, 6, 6],
                    [0, 0, 0],
                ],
                color: 6
            };
        } else if (type === 'Z') {
            return {
                pos: { x: 3, y: 0 },
                matrix: [
                    [7, 7, 0],
                    [0, 7, 7],
                    [0, 0, 0],
                ],
                color: 7
            };
        }
    }

    draw() {
        // Clear background
        this.ctx.fillStyle = '#0d1117';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw grid
        this.drawMatrix(this.grid, { x: 0, y: 0 });

        // Draw current piece
        this.drawMatrix(this.currentPiece.matrix, this.currentPiece.pos);

        // Draw grid lines
        this.ctx.strokeStyle = '#30363d';
        this.ctx.lineWidth = 0.5;
        for (let x = 0; x <= this.canvas.width; x += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        for (let y = 0; y <= this.canvas.height; y += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }

    drawMatrix(matrix, offset) {
        matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    this.ctx.fillStyle = this.colors[value];
                    this.ctx.fillRect(
                        (x + offset.x) * this.gridSize,
                        (y + offset.y) * this.gridSize,
                        this.gridSize,
                        this.gridSize
                    );

                    // Highlights for block depth
                    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
                    this.ctx.strokeRect(
                        (x + offset.x) * this.gridSize,
                        (y + offset.y) * this.gridSize,
                        this.gridSize,
                        this.gridSize
                    );
                }
            });
        });
    }

    rotate(matrix, dir) {
        for (let y = 0; y < matrix.length; ++y) {
            for (let x = 0; x < y; ++x) {
                [
                    matrix[x][y],
                    matrix[y][x],
                ] = [
                    matrix[y][x],
                    matrix[x][y],
                ];
            }
        }
        if (dir > 0) {
            matrix.forEach(row => row.reverse());
        } else {
            matrix.reverse();
        }
    }

    playerRotate(dir) {
        const pos = this.currentPiece.pos.x;
        let offset = 1;
        this.rotate(this.currentPiece.matrix, dir);
        while (this.collide()) {
            this.currentPiece.pos.x += offset;
            offset = -(offset + (offset > 0 ? 1 : -1));
            if (offset > this.currentPiece.matrix[0].length) {
                this.rotate(this.currentPiece.matrix, -dir);
                this.currentPiece.pos.x = pos;
                return;
            }
        }
    }

    collide() {
        const [m, o] = [this.currentPiece.matrix, this.currentPiece.pos];
        for (let y = 0; y < m.length; ++y) {
            for (let x = 0; x < m[y].length; ++x) {
                if (m[y][x] !== 0 &&
                    (this.grid[y + o.y] && this.grid[y + o.y][x + o.x]) !== 0) {
                    return true;
                }
            }
        }
        return false;
    }

    merge() {
        this.currentPiece.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    this.grid[y + this.currentPiece.pos.y][x + this.currentPiece.pos.x] = value;
                }
            });
        });
    }

    playerDrop() {
        this.currentPiece.pos.y++;
        if (this.collide()) {
            this.currentPiece.pos.y--;
            this.merge();
            this.playerReset();
            this.arenaSweep();
            this.updateScore();
        }
        this.dropCounter = 0;
    }

    playerMove(dir) {
        this.currentPiece.pos.x += dir;
        if (this.collide()) {
            this.currentPiece.pos.x -= dir;
        }
    }

    playerReset() {
        this.currentPiece = this.getRandomPiece();
        if (this.collide()) {
            this.gameOver = true;
            if (this.onGameOver) this.onGameOver();
        }
    }

    arenaSweep() {
        let rowCount = 1;
        outer: for (let y = this.rows - 1; y >= 0; --y) {
            for (let x = 0; x < this.cols; ++x) {
                if (this.grid[y][x] === 0) {
                    continue outer;
                }
            }

            const row = this.grid.splice(y, 1)[0].fill(0);
            this.grid.unshift(row);
            ++y;

            this.score += rowCount * 10;
            rowCount *= 2;
        }
    }

    updateScore() {
        this.scoreElement.innerText = `Score: ${this.score}`;
    }

    update(time = 0) {
        if (this.paused || this.gameOver) return;

        const deltaTime = time - this.lastTime;
        this.lastTime = time;

        this.dropCounter += deltaTime;
        if (this.dropCounter > this.dropInterval) {
            this.playerDrop();
        }

        this.draw();
        this.animationId = requestAnimationFrame((t) => this.update(t));
    }

    reset() {
        this.grid = this.createGrid();
        this.score = 0;
        this.gameOver = false;
        this.paused = false;
        this.updateScore();
        this.playerReset();
        this.draw();
    }

    start() {
        if (this.gameOver) this.reset();
        this.paused = false;
        this.lastTime = performance.now();
        this.update();
    }

    stop() {
        this.paused = true;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }
}

window.TetrisGame = Tetris;
