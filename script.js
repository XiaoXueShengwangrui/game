const difficulties = {
  easy: { label: "简单模式", spawnInterval: 2000 },
  medium: { label: "中等模式", spawnInterval: 1500 },
  hard: { label: "困难模式", spawnInterval: 1000 }
};

const startScreen = document.getElementById("start-screen");
const endScreen = document.getElementById("end-screen");
const orientationWarning = document.getElementById("orientation-warning");
const finalScore = document.getElementById("final-score");
const board = document.getElementById("board");
const holes = Array.from(board.querySelectorAll(".hole"));
const scoreDisplay = document.getElementById("score-display");
const timerDisplay = document.getElementById("timer-display");
const difficultyDisplay = document.getElementById("difficulty-display");
const startButton = document.getElementById("start-button");
const restartButton = document.getElementById("restart-button");
const shareHintButton = document.getElementById("share-hint");
const difficultyButtons = Array.from(document.querySelectorAll(".difficulty-button"));

let currentDifficulty = "easy";
let score = 0;
let countdown = 30;
let isPlaying = false;
let activeHole = null;
let spawnTimer = null;
let hideTimer = null;
let timerInterval = null;
let lastPointerId = null;
let scoreBumpTimer = null;

const isPortraitQuery = window.matchMedia("(orientation: portrait)");

const setDifficulty = (key) => {
  if (!difficulties[key]) {
    return;
  }
  currentDifficulty = key;
  difficultyDisplay.textContent = difficulties[key].label;
  difficultyButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.difficulty === key);
  });
};

const resetBoard = () => {
  if (activeHole) {
    activeHole.classList.remove("active", "hit");
    activeHole = null;
  }
  clearTimeout(spawnTimer);
  clearTimeout(hideTimer);
};

const updateScore = () => {
  scoreDisplay.textContent = `得分：${score}`;
};

const updateTimer = () => {
  timerDisplay.textContent = `剩余时间：${countdown}s`;
};

const showMole = () => {
  if (!isPlaying) {
    return;
  }
  const availableHoles = holes.filter((hole) => hole !== activeHole);
  const hole = availableHoles[Math.floor(Math.random() * availableHoles.length)];
  if (activeHole) {
    activeHole.classList.remove("active");
  }
  activeHole = hole;
  hole.classList.add("active");

  const appearDuration = Math.max(450, difficulties[currentDifficulty].spawnInterval * 0.65);
  hideTimer = window.setTimeout(() => {
    if (activeHole === hole) {
      hole.classList.remove("active");
      activeHole = null;
    }
  }, appearDuration);

  spawnTimer = window.setTimeout(showMole, difficulties[currentDifficulty].spawnInterval);
};

const startTimer = () => {
  clearInterval(timerInterval);
  timerInterval = window.setInterval(() => {
    countdown -= 1;
    updateTimer();
    if (countdown <= 0) {
      endGame();
    }
  }, 1000);
};

const startGame = () => {
  isPlaying = true;
  score = 0;
  countdown = 30;
  updateScore();
  updateTimer();
  scoreDisplay.classList.remove("bump");
  if (scoreBumpTimer) {
    window.clearTimeout(scoreBumpTimer);
    scoreBumpTimer = null;
  }
  resetBoard();
  startScreen.hidden = true;
  endScreen.hidden = true;
  requestAnimationFrame(() => showMole());
  startTimer();
};

const endGame = () => {
  if (!isPlaying) {
    return;
  }
  isPlaying = false;
  clearInterval(timerInterval);
  resetBoard();
  scoreDisplay.classList.remove("bump");
  if (scoreBumpTimer) {
    window.clearTimeout(scoreBumpTimer);
    scoreBumpTimer = null;
  }
  finalScore.textContent = `本次得分：${score}`;
  endScreen.hidden = false;
};

const triggerScoreBump = () => {
  scoreDisplay.classList.remove("bump");
  // Force reflow so animation can restart each time.
  void scoreDisplay.offsetWidth;
  scoreDisplay.classList.add("bump");
  if (scoreBumpTimer) {
    window.clearTimeout(scoreBumpTimer);
  }
  scoreBumpTimer = window.setTimeout(() => {
    scoreDisplay.classList.remove("bump");
    scoreBumpTimer = null;
  }, 420);
};

const handleStrike = (event) => {
  if (!isPlaying) {
    return;
  }
  event.preventDefault();
  const { currentTarget, pointerId } = event;
  if (pointerId && pointerId === lastPointerId) {
    return;
  }
  lastPointerId = pointerId ?? null;
  if (currentTarget === activeHole && currentTarget.classList.contains("active")) {
    score += 1;
    updateScore();
    triggerScoreBump();
    currentTarget.classList.add("hit");
    window.setTimeout(() => currentTarget.classList.remove("hit"), 360);
    currentTarget.classList.remove("active");
    activeHole = null;
  }
};

const handleDifficultySelection = (event) => {
  const { dataset } = event.currentTarget;
  setDifficulty(dataset.difficulty);
};

const updateOrientationWarning = () => {
  const isPortrait = isPortraitQuery.matches || window.innerHeight >= window.innerWidth;
  orientationWarning.classList.toggle("show", !isPortrait);
};

const initAntiGestureGuards = () => {
  document.addEventListener(
    "touchend",
    (event) => {
      const now = Date.now();
      if (event.touches.length > 0) {
        return;
      }
      if (!document.body.dataset.lastTouchEnd) {
        document.body.dataset.lastTouchEnd = String(now);
        return;
      }
      const last = Number(document.body.dataset.lastTouchEnd);
      document.body.dataset.lastTouchEnd = String(now);
      if (now - last < 320) {
        event.preventDefault();
      }
    },
    { passive: false }
  );

  document.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length > 1) {
        event.preventDefault();
      }
    },
    { passive: false }
  );

  document.addEventListener(
    "gesturestart",
    (event) => {
      event.preventDefault();
    },
    { passive: false }
  );

  document.addEventListener("contextmenu", (event) => event.preventDefault());
};

const initShareHint = () => {
  shareHintButton.addEventListener("click", () => {
    const shareText = "打地鼠大作战 - 点击链接即可挑战高分：";
    if (navigator.share) {
      navigator
        .share({
          title: "打地鼠大作战",
          text: shareText,
          url: window.location.href
        })
        .catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard
        .writeText(`${shareText}\n${window.location.href}`)
        .then(() => alert("链接已复制，快去微信粘贴分享给好友吧！"))
        .catch(() => alert("复制失败，请手动复制浏览器地址栏的链接。"));
    } else {
      alert("请复制浏览器地址栏的链接后，在微信中分享给好友。");
    }
  });
};

const initGame = () => {
  updateOrientationWarning();
  setDifficulty(currentDifficulty);
  holes.forEach((hole) => {
    hole.addEventListener("pointerdown", handleStrike, { passive: false });
    hole.addEventListener("pointerup", () => {
      lastPointerId = null;
    });
    hole.addEventListener("pointercancel", () => {
      lastPointerId = null;
    });
  });
  startButton.addEventListener("click", startGame);
  restartButton.addEventListener("click", startGame);
  difficultyButtons.forEach((btn) => btn.addEventListener("click", handleDifficultySelection));

  const applyOrientationWatcher = () => {
    if (typeof isPortraitQuery.addEventListener === "function") {
      isPortraitQuery.addEventListener("change", updateOrientationWarning);
    } else if (typeof isPortraitQuery.addListener === "function") {
      isPortraitQuery.addListener(updateOrientationWarning);
    }
  };
  applyOrientationWatcher();
  window.addEventListener("resize", updateOrientationWarning);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && isPlaying) {
      endGame();
    }
  });
  initAntiGestureGuards();
  initShareHint();
};

document.addEventListener("DOMContentLoaded", initGame);
