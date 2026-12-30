/**
 * Mô-đun 3 Trò Chơi Tiếng Anh vui nhộn:
 * 1. Nghe & Chọn (listen)
 * 2. Ghép Đôi Thẻ (match)
 * 3. Xếp Chữ (spell)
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
    "Giỏi quá đi! ⭐",
    "Đỉnh quá bé ơi! 🎉",
    "Chính xác rồi! 🌟",
    "Tuyệt vời luôn! 👏"
  ];

  const TRY_MSGS = [
    "Suýt đúng rồi, thử lại nhé! 💪",
    "Không sao đâu, bé nghe lại nha! 🦊",
    "Cố lên nào, sắp đúng rồi! ✨"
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

  function buildRounds(words, mode) {
    const pool = shuffle(words);
    if (mode === "listen") {
      return pool.slice(0, 5).map((word) => ({ type: "listen", word }));
    }
    if (mode === "match") {
      return [{ type: "match", words: pool.slice(0, 4) }];
    }
    if (mode === "spell") {
      return pool.slice(0, 4).map((word) => ({ type: "spell", word }));
    }
    // Chế độ tổng hợp (mix): 2 Nghe & Chọn + 1 Ghép Đôi + 2 Xếp Chữ
    return [
      { type: "listen", word: pool[0] },
      { type: "listen", word: pool[1] },
      { type: "match", words: pool.slice(0, 4) },
      { type: "spell", word: pool[2] },
      { type: "spell", word: pool[3 % pool.length] }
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

  function renderListenRound(round) {
    const target = round.word;
    const distractors = shuffle(
      session.level.words.filter((w) => w.id !== target.id)
    ).slice(0, 3);
    const options = shuffle([target, ...distractors]);

    setMascot("🦊", "Bấm loa để nghe rồi chọn hình đúng nhé!");

    els.board.innerHTML = `
      <div class="listen-center">
        <button class="big-audio-btn" id="btn-listen-play" type="button" aria-label="Nghe từ tiếng Anh">
          🔊
        </button>
        <div class="listen-hint">Chạm vào loa để nghe lại</div>
      </div>
      <div class="choices-grid" id="listen-choices"></div>
    `;

    const playBtn = document.getElementById("btn-listen-play");
    playBtn.addEventListener("click", () => Audio().speak(target.word));

    const grid = document.getElementById("listen-choices");
    let solved = false;
    let firstTry = true;

    options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-card";
      btn.innerHTML = `
        <span class="choice-emoji">${opt.emoji}</span>
        <span class="choice-vi">${opt.meaning}</span>
        <span class="choice-en">${opt.word}</span>
      `;
      btn.addEventListener("click", () => {
        if (solved) return;
        if (opt.id === target.id) {
          solved = true;
          btn.classList.add("correct");
          Audio().playCorrect();
          session.score += (firstTry ? 20 : 10) + speedBonus();
          if (firstTry) session.correct += 1;
          updateHUD();
          setMascot("🥳", `${pick(GOOD_MSGS)} (${target.word} = ${target.meaning})`);
          grid.querySelectorAll("button").forEach((b) => (b.disabled = true));
          advanceRound(1050);
        } else {
          firstTry = false;
          btn.classList.add("wrong");
          btn.disabled = true;
          Audio().playWrong();
          setMascot("🤔", pick(TRY_MSGS));
          setTimeout(() => Audio().speak(target.word), 450);
        }
      });
      grid.appendChild(btn);
    });

    setTimeout(() => Audio().speak(target.word), 250);
  }

  function renderMatchRound(round) {
    const pairs = round.words;
    const tiles = shuffle(
      pairs.flatMap((w) => [
        { pairId: w.id, kind: "word", word: w.word },
        { pairId: w.id, kind: "emoji", emoji: w.emoji, meaning: w.meaning, word: w.word }
      ])
    );

    setMascot("🧩", "Lật 2 thẻ để tìm cặp Từ Tiếng Anh và Hình đúng!");

    els.board.innerHTML = `<div class="match-grid" id="match-grid"></div>`;
    const grid = document.getElementById("match-grid");

    let flipped = [];
    let matchedCount = 0;
    let locked = false;

    tiles.forEach((tile) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "match-tile";
      btn.innerHTML = `<span class="tile-back">❓</span>`;

      btn.addEventListener("click", () => {
        if (locked || btn.classList.contains("flipped") || btn.classList.contains("matched")) {
          return;
        }
        Audio().playFlip();
        btn.classList.add("flipped");
        if (tile.kind === "word") {
          btn.innerHTML = `<span class="match-word">${tile.word}</span>`;
          Audio().speak(tile.word);
        } else {
          btn.innerHTML = `<span class="match-emoji">${tile.emoji}</span><span class="match-sub">${tile.meaning}</span>`;
        }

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
            setMascot("😄", `Ghép đúng rồi! "${first.tile.word}" 🎉`);

            if (matchedCount === pairs.length) {
              session.correct += 1;
              setMascot("🏆", "Xuất sắc! Bé ghép đúng hết các cặp thẻ!");
              advanceRound(1000);
            }
          } else {
            locked = true;
            Audio().playWrong();
            setMascot("🙈", "Chưa khớp rồi, nhớ vị trí và thử lại nhé!");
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

  function renderSpellRound(round) {
    const target = round.word;
    const letters = target.word.toUpperCase().split("");
    const bankLetters = shuffle(
      letters.map((ch, idx) => ({ ch, idx, used: false }))
    );
    const chosen = [];
    let firstTry = true;
    let solved = false;

    setMascot("🔤", "Chạm các chữ cái bên dưới để xếp thành từ đúng nhé!");

    els.board.innerHTML = `
      <div class="spell-wrap">
        <div class="spell-clue">
          <div class="spell-emoji">${target.emoji}</div>
          <div class="spell-meaning">${target.meaning}</div>
          <button class="btn btn-speak" id="btn-spell-speak" type="button">🔊 Nghe từ</button>
        </div>
        <div class="spell-slots" id="spell-slots"></div>
        <div class="spell-bank" id="spell-bank"></div>
        <div class="spell-actions">
          <button class="btn btn-nav" id="btn-spell-clear" type="button">↺ Xóa làm lại</button>
          <button class="btn btn-review" id="btn-spell-hint" type="button">💡 Gợi ý</button>
        </div>
      </div>
    `;

    const slotsEl = document.getElementById("spell-slots");
    const bankEl = document.getElementById("spell-bank");

    document.getElementById("btn-spell-speak").addEventListener("click", () => {
      Audio().speak(target.word);
    });

    function renderSpellState(statusClass = "") {
      slotsEl.innerHTML = "";
      for (let i = 0; i < letters.length; i++) {
        const slot = document.createElement("button");
        slot.type = "button";
        slot.className = "spell-slot";
        if (chosen[i]) {
          slot.textContent = chosen[i].ch;
          slot.classList.add("filled");
          if (statusClass) slot.classList.add(statusClass);
          slot.addEventListener("click", () => {
            if (solved) return;
            chosen[i].used = false;
            chosen.splice(i, 1);
            Audio().playClick();
            renderSpellState();
          });
        }
        slotsEl.appendChild(slot);
      }

      bankEl.innerHTML = "";
      bankLetters.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tile-letter";
        btn.textContent = item.ch;
        btn.disabled = item.used || solved;
        btn.addEventListener("click", () => {
          if (solved || item.used) return;
          Audio().playClick();
          item.used = true;
          chosen.push(item);
          renderSpellState();

          if (chosen.length === letters.length) {
            const guess = chosen.map((c) => c.ch).join("");
            if (guess === letters.join("")) {
              solved = true;
              renderSpellState("correct");
              Audio().playCorrect();
              Audio().speak(target.word);
              session.score += (firstTry ? 25 : 15) + speedBonus();
              if (firstTry) session.correct += 1;
              updateHUD();
              setMascot("🌟", `${pick(GOOD_MSGS)} ${target.word}!`);
              advanceRound(1100);
            } else {
              firstTry = false;
              renderSpellState("wrong");
              Audio().playWrong();
              setMascot("🤔", "Chữ xếp chưa đúng rồi, bé thử đổi lại nha!");
              setTimeout(() => {
                chosen.forEach((c) => (c.used = false));
                chosen.length = 0;
                renderSpellState();
              }, 700);
            }
          }
        });
        bankEl.appendChild(btn);
      });
    }

    document.getElementById("btn-spell-clear").addEventListener("click", () => {
      if (solved) return;
      Audio().playClick();
      chosen.forEach((c) => (c.used = false));
      chosen.length = 0;
      renderSpellState();
    });

    document.getElementById("btn-spell-hint").addEventListener("click", () => {
      if (solved) return;
      const nextIndex = chosen.length;
      const neededChar = letters[nextIndex];
      const matchItem = bankLetters.find((b) => !b.used && b.ch === neededChar);
      if (matchItem) {
        firstTry = false;
        matchItem.used = true;
        chosen.push(matchItem);
        Audio().playFlip();
        setMascot("💡", `Gợi ý nè: chữ tiếp theo là "${neededChar}"!`);
        renderSpellState();
        if (chosen.length === letters.length) {
          const guess = chosen.map((c) => c.ch).join("");
          if (guess === letters.join("")) {
            solved = true;
            renderSpellState("correct");
            Audio().playCorrect();
            Audio().speak(target.word);
            session.score += 10;
            updateHUD();
            advanceRound(1050);
          }
        }
      }
    });

    renderSpellState();
    setTimeout(() => Audio().speak(target.word), 250);
  }

  function renderCurrentRound() {
    updateHUD();
    const round = session.rounds[session.index];
    if (round.type === "listen") {
      renderListenRound(round);
      startTimer();
    } else if (round.type === "match") {
      stopTimer();
      if (els.timerWrap) els.timerWrap.hidden = true;
      renderMatchRound(round);
    } else if (round.type === "spell") {
      renderSpellRound(round);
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
      rounds: buildRounds(level.words, mode),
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

  window.KidLearn.Games = {
    start,
    cancel
  };
})();
