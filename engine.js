import { LEVELS, getLevel, getTotalLevels } from './levels.js';

const TILE = {
    EMPTY: 0,
    WALL: 1,
    PLAYER_START: 2,
    EXIT: 3,
    ENEMY: 4,
    COLLECTIBLE: 5
};

const COLORS = {
    wall: '#1a1a2e',
    wallGlow: '#00ffff',
    player: '#00ffff',
    playerGlow: '#00ffff',
    enemy: '#ff00ff',
    enemyGlow: '#ff00ff',
    collectible: '#ffff00',
    collectibleGlow: '#ffff00',
    exit: '#39ff14',
    exitGlow: '#39ff14',
    background: '#0a0a0f'
};

class Entity {
    constructor(x, y, tileSize) {
        this.x = x;
        this.y = y;
        this.tileSize = tileSize;
        this.pixelX = x * tileSize;
        this.pixelY = y * tileSize;
        this.targetX = this.pixelX;
        this.targetY = this.pixelY;
        this.speed = 8;
    }

    update(dt) {
        const dx = this.targetX - this.pixelX;
        const dy = this.targetY - this.pixelY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > this.speed * dt) {
            this.pixelX += (dx / dist) * this.speed * dt * 60;
            this.pixelY += (dy / dist) * this.speed * dt * 60;
        } else {
            this.pixelX = this.targetX;
            this.pixelY = this.targetY;
        }
    }

    moveTo(gridX, gridY) {
        this.x = gridX;
        this.y = gridY;
        this.targetX = gridX * this.tileSize;
        this.targetY = gridY * this.tileSize;
    }

    isMoving() {
        return this.pixelX !== this.targetX || this.pixelY !== this.targetY;
    }

    drawGlow(ctx, color, glowColor, radius) {
        const gradient = ctx.createRadialGradient(
            this.pixelX + this.tileSize / 2,
            this.pixelY + this.tileSize / 2,
            0,
            this.pixelX + this.tileSize / 2,
            this.pixelY + this.tileSize / 2,
            radius
        );
        gradient.addColorStop(0, glowColor + '80');
        gradient.addColorStop(1, glowColor + '00');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(
            this.pixelX + this.tileSize / 2,
            this.pixelY + this.tileSize / 2,
            radius,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }
}

class Player extends Entity {
    constructor(x, y, tileSize) {
        super(x, y, tileSize);
        this.lives = 3;
        this.score = 0;
        this.invulnerable = 0;
        this.blink = 0;
    }

    takeDamage() {
        if (this.invulnerable <= 0) {
            this.lives--;
            this.invulnerable = 120;
            return true;
        }
        return false;
    }

    update(dt) {
        super.update(dt);
        if (this.invulnerable > 0) {
            this.invulnerable--;
            this.blink = (this.blink + 1) % 10;
        }
    }

    draw(ctx) {
        if (this.invulnerable > 0 && this.blink < 5) return;

        const centerX = this.pixelX + this.tileSize / 2;
        const centerY = this.pixelY + this.tileSize / 2;
        const radius = this.tileSize * 0.35;

        this.drawGlow(ctx, COLORS.player, COLORS.playerGlow, this.tileSize * 0.6);

        ctx.fillStyle = COLORS.player;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0a0a0f';
        const eyeOffset = radius * 0.4;
        const eyeRadius = radius * 0.15;
        ctx.beginPath();
        ctx.arc(centerX - eyeOffset, centerY - eyeOffset * 0.5, eyeRadius, 0, Math.PI * 2);
        ctx.arc(centerX + eyeOffset, centerY - eyeOffset * 0.5, eyeRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = COLORS.playerGlow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY + radius * 0.2, radius * 0.5, 0, Math.PI);
        ctx.stroke();
    }
}

class Enemy extends Entity {
    constructor(x, y, tileSize, patrolPath = []) {
        super(x, y, tileSize);
        this.patrolPath = patrolPath;
        this.patrolIndex = 0;
        this.waitTimer = 0;
        this.chaseRange = 5;
        this.alert = false;
    }

    update(dt, player, map) {
        if (this.patrolPath.length > 0) {
            this.doPatrol(dt, player, map);
        }
        super.update(dt);
    }

    doPatrol(dt, player, map) {
        const target = this.patrolPath[this.patrolIndex];
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distToPlayer = Math.abs(dx) + Math.abs(dy);

        if (distToPlayer <= this.chaseRange && this.canSeePlayer(player, map)) {
            this.chasePlayer(player, map);
            return;
        }

        if (!this.isMoving() && this.waitTimer <= 0) {
            this.patrolIndex = (this.patrolIndex + 1) % this.patrolPath.length;
            const next = this.patrolPath[this.patrolIndex];
            if (this.canMoveTo(next.x, next.y, map)) {
                this.moveTo(next.x, next.y);
                this.waitTimer = 30;
            }
        } else if (this.waitTimer > 0) {
            this.waitTimer--;
        }
    }

    canSeePlayer(player, map) {
        const dx = player.x - this.x;
        const dy = player.y - this.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            const stepX = dx > 0 ? 1 : -1;
            for (let x = this.x + stepX; x !== player.x; x += stepX) {
                if (map[this.y][x] === TILE.WALL) return false;
            }
        } else {
            const stepY = dy > 0 ? 1 : -1;
            for (let y = this.y + stepY; y !== player.y; y += stepY) {
                if (map[y][this.x] === TILE.WALL) return false;
            }
        }
        return true;
    }

    chasePlayer(player, map) {
        if (this.isMoving()) return;

        const dx = player.x - this.x;
        const dy = player.y - this.y;
        let nextX = this.x;
        let nextY = this.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            nextX += dx > 0 ? 1 : -1;
            if (!this.canMoveTo(nextX, this.y, map)) {
                nextX = this.x;
                nextY += dy > 0 ? 1 : -1;
            }
        } else {
            nextY += dy > 0 ? 1 : -1;
            if (!this.canMoveTo(this.x, nextY, map)) {
                nextY = this.y;
                nextX += dx > 0 ? 1 : -1;
            }
        }

        if (this.canMoveTo(nextX, nextY, map)) {
            this.moveTo(nextX, nextY);
        }
    }

    canMoveTo(x, y, map) {
        return map[y] && map[y][x] !== TILE.WALL;
    }

    draw(ctx) {
        const centerX = this.pixelX + this.tileSize / 2;
        const centerY = this.pixelY + this.tileSize / 2;
        const radius = this.tileSize * 0.35;

        this.drawGlow(ctx, COLORS.enemy, COLORS.enemyGlow, this.tileSize * 0.6);

        ctx.fillStyle = COLORS.enemy;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - radius);
        ctx.lineTo(centerX + radius, centerY);
        ctx.lineTo(centerX, centerY + radius);
        ctx.lineTo(centerX - radius, centerY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fff';
        const eyeRadius = radius * 0.18;
        ctx.beginPath();
        ctx.arc(centerX - radius * 0.3, centerY - radius * 0.1, eyeRadius, 0, Math.PI * 2);
        ctx.arc(centerX + radius * 0.3, centerY - radius * 0.1, eyeRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(centerX - radius * 0.3, centerY - radius * 0.1, eyeRadius * 0.5, 0, Math.PI * 2);
        ctx.arc(centerX + radius * 0.3, centerY - radius * 0.1, eyeRadius * 0.5, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Collectible extends Entity {
    constructor(x, y, tileSize) {
        super(x, y, tileSize);
        this.collected = false;
        this.bobOffset = Math.random() * Math.PI * 2;
        this.bobSpeed = 0.05;
        this.rotation = 0;
    }

    update(dt) {
        super.update(dt);
        this.bobOffset += this.bobSpeed * dt * 60;
        this.rotation += 0.02 * dt * 60;
    }

    draw(ctx) {
        if (this.collected) return;

        const centerX = this.pixelX + this.tileSize / 2;
        const centerY = this.pixelY + this.tileSize / 2 + Math.sin(this.bobOffset) * 4;
        const radius = this.tileSize * 0.25;

        this.drawGlow(ctx, COLORS.collectible, COLORS.collectibleGlow, this.tileSize * 0.5);

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(this.rotation);

        const spikes = 5;
        const outerRadius = radius;
        const innerRadius = radius * 0.4;
        ctx.fillStyle = COLORS.collectible;
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
            const r = i % 2 === 0 ? outerRadius : innerRadius;
            const angle = (i * Math.PI) / spikes;
            const x = Math.cos(angle) * r;
            const y = Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#0a0a0f';
        ctx.beginPath();
        ctx.arc(0, 0, innerRadius * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.currentLevelIndex = 0;
        this.player = null;
        this.enemies = [];
        this.collectibles = [];
        this.exit = { x: 0, y: 0 };
        this.map = [];
        this.tileSize = 48;
        this.keys = {};
        this.touchDirections = { up: false, down: false, left: false, right: false };
        this.gameState = 'playing';
        this.levelCompleteTimer = 0;
        this.transitioning = false;
        this.touchStart = { x: 0, y: 0 };

        this.setupTouchControls();
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        window.addEventListener('orientationchange', () => this.resizeCanvas());
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));

        this.loadLevel(0);
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.gameLoop(time.start = time));
    }

    setupTouchControls() {
        const canvas = this.canvas;

        const dpad = document.createElement('div');
        dpad.id = 'touch-dpad';
        dpad.style.position = 'absolute';
        dpad.style.bottom = '2rem';
        dpad.style.left = '1.5rem';
        dpad.style.width = '120px';
        dpad.style.height = '120px';
        dpad.style.display = 'grid';
        dpad.style.gridTemplateColumns = 'repeat(3, 40px)';
        dpad.style.gridTemplateRows = 'repeat(3, 40px)';
        dpad.style.gap = '2px';
        dpad.style.zIndex = '100';
        dpad.style.background = 'rgba(10, 10, 15, 0.8)';
        dpad.style.border = '2px solid #666688';
        dpad.style.borderRadius = '8px';

        const dpadButtons = {
            up: document.createElement('div'),
            down: document.createElement('div'),
            left: document.createElement('div'),
            right: document.createElement('div'),
            center: document.createElement('div')
        };

        ['up', 'down', 'left', 'right', 'center'].forEach(id => {
            const btn = dpadButtons[id];
            btn.className = 'control-btn';
            btn.textContent = id === 'center' ? 'OK' : id;
            btn.style.alignSelf = 'stretch';
            btn.style.justifySelf = 'stretch';
            btn.style.display = 'flex';
            btn.style.alignItems = 'center';
            btn.style.justifyContent = 'center';
            btn.style.color = '#666688';
            btn.style.fontFamily = "'Press Start 2P', sans-serif";
            btn.style.fontSize = '0.65rem';

            dpad.appendChild(btn);
        });

        dpadButtons.up.style.gridRow = 'span 2';
        dpadButtons.down.style.gridRow = 'span 2';
        dpadButtons.left.style.gridColumn = 'span 2';
        dpadButtons.right.style.gridColumn = 'span 2';

        const positionButton = (btn, row, col, spanRow = 1, spanCol = 1) => {
            btn.style.gridRow = `span ${spanRow}`;
            btn.style.gridColumn = `span ${spanCol}`;
        };

        positionButton(dpadButtons.up, 1, 2);
        positionButton(dpadButtons.down, 3, 2);
        positionButton(dpadButtons.left, 2, 1);
        positionButton(dpadButtons.right, 2, 3);
        positionButton(dpadButtons.center, 2, 2);

        canvas.parentElement.appendChild(dpad);

        let touchX = 0;
        let touchY = 0;

        const handleTouchStart = (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            touchX = touch.clientX;
            touchY = touch.clientY;

            const dpadRect = dpad.getBoundingClientRect();
            if (touchX >= dpadRect.left && touchX <= dpadRect.right &&
                touchY >= dpadRect.top && touchY <= dpadRect.bottom) {
                const centerX = dpadRect.left + 60;
                const centerY = dpadRect.top + 60;
                const dx = touchX - centerX;
                const dy = touchY - centerY;

                if (Math.abs(dx) > Math.abs(dy)) {
                    if (dx < 0) this.touchDirections.left = true;
                    else this.touchDirections.right = true;
                } else {
                    if (dy < 0) this.touchDirections.up = true;
                    else this.touchDirections.down = true;
                }
            }
        };

        const handleTouchMove = (e) => {
            e.preventDefault();
        };

        const handleTouchEnd = () => {
            this.touchDirections = { up: false, down: false, left: false, right: false };
        };

        canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
        canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        canvas.addEventListener('touchend', handleTouchEnd);
        canvas.addEventListener('touchcancel', handleTouchEnd);

        canvas.addEventListener('mousedown', (e) => {
            if (e.target === canvas) {
                this.touchDirections = { up: false, down: false, left: false, right: false };
            }
        });
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        const maxWidth = Math.min(768, container.clientWidth - 20);
        const maxHeight = window.innerHeight * 0.65;
        const size = Math.min(maxWidth, maxHeight);

        this.canvas.width = size;
        this.canvas.height = size;
        this.renderScale = size / (this.tileSize * (this.map[0]?.length || 16));

        if (this.renderScale < 1) this.renderScale = 1;
    }

    handleKeyDown(e) {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') this.keys.up = true;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') this.keys.down = true;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = true;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = true;

        if (this.gameState === 'gameover' || this.gameState === 'victory') {
            if (e.code === 'Enter' || e.code === 'Space') {
                this.restart();
            }
        }
    }

    handleKeyUp(e) {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') this.keys.up = false;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') this.keys.down = false;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
    }

    getInputDirection() {
        let dx = 0, dy = 0;

        if (this.keys.up || this.touchDirections.up) dy = -1;
        if (this.keys.down || this.touchDirections.down) dy = 1;
        if (this.keys.left || this.touchDirections.left) dx = -1;
        if (this.keys.right || this.touchDirections.right) dx = 1;

        if (dx !== 0 && dy !== 0) {
            dx *= 0.7;
            dy *= 0.7;
        }

        return { dx, dy };
    }

    loadLevel(index) {
        if (index >= LEVELS.length) {
            this.gameState = 'victory';
            return;
        }

        this.currentLevelIndex = index;
        const level = LEVELS[index];
        this.tileSize = level.tileSize;
        this.map = level.map.map(row => [...row]);

        this.enemies = [];
        this.collectibles = [];

        for (let y = 0; y < level.height; y++) {
            for (let x = 0; x < level.width; x++) {
                const tile = this.map[y][x];
                if (tile === TILE.PLAYER_START) {
                    this.player = new Player(x, y, this.tileSize);
                    this.map[y][x] = TILE.EMPTY;
                } else if (tile === TILE.EXIT) {
                    this.exit = { x, y };
                    this.map[y][x] = TILE.EMPTY;
                } else if (tile === TILE.ENEMY) {
                    this.map[y][x] = TILE.EMPTY;
                }
            }
        }

        level.collectibles.forEach(c => {
            this.collectibles.push(new Collectible(c.x, c.y, this.tileSize));
        });

        level.enemyPatrols.forEach(ep => {
            this.enemies.push(new Enemy(ep.x, ep.y, this.tileSize, ep.path));
        });

        this.updateUI();
        this.resizeCanvas();
    }

    updateUI() {
        document.getElementById('levelDisplay').textContent = `LEVEL ${this.currentLevelIndex + 1}`;
        document.getElementById('scoreDisplay').textContent = `SCORE: ${this.player?.score || 0}`;
        document.getElementById('livesDisplay').textContent = `LIVES: ${this.player?.lives || 3}`;
    }

    checkCollisions() {
        if (!this.player) return;

        const px = Math.round(this.player.pixelX / this.tileSize);
        const py = Math.round(this.player.pixelY / this.tileSize);

        this.collectibles.forEach((c, i) => {
            if (!c.collected && c.x === px && c.y === py) {
                c.collected = true;
                this.player.score += 100;
                this.collectibles.splice(i, 1);
                this.updateUI();
                this.createParticles(px, py, COLORS.collectible);
            }
        });

        if (this.exit.x === px && this.exit.y === py) {
            this.completeLevel();
        }

        this.enemies.forEach(enemy => {
            const ex = Math.round(enemy.pixelX / this.tileSize);
            const ey = Math.round(enemy.pixelY / this.tileSize);
            if (ex === px && ey === py && this.player.invulnerable <= 0) {
                if (this.player.takeDamage()) {
                    this.createParticles(px, py, COLORS.enemy);
                    this.updateUI();
                    if (this.player.lives <= 0) {
                        this.gameState = 'gameover';
                    } else {
                        this.resetPlayerPosition();
                    }
                }
            }
        });
    }

    resetPlayerPosition() {
        const level = LEVELS[this.currentLevelIndex];
        for (let y = 0; y < level.height; y++) {
            for (let x = 0; x < level.width; x++) {
                if (level.map[y][x] === TILE.PLAYER_START) {
                    this.player.moveTo(x, y);
                    this.player.invulnerable = 120;
                    return;
                }
            }
        }
    }

    completeLevel() {
        this.player.score += 500 * (this.currentLevelIndex + 1);
        this.gameState = 'levelcomplete';
        this.levelCompleteTimer = 180;
        this.updateUI();
    }

    createParticles(x, y, color) {
        // Visual feedback - could expand with particle system
    }

    updatePlayer(dt) {
        if (!this.player || this.player.isMoving()) return;

        const { dx, dy } = this.getInputDirection();
        if (dx === 0 && dy === 0) return;

        const newX = this.player.x + dx;
        const newY = this.player.y + dy;

        if (this.canMoveTo(newX, newY)) {
            this.player.moveTo(newX, newY);
        }
    }

    canMoveTo(x, y) {
        if (y < 0 || y >= this.map.length || x < 0 || x >= this.map[0].length) return false;
        return this.map[y][x] !== TILE.WALL;
    }

    update(dt) {
        const now = performance.now();
        const dtFrame = (now - this.lastTime) / 1000;
        this.lastTime = now;

        if (this.gameState !== 'playing') {
            if (this.gameState === 'levelcomplete') {
                this.levelCompleteTimer--;
                if (this.levelCompleteTimer <= 0) {
                    this.loadLevel(this.currentLevelIndex + 1);
                    this.gameState = 'playing';
                }
            }
            return;
        }

        this.updatePlayer(dtFrame);
        this.player?.update(dtFrame);

        this.enemies.forEach(enemy => enemy.update(dtFrame, this.player, this.map));
        this.collectibles.forEach(c => c.update(dtFrame));

        this.checkCollisions();
    }

    drawMap() {
        const { width, height } = this.canvas;
        const tileSize = this.tileSize * this.renderScale;

        this.ctx.fillStyle = COLORS.background;
        this.ctx.fillRect(0, 0, width, height);

        for (let y = 0; y < this.map.length; y++) {
            for (let x = 0; x < this.map[y].length; x++) {
                if (this.map[y][x] === TILE.WALL) {
                    const px = x * tileSize;
                    const py = y * tileSize;

                    const gradient = this.ctx.createLinearGradient(px, py, px + tileSize, py + tileSize);
                    gradient.addColorStop(0, '#1a1a3e');
                    gradient.addColorStop(0.5, '#0f0f23');
                    gradient.addColorStop(1, '#1a1a3e');

                    this.ctx.fillStyle = gradient;
                    this.ctx.fillRect(px, py, tileSize, tileSize);

                    this.ctx.strokeStyle = COLORS.wallGlow + '40';
                    this.ctx.lineWidth = 1;
                    this.ctx.strokeRect(px + 0.5, py + 0.5, tileSize - 1, tileSize - 1);
                }
            }
        }

        const exitPx = this.exit.x * tileSize;
        const exitPy = this.exit.y * tileSize;
        const exitSize = tileSize * 0.8;
        const exitOffset = tileSize * 0.1;

        const exitGradient = this.ctx.createRadialGradient(
            exitPx + tileSize/2, exitPy + tileSize/2, 0,
            exitPx + tileSize/2, exitPy + tileSize/2, exitSize
        );
        exitGradient.addColorStop(0, COLORS.exit + '40');
        exitGradient.addColorStop(1, COLORS.exit + '00');
        this.ctx.fillStyle = exitGradient;
        this.ctx.beginPath();
        this.ctx.arc(exitPx + tileSize/2, exitPy + tileSize/2, exitSize, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.strokeStyle = COLORS.exit;
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([10, 5]);
        this.ctx.beginPath();
        this.ctx.arc(exitPx + tileSize/2, exitPy + tileSize/2, exitSize * 0.7, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }

    drawEntities() {
        this.collectibles.forEach(c => c.draw(this.ctx));
        this.enemies.forEach(e => e.draw(this.ctx));
        this.player?.draw(this.ctx);
    }

    drawUI() {
        if (this.gameState === 'gameover') {
            this.drawGameOver();
        } else if (this.gameState === 'victory') {
            this.drawVictory();
        } else if (this.gameState === 'levelcomplete') {
            this.drawLevelComplete();
        }
    }

    drawGameOver() {
        const { width, height } = this.canvas;
        this.ctx.fillStyle = 'rgba(10, 10, 15, 0.9)';
        this.ctx.fillRect(0, 0, width, height);

        this.ctx.fillStyle = '#ff00ff';
        this.ctx.font = 'bold 48px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = '#ff00ff';
        this.ctx.shadowBlur = 20;
        this.ctx.fillText('GAME OVER', width/2, height/2 - 40);

        this.ctx.font = '24px Courier New';
        this.ctx.fillStyle = '#00ffff';
        this.ctx.shadowColor = '#00ffff';
        this.ctx.fillText(`FINAL SCORE: ${this.player.score}`, width/2, height/2 + 20);

        this.ctx.font = '18px Courier New';
        this.ctx.fillStyle = '#ffff00';
        this.ctx.shadowColor = '#ffff00';
        this.ctx.fillText('PRESS ENTER TO RESTART', width/2, height/2 + 70);
        this.ctx.shadowBlur = 0;
    }

    drawVictory() {
        const { width, height } = this.canvas;
        this.ctx.fillStyle = 'rgba(10, 10, 15, 0.9)';
        this.ctx.fillRect(0, 0, width, height);

        this.ctx.fillStyle = '#39ff14';
        this.ctx.font = 'bold 48px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = '#39ff14';
        this.ctx.shadowBlur = 20;
        this.ctx.fillText('VICTORY!', width/2, height/2 - 60);

        this.ctx.font = '24px Courier New';
        this.ctx.fillStyle = '#00ffff';
        this.ctx.shadowColor = '#00ffff';
        this.ctx.fillText(`FINAL SCORE: ${this.player.score}`, width/2, height/2);

        this.ctx.font = '18px Courier New';
        this.ctx.fillStyle = '#ffff00';
        this.ctx.shadowColor = '#ffff00';
        this.ctx.fillText('PRESS ENTER TO PLAY AGAIN', width/2, height/2 + 70);
        this.ctx.shadowBlur = 0;
    }

    drawLevelComplete() {
        const { width, height } = this.canvas;
        this.ctx.fillStyle = 'rgba(10, 10, 15, 0.8)';
        this.ctx.fillRect(0, 0, width, height);

        this.ctx.fillStyle = '#39ff14';
        this.ctx.font = 'bold 36px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = '#39ff14';
        this.ctx.shadowBlur = 20;
        this.ctx.fillText(`LEVEL ${this.currentLevelIndex + 1} COMPLETE!`, width/2, height/2);
        this.ctx.shadowBlur = 0;
    }

    render() {
        this.drawMap();
        this.drawEntities();
        this.drawUI();
    }

    gameLoop(currentTime) {
        const dt = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        this.update(dt);
        this.render();

        requestAnimationFrame((time) => this.gameLoop(time.start = time));
    }

    restart() {
        this.currentLevelIndex = 0;
        this.gameState = 'playing';
        this.loadLevel(0);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    new Game(canvas);
});
