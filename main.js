const playerNameInput = document.querySelector("input");
const difficultySelect = document.querySelector("select");
const playButton = document.querySelector("button");

if (playButton && playerNameInput && difficultySelect) {
    
    playButton.addEventListener("click", startGame);
}

function startGame() {

    const playerName = playerNameInput.value || "PLAYER 1";
    const difficulty = difficultySelect.value;
    const gamePageUrl = `game-page.html?name=${encodeURIComponent(playerName)}&difficulty=${difficulty}`;

    window.location.href = gamePageUrl;

}

