/**
 * Mô-đun 3 Trò Chơi Toán Học vui nhộn:
 * 1. Đếm & Tính Nhanh (quiz)
 * 2. Ghép Đôi Phép Tính (math-match)
 * 3. So Sánh > < = (compare)
 * Hoặc Chơi Tổng Hợp (mix) để qua màn và mở khóa level tiếp theo.
 */
window.KidLearn = window.KidLearn || {};

(function () {
  const Audio = () => window.KidLearn.Audio;

  let session = null;
  let els = {};
  let timerId = null;
  let timerRemaining = 0;
  const ROUND_SECONDS = 15;

  const GOOD_MSGS = [
    "Tính nhanh quá đi! ⭐",
    "Đỉnh quá nhà toán học nhí! 🎉",
    "Chính xác tuyệt đối! 🌟",
    "Bé giỏi toán quá luôn! 👏"
  ];

  const TRY_MSGS = [
    "Gần đúng rồi, đếm lại chút nhé! 💪",
    "Không sao đâu, thử lại nha! 🦊",
    "Cố lên nào, bé làm được mà! ✨"
  ];

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function cacheElements() {
    els.progressBar = document.getElementById("game-progress-bar");
    els.roundLabel = document.getElementById("game-round-label");
    els.scorePill = document.getElementById("game-score-pill");
    els.mascot = document.getElementById("game-mascot");
    els.prompt = document.getElementById("game-prompt");
    els.board = document.getElementById("game-board");
    els.timerWrap = document.getElementById("game-timer-wrap");
    els.timerBar = document.getElementById("game-timer-bar");
    els.timerText = document.getElementById("game-timer-text");
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    if (!session || !session.speedMode || !els.timerWrap) {
      if (els.timerWrap) els.timerWrap.hidden = true;
      return;
    }
    els.timerWrap.hidden = false;
    timerRemaining = ROUND_SECONDS;
    els.timerText.textContent = `${timerRemaining}s`;
    els.timerBar.style.width = "100%";
    els.timerBar.classList.remove("timer-low");

    timerId = setInterval(() => {
      timerRemaining -= 1;
      const pct = Math.max(0, Math.round((timerRemaining / ROUND_SECONDS) * 100));
      els.timerBar.style.width = `${pct}%`;
      els.timerText.textContent = `${Math.max(0, timerRemaining)}s`;
      if (timerRemaining <= 5) els.timerBar.classList.add("timer-low");
      if (timerRemaining <= 0) {
        stopTimer();
        setMascot("⏰", "Hết giờ thưởng tốc độ rồi, nhưng bé cứ trả lời tiếp nhé!");
      }
    }, 1000);
  }

  function speedBonus() {
    return session && session.speedMode && timerRemaining > 0 ? 10 : 0;
  }

  function updateHUD() {
    const total = session.rounds.length;
    const current = Math.min(session.index + 1, total);
    const pct = Math.round((session.index / total) * 100);
    els.progressBar.style.width = `${pct}%`;
    els.roundLabel.textContent = `${current} / ${total}`;
    els.scorePill.textContent = `⭐ ${session.score}`;
  }

  function setMascot(emoji, text) {
    els.mascot.textContent = emoji;
    els.prompt.textContent = text;
  }

  function buildRounds(level, mode) {
    const quizPool = shuffle(level.questions || []);
    const comparePool = shuffle(level.compares || []);
    const pairPool = shuffle(level.words || []);

    if (mode === "quiz") {
      return quizPool.slice(0, 5).map((q) => ({ type: "quiz", question: q }));
    }
    if (mode === "math-match") {
      return [{ type: "math-match", items: pairPool.slice(0, 4) }];
    }
    if (mode === "compare") {
      return comparePool.slice(0, 4).map((c) => ({ type: "compare", item: c }));
    }
    // Tổng hợp (mix): 2 Tính nhanh + 1 Ghép đôi + 2 So sánh
    return [
      { type: "quiz", question: quizPool[0] },
      { type: "quiz", question: quizPool[1 % quizPool.length] },
      { type: "math-match", items: pairPool.slice(0, 4) },
      { type: "compare", item: comparePool[0] },
      { type: "compare", item: comparePool[1 % comparePool.length] }
    ];
  }

  function advanceRound(delayMs = 950) {
    stopTimer();
    setTimeout(() => {
      if (!session) return;
      session.index += 1;
      if (session.index >= session.rounds.length) {
        els.progressBar.style.width = "100%";
        const result = {
          score: session.score,
          correct: session.correct,
          total: session.rounds.length,
          mode: session.mode,
          levelId: session.level.id
        };
        const cb = session.onComplete;
        session = null;
        if (cb) cb(result);
      } else {
        renderCurrentRound();
      }
    }, delayMs);
  }

  function renderQuizRound(round) {
    const q = round.question;
    setMascot("🧮", q.prompt);

    els.board.innerHTML = `
      <div class="math-visual-box">
        <div class="math-visual-text">${q.visual}</div>
      </div>
      <div class="choices-grid" id="math-quiz-choices"></div>
    `;

    const grid = document.getElementById("math-quiz-choices");
    let solved = false;
    let firstTry = true;

    q.choices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-card math-choice";
      btn.innerHTML = `<span class="math-choice-val">${choice}</span>`;
      btn.addEventListener("click", () => {
        if (solved) return;
        if (choice === q.answer) {
          solved = true;
          btn.classList.add("correct");
          Audio().playCorrect();
          session.score += (firstTry ? 20 : 10) + speedBonus();
          if (firstTry) session.correct += 1;
          updateHUD();
          setMascot("🥳", `${pick(GOOD_MSGS)} Đáp án là ${q.answer}`);
          grid.querySelectorAll("button").forEach((b) => (b.disabled = true));
          advanceRound(1000);
        } else {
          firstTry = false;
          btn.classList.add("wrong");
          btn.disabled = true;
          Audio().playWrong();
          setMascot("🤔", pick(TRY_MSGS));
        }
      });
      grid.appendChild(btn);
    });
  }

  function renderMatchRound(round) {
    const pairs = round.items;
    const tiles = shuffle(
      pairs.flatMap((item) => [
        { pairId: item.id, kind: "front", text: item.emoji, sub: item.phonetic },
        { pairId: item.id, kind: "back", text: item.word, sub: item.meaning }
      ])
    );

    setMascot("🧩", "Lật 2 thẻ để ghép đúng Hình / Phép tính và Kết quả!");
    els.board.innerHTML = `<div class="match-grid" id="math-match-grid"></div>`;
    const grid = document.getElementById("math-match-grid");

    let flipped = [];
    let matchedCount = 0;
    let locked = false;

    tiles.forEach((tile) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "match-tile match-tile-math";
      btn.innerHTML = `<span class="tile-back">❓</span>`;

      btn.addEventListener("click", () => {
        if (locked || btn.classList.contains("flipped") || btn.classList.contains("matched")) {
          return;
        }
        Audio().playFlip();
        btn.classList.add("flipped");
        btn.innerHTML = `<span class="match-word">${tile.text}</span><span class="match-sub">${tile.sub}</span>`;

        flipped.push({ btn, tile });
        if (flipped.length === 2) {
          const [first, second] = flipped;
          if (first.tile.pairId === second.tile.pairId && first.tile.kind !== second.tile.kind) {
            first.btn.classList.add("matched");
            second.btn.classList.add("matched");
            flipped = [];
            matchedCount += 1;
            Audio().playCorrect();
            session.score += 15;
            updateHUD();
            setMascot("😄", "Tuyệt quá! Ghép đúng 1 cặp rồi 🎉");

            if (matchedCount === pairs.length) {
              session.correct += 1;
              setMascot("🏆", "Xuất sắc! Bé đã ghép đúng toàn bộ!");
              advanceRound(1000);
            }
          } else {
            locked = true;
            Audio().playWrong();
            setMascot("🙈", "Chưa khớp rồi, bé nhớ vị trí và thử lại nhé!");
            setTimeout(() => {
              [first, second].forEach((item) => {
                item.btn.classList.remove("flipped");
                item.btn.innerHTML = `<span class="tile-back">❓</span>`;
              });
              flipped = [];
              locked = false;
            }, 850);
          }
        }
      });

      grid.appendChild(btn);
    });
  }

  function renderCompareRound(round) {
    const item = round.item;
    setMascot("⚖️", "Chọn dấu thích hợp (<, =, >) điền vào ô trống nhé!");

    els.board.innerHTML = `
      <div class="compare-stage">
        <div class="compare-side">${item.left}</div>
        <div class="compare-box" id="compare-box">?</div>
        <div class="compare-side">${item.right}</div>
      </div>
      <div class="compare-actions" id="compare-actions">
        <button class="btn compare-btn cmp-lt" data-op="<" type="button">&lt;</button>
        <button class="btn compare-btn cmp-eq" data-op="=" type="button">=</button>
        <button class="btn compare-btn cmp-gt" data-op=">" type="button">&gt;</button>
      </div>
      <div class="compare-legend">
        <span><b>&lt;</b> Nhỏ hơn</span>
        <span><b>=</b> Bằng nhau</span>
        <span><b>&gt;</b> Lớn hơn</span>
      </div>
    `;

    const box = document.getElementById("compare-box");
    const actions = document.getElementById("compare-actions");
    let solved = false;
    let firstTry = true;

    actions.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (solved) return;
        const op = btn.dataset.op;
        if (op === item.answer) {
          solved = true;
          box.textContent = op;
          box.classList.add("correct");
          btn.classList.add("correct");
          Audio().playCorrect();
          session.score += (firstTry ? 20 : 10) + speedBonus();
          if (firstTry) session.correct += 1;
          updateHUD();
          setMascot("🌟", `${pick(GOOD_MSGS)} ${item.left} ${op} ${item.right}`);
          actions.querySelectorAll("button").forEach((b) => (b.disabled = true));
          advanceRound(1000);
        } else {
          firstTry = false;
          btn.classList.add("wrong");
          btn.disabled = true;
          Audio().playWrong();
          setMascot("🤔", pick(TRY_MSGS));
        }
      });
    });
  }

  function renderCurrentRound() {
    updateHUD();
    const round = session.rounds[session.index];
    if (round.type === "quiz") {
      renderQuizRound(round);
      startTimer();
    } else if (round.type === "math-match") {
      stopTimer();
      if (els.timerWrap) els.timerWrap.hidden = true;
      renderMatchRound(round);
    } else if (round.type === "compare") {
      renderCompareRound(round);
      startTimer();
    }
  }

  function start({ level, mode, speedMode = false, onComplete }) {
    if (!els.board) cacheElements();
    session = {
      level,
      mode,
      speedMode,
      onComplete,
      rounds: buildRounds(level, mode),
      index: 0,
      score: 0,
      correct: 0
    };
    renderCurrentRound();
  }

  function cancel() {
    stopTimer();
    if (els.timerWrap) els.timerWrap.hidden = true;
    session = null;
  }

  window.KidLearn.MathGames = {
    start,
    cancel
  };
})();
