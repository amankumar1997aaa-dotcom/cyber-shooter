// Cyber Shooter - script.js
// Simple space shooting game using HTML canvas
// New in this version: enemy types, power-ups, combo, explosions,
// stars, sound effects and mouse / touch control.

// ---------- Get elements from the page ----------
var canvas = document.getElementById("gameCanvas");
var ctx = canvas.getContext("2d");

var scoreText = document.getElementById("score");
var livesText = document.getElementById("lives");
var levelText = document.getElementById("level");
var comboText = document.getElementById("combo");
var highScoreText = document.getElementById("highScore");
var powerText = document.getElementById("powerText");
var message = document.getElementById("message");
var pauseBtn = document.getElementById("pauseBtn");
var soundBtn = document.getElementById("soundBtn");

// ---------- Game variables ----------
var score = 0;
var lives = 3;
var level = 1;
var combo = 0;        // how many enemies destroyed in a row
var highScore = Number(localStorage.getItem("cyberHighScore")) || 0;

var gameRunning = false;
var gamePaused = false;
var gameOver = false;

var shootDelay = 0;   // frames to wait before next bullet
var enemyTimer = 0;   // counts frames to create a new enemy

// Power-up timers (in frames, 60 frames = about 1 second)
var rapidTimer = 0;
var shieldTimer = 0;
var tripleTimer = 0;
var POWER_TIME = 600;   // about 10 seconds

// Small visual effects
var shakeTime = 0;      // screen shake after getting hit
var bannerTime = 0;     // "LEVEL UP" text on screen
var soundOn = true;
var audioCtx = null;

// The player ship
var player = {
    x: 375,
    y: 440,
    width: 50,
    height: 30,
    speed: 6
};

// Which keys / buttons are pressed
var leftPressed = false;
var rightPressed = false;
var firePressed = false;

// Lists of everything on the screen
var bullets = [];
var enemies = [];
var powerUps = [];
var particles = [];
var floatTexts = [];
var stars = [];

// Make some stars for the background
for (var s = 0; s < 70; s++) {
    stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: 1 + Math.random() * 2,
        speed: 0.3 + Math.random() * 1.2
    });
}

// ---------- Sound ----------
// Makes a short beep. No sound files needed.
function beep(freq, time, type) {
    if (!soundOn) {
        return;
    }
    try {
        if (audioCtx === null) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = type || "square";
        osc.frequency.value = freq;
        gain.gain.value = 0.05;   // keep it quiet
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + time);
        osc.stop(audioCtx.currentTime + time);
    } catch (err) {
        // if the browser blocks sound, just play without it
    }
}

// ---------- Drawing functions ----------
function drawBackground() {
    ctx.fillStyle = "#050817";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // stars
    ctx.fillStyle = "#8aa0d6";
    for (var i = 0; i < stars.length; i++) {
        ctx.fillRect(stars[i].x, stars[i].y, stars[i].size, stars[i].size);
    }
}

function drawPlayer() {
    // shield bubble
    if (shieldTimer > 0) {
        // blink when the shield is about to end
        if (shieldTimer > 120 || Math.floor(shieldTimer / 8) % 2 === 0) {
            ctx.strokeStyle = "#4da3ff";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(player.x + player.width / 2, player.y + 8, 40, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // engine flame (flickers a little)
    ctx.fillStyle = "#ff9f1c";
    ctx.fillRect(player.x + 18, player.y + player.height, 14, 6 + Math.random() * 8);

    // ship body
    ctx.fillStyle = "#00f5ff";
    ctx.beginPath();
    ctx.moveTo(player.x + player.width / 2, player.y - 14);
    ctx.lineTo(player.x + player.width, player.y + player.height);
    ctx.lineTo(player.x, player.y + player.height);
    ctx.closePath();
    ctx.fill();

    // cockpit
    ctx.fillStyle = "#05101a";
    ctx.fillRect(player.x + 21, player.y + 6, 8, 12);
}

function drawBullets() {
    ctx.fillStyle = "#00ff9d";
    for (var i = 0; i < bullets.length; i++) {
        ctx.fillRect(bullets[i].x, bullets[i].y, bullets[i].width, bullets[i].height);
    }
}

function drawEnemies() {
    for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];

        ctx.fillStyle = e.color;
        ctx.fillRect(e.x, e.y, e.size, e.size);

        // two little eyes
        ctx.fillStyle = "#05101a";
        ctx.fillRect(e.x + e.size * 0.2, e.y + e.size * 0.3, e.size * 0.15, e.size * 0.15);
        ctx.fillRect(e.x + e.size * 0.65, e.y + e.size * 0.3, e.size * 0.15, e.size * 0.15);

        // health bar for enemies with more than 1 hit point
        if (e.maxHp > 1) {
            ctx.fillStyle = "#333";
            ctx.fillRect(e.x, e.y - 8, e.size, 4);
            ctx.fillStyle = "#00ff9d";
            ctx.fillRect(e.x, e.y - 8, e.size * (e.hp / e.maxHp), 4);
        }
    }
}

function drawPowerUps() {
    for (var i = 0; i < powerUps.length; i++) {
        var p = powerUps[i];
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x + p.size / 2, p.y + p.size / 2, p.size / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#05101a";
        ctx.font = "bold 16px Arial";
        ctx.textAlign = "center";
        ctx.fillText(p.letter, p.x + p.size / 2, p.y + p.size / 2 + 6);
    }
}

function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
        ctx.globalAlpha = particles[i].life / 30;
        ctx.fillStyle = particles[i].color;
        ctx.fillRect(particles[i].x, particles[i].y, 4, 4);
    }
    ctx.globalAlpha = 1;
}

function drawFloatTexts() {
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "center";
    for (var i = 0; i < floatTexts.length; i++) {
        ctx.globalAlpha = floatTexts[i].life / 40;
        ctx.fillStyle = floatTexts[i].color;
        ctx.fillText(floatTexts[i].text, floatTexts[i].x, floatTexts[i].y);
    }
    ctx.globalAlpha = 1;
}

function drawText(text, size, y, color) {
    ctx.fillStyle = color || "white";
    ctx.font = "bold " + size + "px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2, y);
}

function drawEverything() {
    ctx.save();

    // shake the screen a little when the player gets hit
    if (shakeTime > 0) {
        ctx.translate(Math.random() * 8 - 4, Math.random() * 8 - 4);
    }

    drawBackground();
    drawPowerUps();
    drawBullets();
    drawEnemies();
    drawParticles();
    if (gameRunning || gameOver) {
        drawPlayer();
    }
    drawFloatTexts();

    ctx.restore();

    // texts on top of the game
    if (bannerTime > 0 && gameRunning) {
        drawText("LEVEL " + level, 48, 200, "#ff5be7");
    }
    if (gamePaused) {
        drawText("PAUSED", 40, canvas.height / 2, "white");
    }
    if (!gameRunning && !gameOver) {
        drawText("CYBER SHOOTER", 44, 220, "#00f5ff");
        drawText("Press START GAME or ENTER", 20, 260, "#aab8d8");
    }
    if (gameOver) {
        drawText("GAME OVER", 48, 220, "#ff3b81");
        drawText("Score: " + score, 24, 260, "white");
    }
}

// ---------- Player ----------
function movePlayer() {
    if (leftPressed) {
        player.x = player.x - player.speed;
    }
    if (rightPressed) {
        player.x = player.x + player.speed;
    }
    keepPlayerInside();
}

function keepPlayerInside() {
    if (player.x < 0) {
        player.x = 0;
    }
    if (player.x + player.width > canvas.width) {
        player.x = canvas.width - player.width;
    }
}

function addBullet(offsetX, speedX) {
    bullets.push({
        x: player.x + player.width / 2 - 2 + offsetX,
        y: player.y - 14,
        width: 4,
        height: 14,
        speed: 8,
        speedX: speedX
    });
}

function shoot() {
    if (shootDelay > 0) {
        shootDelay--;
        return;
    }
    if (firePressed) {
        if (tripleTimer > 0) {
            // three bullets: left, middle, right
            addBullet(-14, -1.5);
            addBullet(0, 0);
            addBullet(14, 1.5);
        } else {
            addBullet(0, 0);
        }
        beep(600, 0.06, "square");

        // rapid fire waits less between bullets
        if (rapidTimer > 0) {
            shootDelay = 5;
        } else {
            shootDelay = 12;
        }
    }
}

// ---------- Bullets ----------
function moveBullets() {
    for (var i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y = bullets[i].y - bullets[i].speed;
        bullets[i].x = bullets[i].x + bullets[i].speedX;
        // remove bullet when it leaves the screen
        if (bullets[i].y < 0 || bullets[i].x < 0 || bullets[i].x > canvas.width) {
            bullets.splice(i, 1);
        }
    }
}

// ---------- Enemies ----------
function createEnemy() {
    var roll = Math.random();
    var baseSpeed = 1.5 + level * 0.5;
    var enemy;

    if (level >= 3 && roll < 0.2) {
        // tough enemy: big, slow, needs 3 hits
        enemy = { size: 52, speed: baseSpeed * 0.6, hp: 3, maxHp: 3, points: 30, color: "#a855f7" };
    } else if (level >= 2 && roll < 0.4) {
        // fast enemy: small and quick
        enemy = { size: 26, speed: baseSpeed * 1.6, hp: 1, maxHp: 1, points: 15, color: "#ffe600" };
    } else {
        // normal enemy
        var size = 30 + Math.floor(Math.random() * 20);
        var colors = ["#ff3b81", "#ff9f1c"];
        enemy = {
            size: size,
            speed: baseSpeed,
            hp: 1,
            maxHp: 1,
            points: 10,
            color: colors[Math.floor(Math.random() * colors.length)]
        };
    }

    enemy.x = Math.random() * (canvas.width - enemy.size);
    enemy.y = -enemy.size;
    enemies.push(enemy);
}

function moveEnemies() {
    // make a new enemy after some frames (faster at higher levels)
    enemyTimer++;
    var delay = 60 - level * 4;
    if (delay < 20) {
        delay = 20;
    }
    if (enemyTimer >= delay) {
        createEnemy();
        enemyTimer = 0;
    }

    for (var i = enemies.length - 1; i >= 0; i--) {
        enemies[i].y = enemies[i].y + enemies[i].speed;

        // enemy reached the bottom
        if (enemies[i].y > canvas.height) {
            enemies.splice(i, 1);
            loseLife();
        }
    }
}

// What happens when an enemy is destroyed
function destroyEnemy(enemy) {
    combo++;
    var multiplier = 1 + Math.floor(combo / 5);   // x2 after 5 kills, x3 after 10...
    if (multiplier > 5) {
        multiplier = 5;
    }

    var points = enemy.points * multiplier;
    score = score + points;

    explode(enemy.x + enemy.size / 2, enemy.y + enemy.size / 2, enemy.color);
    addFloatText("+" + points, enemy.x + enemy.size / 2, enemy.y, "#00ff9d");
    beep(220, 0.12, "sawtooth");

    // sometimes the enemy drops a power-up
    if (Math.random() < 0.12) {
        createPowerUp(enemy.x + enemy.size / 2, enemy.y);
    }

    updateLevel();
}

// ---------- Power-ups ----------
function createPowerUp(x, y) {
    var types = [
        { name: "rapid",  letter: "R", color: "#ff9f1c" },
        { name: "shield", letter: "S", color: "#4da3ff" },
        { name: "triple", letter: "T", color: "#00ff9d" },
        { name: "life",   letter: "+", color: "#ff5be7" }
    ];
    var type = types[Math.floor(Math.random() * types.length)];

    powerUps.push({
        x: x - 12,
        y: y,
        size: 24,
        speed: 2,
        name: type.name,
        letter: type.letter,
        color: type.color
    });
}

function movePowerUps() {
    for (var i = powerUps.length - 1; i >= 0; i--) {
        powerUps[i].y = powerUps[i].y + powerUps[i].speed;
        if (powerUps[i].y > canvas.height) {
            powerUps.splice(i, 1);
        }
    }
}

function collectPowerUp(p) {
    if (p.name === "rapid") {
        rapidTimer = POWER_TIME;
        addFloatText("RAPID FIRE", player.x + 25, player.y - 20, p.color);
    }
    if (p.name === "shield") {
        shieldTimer = POWER_TIME;
        addFloatText("SHIELD", player.x + 25, player.y - 20, p.color);
    }
    if (p.name === "triple") {
        tripleTimer = POWER_TIME;
        addFloatText("TRIPLE SHOT", player.x + 25, player.y - 20, p.color);
    }
    if (p.name === "life") {
        if (lives < 5) {
            lives++;
        }
        addFloatText("EXTRA LIFE", player.x + 25, player.y - 20, p.color);
    }
    beep(900, 0.15, "triangle");
    updateInfo();
}

// Count down the power-up timers
function updatePowerTimers() {
    if (rapidTimer > 0) { rapidTimer--; }
    if (shieldTimer > 0) { shieldTimer--; }
    if (tripleTimer > 0) { tripleTimer--; }

    // build the text shown above the game
    var list = [];
    if (rapidTimer > 0) { list.push("Rapid " + Math.ceil(rapidTimer / 60) + "s"); }
    if (shieldTimer > 0) { list.push("Shield " + Math.ceil(shieldTimer / 60) + "s"); }
    if (tripleTimer > 0) { list.push("Triple " + Math.ceil(tripleTimer / 60) + "s"); }

    if (list.length === 0) {
        powerText.textContent = "Power-ups: none";
    } else {
        powerText.textContent = "Power-ups: " + list.join("  |  ");
    }
}

// ---------- Effects ----------
function explode(x, y, color) {
    for (var i = 0; i < 14; i++) {
        var angle = Math.random() * Math.PI * 2;
        var speed = 1 + Math.random() * 3;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 30,
            color: color
        });
    }
}

function addFloatText(text, x, y, color) {
    floatTexts.push({ text: text, x: x, y: y, life: 40, color: color });
}

function updateEffects() {
    // stars move down slowly
    for (var s = 0; s < stars.length; s++) {
        stars[s].y = stars[s].y + stars[s].speed;
        if (stars[s].y > canvas.height) {
            stars[s].y = 0;
            stars[s].x = Math.random() * canvas.width;
        }
    }

    for (var i = particles.length - 1; i >= 0; i--) {
        particles[i].x = particles[i].x + particles[i].vx;
        particles[i].y = particles[i].y + particles[i].vy;
        particles[i].life--;
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }

    for (var j = floatTexts.length - 1; j >= 0; j--) {
        floatTexts[j].y = floatTexts[j].y - 1;
        floatTexts[j].life--;
        if (floatTexts[j].life <= 0) {
            floatTexts.splice(j, 1);
        }
    }

    if (shakeTime > 0) { shakeTime--; }
    if (bannerTime > 0) { bannerTime--; }
}

// ---------- Collision ----------
// returns true if two rectangles are touching
function isTouching(a, b) {
    return a.x < b.x + (b.width || b.size) &&
           a.x + (a.width || a.size) > b.x &&
           a.y < b.y + (b.height || b.size) &&
           a.y + (a.height || a.size) > b.y;
}

function checkCollisions() {
    for (var i = enemies.length - 1; i >= 0; i--) {

        // bullet hits enemy
        for (var j = bullets.length - 1; j >= 0; j--) {
            if (isTouching(bullets[j], enemies[i])) {
                bullets.splice(j, 1);
                enemies[i].hp--;

                if (enemies[i].hp <= 0) {
                    destroyEnemy(enemies[i]);
                    enemies.splice(i, 1);
                } else {
                    // enemy survived the hit
                    beep(120, 0.05, "square");
                }
                updateInfo();
                break;
            }
        }
    }

    // enemy hits player
    for (var k = enemies.length - 1; k >= 0; k--) {
        if (isTouching(player, enemies[k])) {
            explode(enemies[k].x + enemies[k].size / 2, enemies[k].y + enemies[k].size / 2, enemies[k].color);
            enemies.splice(k, 1);

            // the shield protects the player from crashes
            if (shieldTimer <= 0) {
                loseLife();
            } else {
                beep(300, 0.1, "triangle");
            }
        }
    }

    // player picks up a power-up
    for (var m = powerUps.length - 1; m >= 0; m--) {
        if (isTouching(player, powerUps[m])) {
            collectPowerUp(powerUps[m]);
            powerUps.splice(m, 1);
        }
    }
}

// ---------- Score, lives, level ----------
function updateInfo() {
    var multiplier = 1 + Math.floor(combo / 5);
    if (multiplier > 5) {
        multiplier = 5;
    }

    scoreText.textContent = score;
    livesText.textContent = lives;
    levelText.textContent = level;
    comboText.textContent = multiplier;
    highScoreText.textContent = highScore;
}

function updateLevel() {
    // new level after every 100 points
    var newLevel = 1 + Math.floor(score / 100);
    if (newLevel > level) {
        level = newLevel;
        bannerTime = 90;
        beep(500, 0.3, "triangle");
    }
}

function loseLife() {
    lives--;
    combo = 0;          // combo is lost when you get hurt
    shakeTime = 15;
    beep(100, 0.3, "sawtooth");
    if (lives <= 0) {
        lives = 0;
        endGame();
    }
    updateInfo();
}

// ---------- Game control ----------
function startGame() {
    score = 0;
    lives = 3;
    level = 1;
    combo = 0;
    bullets = [];
    enemies = [];
    powerUps = [];
    particles = [];
    floatTexts = [];
    enemyTimer = 0;
    shootDelay = 0;
    rapidTimer = 0;
    shieldTimer = 0;
    tripleTimer = 0;
    shakeTime = 0;
    bannerTime = 0;
    player.x = 375;

    gameRunning = true;
    gamePaused = false;
    gameOver = false;
    pauseBtn.textContent = "PAUSE";
    message.textContent = "Destroy the enemies! Catch the power-ups!";
    updateInfo();
    beep(440, 0.2, "triangle");
    gameLoop();
}

function endGame() {
    gameRunning = false;
    gameOver = true;
    powerText.textContent = "Power-ups: none";

    // save the high score in the browser
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("cyberHighScore", highScore);
        message.textContent = "New High Score: " + score + "! Press START GAME to play again";
    } else {
        message.textContent = "GAME OVER! Your score: " + score + ". Press START GAME to retry";
    }
    updateInfo();
}

function togglePause() {
    if (!gameRunning) {
        return;
    }
    gamePaused = !gamePaused;
    if (gamePaused) {
        pauseBtn.textContent = "RESUME";
        message.textContent = "Game paused";
    } else {
        pauseBtn.textContent = "PAUSE";
        message.textContent = "Destroy the enemies! Catch the power-ups!";
    }
}

// The main loop: runs again and again while the game is on
function gameLoop() {
    if (!gameRunning) {
        drawEverything();
        return;
    }

    if (!gamePaused) {
        movePlayer();
        shoot();
        moveBullets();
        moveEnemies();
        movePowerUps();
        checkCollisions();
        updatePowerTimers();
        updateEffects();
    }

    drawEverything();
    requestAnimationFrame(gameLoop);
}

// ---------- Keyboard ----------
document.addEventListener("keydown", function (e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") {
        leftPressed = true;
    }
    if (e.code === "ArrowRight" || e.code === "KeyD") {
        rightPressed = true;
    }
    if (e.code === "Space") {
        firePressed = true;
        e.preventDefault();   // stop the page from scrolling
    }
    if (e.code === "KeyP") {
        togglePause();
    }
    if (e.code === "Enter" && !gameRunning) {
        startGame();
    }
});

document.addEventListener("keyup", function (e) {
    if (e.code === "ArrowLeft" || e.code === "KeyA") {
        leftPressed = false;
    }
    if (e.code === "ArrowRight" || e.code === "KeyD") {
        rightPressed = false;
    }
    if (e.code === "Space") {
        firePressed = false;
    }
});

// ---------- Mouse and touch on the game screen ----------
// Move the pointer to steer the ship, click / hold to shoot
function movePlayerToPointer(e) {
    var box = canvas.getBoundingClientRect();
    var x = (e.clientX - box.left) * (canvas.width / box.width);
    player.x = x - player.width / 2;
    keepPlayerInside();
}

canvas.addEventListener("pointermove", function (e) {
    if (gameRunning && !gamePaused) {
        movePlayerToPointer(e);
    }
});

canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    if (gameRunning && !gamePaused) {
        movePlayerToPointer(e);
        firePressed = true;
    }
});

canvas.addEventListener("pointerup", function () {
    firePressed = false;
});

canvas.addEventListener("pointerleave", function () {
    firePressed = false;
});

// ---------- On-screen buttons (for phones) ----------
function holdButton(id, direction) {
    var button = document.getElementById(id);

    function press(e) {
        e.preventDefault();
        if (direction === "left") { leftPressed = true; }
        if (direction === "right") { rightPressed = true; }
        if (direction === "fire") { firePressed = true; }
    }

    function release() {
        if (direction === "left") { leftPressed = false; }
        if (direction === "right") { rightPressed = false; }
        if (direction === "fire") { firePressed = false; }
    }

    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointerleave", release);
}

holdButton("leftBtn", "left");
holdButton("rightBtn", "right");
holdButton("fireBtn", "fire");

document.getElementById("startBtn").addEventListener("click", function () {
    if (gameRunning) {
        return;   // already playing
    }
    startGame();
    this.blur();
});

pauseBtn.addEventListener("click", function () {
    togglePause();
    this.blur();
});

soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? "SOUND: ON" : "SOUND: OFF";
    this.blur();
});

// ---------- First screen ----------
updateInfo();
drawEverything();
