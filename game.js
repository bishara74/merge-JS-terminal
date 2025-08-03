import { levels, evolutions } from './starter_pack/evolutions.js';

class Evolution {
    constructor(name, tooltip, points, difficulty, description, steps, score) {
        this.name = name;
        this.tooltip = tooltip;
        this.points = points;
        this.difficulty = difficulty;
        this.description = description;
        this.steps = steps;
        this.score = score;
    }
}
class Steps {
    constructor(step, name, img, description) {
        this.step = step;
        this.name = name;
        this.img = img;
        this.description = description;
    }
}

class GridBox {
    constructor(col, row, level, evo, gridBox, isEmpty, tooltip) {
        this.col = col;
        this.row = row;
        this.level = level;
        this.evo = evo;
        this.gridBox = gridBox;
        this.isEmpty = isEmpty;
        this.tooltip = tooltip;
    }
}

class ClickedBox {
    constructor(col, row) {
        this.col = col;
        this.row = row;
    }
}

let timerIntervalId = null;

// html elements selectors 
const nameDisplay = document.querySelector('#display-name');
const difficultyDisplay = document.querySelector('#display-difficulty');
const timeDisplay = document.querySelector('#display-time');
const scoreDisplay = document.querySelector('#display-score');
const gridContainer = document.querySelector('#grid-container');
const drawBtn = document.querySelector('#draw-btn');
const leaderboardContainer = document.querySelector('#leaderboard-container');

// global params
let startTechnology = 0;
let grid = [];
let takenCells = [];
let levelEvolutions = [];
let numberOfSteps = 0;
let numberOfEvos;
let gameTimeInSeconds = 60 * 10;
let gamePoints = 5;
let numberOfColumns = 4;
let numberOfRows = 4;
let boxWidthAndHeight = "65px";

//global listeners
let clickedBox1 = null;
let clickedBox2 = null;

const urlParams = new URLSearchParams(window.location.search);
const playerName = urlParams.get('name') || 'PLAYER 1';
const difficulty = urlParams.get('difficulty') || 'easy';

// --- Update Name and Difficulty Display ---
nameDisplay.textContent = `NAME: ${playerName}`;
difficultyDisplay.textContent = `DIFFICULTY: ${difficulty.toUpperCase()}`;

const level = levels[difficulty];
if (level) {
    gameTimeInSeconds = level.time * 60;
    gamePoints = level.points;
    numberOfColumns = level.cols;
    numberOfRows = level.rows;
    boxWidthAndHeight = calcBoxWidthAndHeight(65);
}

if (evolutions) {
    numberOfSteps = evolutions[0].steps.length;
    numberOfEvos = -1;
    evolutions.forEach((evoData) => {
        if (getDifficultyAsNum(evoData.difficulty) <= getDifficultyAsNum(difficulty)) {
            numberOfEvos++;
            const steps = evoData.steps.map(s =>
                new Steps(
                    s.step,
                    s.name,
                    `starter_pack/assets/logos/${s.img}`,
                    s.description
                )
            );
            levelEvolutions[numberOfEvos] = new Evolution(
                evoData.name,
                evoData.tooltip,
                evoData.points,
                evoData.difficulty,
                evoData.description,
                steps,
                0
            );
        }
    });
}

updateLeaderboard(JSON.parse(localStorage.getItem('gameScores')) || { easy: [], medium: [], hard: [] });

for (let i = 0; i < numberOfRows; i++) {
    const colDiv = document.createElement('div');
    colDiv.className = 'grid-column';
    grid[i] = [];
    for (let j = 0; j < numberOfColumns; j++) {
        const span = document.createElement('span');
        span.className = 'grid-boxes';
        span.style.width = boxWidthAndHeight;
        span.style.height = boxWidthAndHeight;
        span.addEventListener('click', () => onGridBoxClick(i, j));
        colDiv.appendChild(span);
        grid[i][j] = new GridBox(i, j, null, null, span, true, null);
    }
    gridContainer.appendChild(colDiv);
}

// place initial random images
for (let k = 0; k < numberOfColumns; k++) {
    if (isTakenCellsFull()) break;
    let row, col;
    do {
        row = getRandomInt(0, numberOfRows);
        col = getRandomInt(0, numberOfColumns);
    } while (takenCells.includes(`${row},${col}`));
    takenCells.push(`${row},${col}`);
    const evoIndex = getWeightedRandomInt(0, levelEvolutions.length);
    grid[row][col].evo = evoIndex;
    grid[row][col].level = startTechnology;
    grid[row][col].gridBox.innerHTML = getImageHtml(
        levelEvolutions[evoIndex].steps[startTechnology].img,
        levelEvolutions[evoIndex].steps[startTechnology].name,
        levelEvolutions[evoIndex].steps[startTechnology].description,
        levelEvolutions[evoIndex].tooltip,
        row,
        col
    );
    grid[row][col].isEmpty = false;
}

drawBtn.addEventListener('click', drawBtnClick);

// --- Timer ---
let remainingSeconds = gameTimeInSeconds;
updateTimerDisplay();
timerIntervalId = setInterval(() => {
    remainingSeconds--;
    updateTimerDisplay();
    if (remainingSeconds <= 0) {
        clearInterval(timerIntervalId);
        timeDisplay.textContent = 'TIME: 00:00';
        handleGameOver();
    }
}, 1000);

updateScores();

/* Helpers */

function calcBoxWidthAndHeight(defaultSize) {
    return defaultSize * (levels["hard"].rows / level.rows) + "px";
}
function getDifficultyAsNum(diff) {
    return { easy: 0, medium: 1, hard: 2 }[diff] ?? 0;
}

// 0, 1, 2 easy, 3, 4, 5, 6 medium, 7, 8, 9 hard
function getWeightedRandomInt(lower, upper) {
    if (difficulty === "easy") {
        return getRandomInt(lower, upper);
    } else if (difficulty === "medium") {
        if (getRandomInt(1, 10) > 7) {
            return getRandomInt(3, upper);
        }
        return getRandomInt(lower, 3);
    } else {
        const random = getRandomInt(0, 11);
        if (random <= 5) {
            return getRandomInt(lower, 3);
        } else if (random <= 8) {
            return getRandomInt(3, 7);
        }
        return getRandomInt(7, 10);
    }
}
function getRandomInt(lower, upper) {
    upper--;
    return Math.floor(Math.random() * (upper - lower + 1)) + lower;
}
function isTakenCellsFull() {
    return takenCells.length >= numberOfRows * numberOfColumns;
}
function updateTimerDisplay() {
    const m = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
    const s = String(remainingSeconds % 60).padStart(2, '0');
    timeDisplay.textContent = `TIME: ${m}:${s}`;
}

/* Main click handler */

function onGridBoxClick(row, col) {
    const box = grid[row][col];
    if (box.isEmpty) {
        drawGridBox(row, col);
        return;
    }
    if (!clickedBox1) {
        clickedBox1 = new ClickedBox(col, row);
        box.gridBox.style.border = "3px solid red";
        return;
    }
    if (!clickedBox2) {
        clickedBox2 = new ClickedBox(col, row);
        box.gridBox.style.border = "3px solid green";
    }

    if (clickedBox1 && clickedBox2) {
        const box1 = grid[clickedBox1.row][clickedBox1.col];
        const box2 = grid[clickedBox2.row][clickedBox2.col];

        // reset borders
        box1.gridBox.style.border = "1px solid #00FFFF";
        box2.gridBox.style.border = "1px solid #00FFFF";

        // same cell?
        if (clickedBox1.row === clickedBox2.row && clickedBox1.col === clickedBox2.col) {
            clickedBox1 = clickedBox2 = null;
            return;
        }

        const match = box1.evo === box2.evo && box1.level === box2.level;
        if (match) {
            // remove from taken
            takenCells = takenCells.filter(c => c !== `${clickedBox1.row},${clickedBox1.col}`);

            // cleanup old tooltip & overlay for box1
            const oldImg1 = document.querySelector(box1.tooltip);
            if (oldImg1) {
                clearTimeout(oldImg1._tooltipTimer);
                document.querySelectorAll('.tooltip-box-overlay').forEach(el => el.remove());
                oldImg1.removeEventListener('mouseenter', oldImg1._showOverlay);
                oldImg1.removeEventListener('mouseleave', oldImg1._hideOverlay);
            }
            // replace box1
            let newEvo1 = getWeightedRandomInt(0, levelEvolutions.length);
            box1.gridBox.innerHTML = getImageHtml(
                levelEvolutions[newEvo1].steps[0].img,
                levelEvolutions[newEvo1].steps[0].name,
                levelEvolutions[newEvo1].steps[0].description,
                levelEvolutions[newEvo1].tooltip,
                box1.row,
                box1.col
            );

            // Apply merge animation
            box2.gridBox.classList.add("merge-animation");

            // Remove it after animation ends so it can be used again
            setTimeout(() => {
                box2.gridBox.classList.remove("merge-animation");
            }, 500);
            box1.evo = newEvo1;
            box1.level = 0;

            // cleanup old tooltip & overlay for box2
            const oldImg2 = document.querySelector(box2.tooltip);
            if (oldImg2) {
                clearTimeout(oldImg2._tooltipTimer);
                document.querySelectorAll('.tooltip-box-overlay').forEach(el => el.remove());
                oldImg2.removeEventListener('mouseenter', oldImg2._showOverlay);
                oldImg2.removeEventListener('mouseleave', oldImg2._hideOverlay);
            }
            // advance level for box2
            let nextLevel2 = box2.level + 1;
            if (nextLevel2 >= numberOfSteps) {
                nextLevel2 = 0;
                levelEvolutions[box2.evo].score += levelEvolutions[box2.evo].points;
                updateScores();
            }
            box2.gridBox.innerHTML = getImageHtml(
                levelEvolutions[box2.evo].steps[nextLevel2].img,
                levelEvolutions[box2.evo].steps[nextLevel2].name,
                levelEvolutions[box2.evo].steps[nextLevel2].description,
                levelEvolutions[box2.evo].tooltip,
                box2.row,
                box2.col
            );
            box2.level = nextLevel2;

            showToast('match!', 1000, 'green');
        } else {
            showToast('no match!', 1000, 'red');
        }

        clickedBox1 = clickedBox2 = null;
    }
}

/* Draw helpers */

function drawGridBox(row, col) {
    const evoIndex = getWeightedRandomInt(0, levelEvolutions.length);
    grid[row][col].gridBox.innerHTML = getImageHtml(
        levelEvolutions[evoIndex].steps[startTechnology].img,
        levelEvolutions[evoIndex].steps[startTechnology].name,
        levelEvolutions[evoIndex].steps[startTechnology].description,
        levelEvolutions[evoIndex].tooltip,
        row,
        col
    );
    grid[row][col].evo = evoIndex;
    grid[row][col].level = startTechnology;
    grid[row][col].isEmpty = false;
}

function drawBtnClick() {
    if (isTakenCellsFull()) return;
    let row, col;
    do {
        row = getRandomInt(0, numberOfRows);
        col = getRandomInt(0, numberOfColumns);
    } while (takenCells.includes(`${row},${col}`));
    takenCells.push(`${row},${col}`);
    const evoIndex = getWeightedRandomInt(0, levelEvolutions.length);
    grid[row][col].gridBox.innerHTML = getImageHtml(
        levelEvolutions[evoIndex].steps[startTechnology].img,
        levelEvolutions[evoIndex].steps[startTechnology].name,
        levelEvolutions[evoIndex].steps[startTechnology].description,
        levelEvolutions[evoIndex].tooltip,
        row,
        col
    );
    grid[row][col].evo = evoIndex;
    grid[row][col].level = startTechnology;
    grid[row][col].isEmpty = false;
}

/* Tooltip factory */

function getImageHtml(imgref, nameRef, descriptionRef, tooltipImgRef, row, col) {
    tooltipImgRef = `starter_pack/assets/evolutions/${tooltipImgRef}`;
    const uniqueId = `img-${Math.random().toString(36).substr(2, 9)}`;

    setTimeout(() => {
        const img = document.querySelector(`#${uniqueId}-img`);
        if (!img) return;

        // initialize timer holder
        img._tooltipTimer = null;

        const showOverlay = () => {
            img._tooltipTimer = setTimeout(() => {
                // **only proceed if the <img> is still in the document**
                if (!img.isConnected) return;

                const rect = img.getBoundingClientRect();
                const existing = document.querySelector(`#${uniqueId}-overlay`);
                if (existing) existing.remove();

                const overlay = document.createElement('div');
                overlay.id = `${uniqueId}-overlay`;
                overlay.classList.add('tooltip-box-overlay');
                overlay.style.left = `${rect.left + rect.width / 2}px`;
                overlay.style.top = `${rect.bottom + 10}px`;
                overlay.innerHTML = `
                    <div class="tooltip-box"></div>
                    <p class="tooltip-header">${nameRef}</p>
                    <p class="tooltip-description">${descriptionRef}</p>
                    <img src="${tooltipImgRef}" alt="${nameRef}" class="tooltip-img"/>
                `;
                document.body.appendChild(overlay);
            }, 3000);
        };

        const hideOverlay = () => {
            clearTimeout(img._tooltipTimer);
            const existing = document.querySelector(`#${uniqueId}-overlay`);
            if (existing) existing.remove();
        };

        img._showOverlay = showOverlay;
        img._hideOverlay = hideOverlay;
        img.addEventListener('mouseenter', showOverlay);
        img.addEventListener('mouseleave', hideOverlay);
    }, 0);

    // remember the selector to clean it up later
    grid[row][col].tooltip = `#${uniqueId}-img`;

    return `<img id="${uniqueId}-img" class="evo-box-img" src="${imgref}" alt="${nameRef}"/>`;
}

/* Scoring, leaderboard, toasts, modal (unchanged) */

function showToast(message, duration = 1000, textColor = "#ff0000") {
    const toast = document.createElement("div");
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 30px;
        left: 50%;
        transform: translateX(-50%);
        color: ${textColor};
        padding: 12px 16px;
        border-radius: 8px;
        font-size: 14px;
        z-index: 9999;
        opacity: 0;
        transition: opacity 0.5s ease-in-out;
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.style.opacity = "1", 100);
    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => document.body.removeChild(toast), 500);
    }, duration);
}

function calculateTotalScore() {
    return levelEvolutions.reduce((sum, evo) => sum + evo.score, 0);
}

function updateScores() {
    scoreDisplay.textContent = "SCORE: " + calculateTotalScore();
    const scoresContainer = document.querySelector("#scores-container");
    scoresContainer.innerHTML = levelEvolutions.map(evo => `
        <p class="score-item">
          ${evo.name.split(' ').slice(0, -1).join(' ').toUpperCase()}
          * ${evo.points}p = ${evo.score}
        </p>
    `).join('');
}

function handleGameOver() {
    const finalScore = calculateTotalScore();
    const key = 'gameScores';
    const data = JSON.parse(localStorage.getItem(key)) || { easy: [], medium: [], hard: [] };
    data[difficulty].push({ name: playerName, score: finalScore });
    data[difficulty].sort((a, b) => b.score - a.score);
    data[difficulty] = data[difficulty].slice(0, 5);
    localStorage.setItem(key, JSON.stringify(data));
    updateLeaderboard(data);
    showModal();
}

function updateLeaderboard(data) {
    leaderboardContainer.innerHTML = `<u class="leaderboard-title">LEADERBOARD</u>`;
    Object.entries(data).forEach(([lvl, scores]) => {
        leaderboardContainer.innerHTML += `<p class="leaderboard-defficulty-header">${lvl.toUpperCase()}</p>`;
        for (let i = 0; i < 5; i++) {
            const entry = scores[i] || {};
            const name = entry.name || 'xxxxx';
            const score = String(entry.score || 0).padStart(5, '0');
            leaderboardContainer.innerHTML += `<p class="leaderboard-text">${name}: ${score}</p>`;
        }
    });
}

function showModal() {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0;
        width: 100vw; height: 100vh;
        background-color: rgba(0,0,0,0.5);
        display: flex; align-items: center; justify-content: center;
        z-index: 9999;
    `;
    const modal = document.createElement('div');
    modal.className = "game-over-container";
    modal.innerHTML = `
        <p style="font-size:24px; margin:0;">TIME IS OVER!</p>
        <div style="display:flex; flex-direction:column; gap:10px; align-items:center; background:#0D0D0D; padding:20px;">
            <button class="game-over-btns" id="home-btn">Back to Home</button>
            <button class="game-over-btns" id="restart-btn">Restart Game</button>
        </div>
    `;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    document.querySelector('#home-btn').onclick = () => window.location.href = 'index.html';
    document.querySelector('#restart-btn').onclick = () => location.reload();

}
