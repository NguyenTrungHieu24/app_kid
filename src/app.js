/**
 * Bộ điều phối chính của ứng dụng KidJoy
 * Quản lý chuyển màn hình cho cả 2 môn Tiếng Anh & Toán Học,
 * bản đồ level, thẻ ghi nhớ, trò chơi và tự động lưu tiến độ.
 */
window.KidLearn = window.KidLearn || {};

(function () {
  const DATA = window.KidLearn.DATA;
  const Storage = window.KidLearn.Storage;
  const Audio = window.KidLearn.Audio;
  const Flashcards = window.KidLearn.Flashcards;
  const Games = window.KidLearn.Games;
  const MathGames = window.KidLearn.MathGames;
  const Rewards = window.KidLearn.Rewards;

  const SUBJECT_META = {
    english: {
      name: "Tiếng Anh",
      mapTitle: "Bản Đồ Tiếng Anh 🇬🇧",
      mapSub: "Vượt từng màn để mở khóa thử thách từ vựng mới!",
      hubListLabel: "Từ vựng trong màn này:",
      flashSpeech: true,
      gameModes: [
        { mode: "listen", cls: "mode-listen", icon: "🎧", title: "Nghe & Chọn", desc: "Nghe từ tiếng Anh rồi chọn hình thật nhanh!", tag: "Dễ thương" },
        { mode: "match", cls: "mode-match", icon: "🧩", title: "Ghép Đôi Thẻ", desc: "Lật thẻ tìm cặp từ tiếng Anh và hình tương ứng.", tag: "Luyện trí nhớ" },
        { mode: "spell", cls: "mode-spell", icon: "🔤", title: "Xếp Chữ", desc: "Chạm các chữ cái để ghép thành từ tiếng Anh đúng.", tag: "Thử thách" }
      ]
    },
    math: {
      name: "Toán Học",
      mapTitle: "Bản Đồ Toán Học 🧮",
      mapSub: "Chinh phục từng level từ tập đếm đến nhân chia!",
      hubListLabel: "Kiến thức trọng tâm trong màn này:",
      flashSpeech: false,
      gameModes: [
        { mode: "quiz", cls: "mode-listen", icon: "🎯", title: "Đếm & Tính Nhanh", desc: "Quan sát hình hoặc phép tính rồi chọn đáp án đúng!", tag: "Phản xạ" },
        { mode: "math-match", cls: "mode-match", icon: "🧩", title: "Ghép Đôi Phép Tính", desc: "Lật thẻ ghép đúng hình/phép tính với kết quả.", tag: "Trí nhớ" },
        { mode: "compare", cls: "mode-spell", icon: "⚖️", title: "So Sánh < = >", desc: "Chọn dấu lớn hơn, nhỏ hơn hoặc bằng thật chính xác.", tag: "Tư duy" }
      ]
    }
  };

  let state = Storage.load();
  let currentSubject = state.lastSubject || "english";
  let currentLevel = DATA[currentSubject][0];
  let lastGameMode = "mix";
  let toastTimer = null;

  const views = {};

  function getLevels(subject = currentSubject) {
    return DATA[subject] || DATA.english;
  }

  function getSubjectState(subject = currentSubject) {
    if (!state[subject]) {
      state[subject] = { unlockedLevel: 1, levelStars: {}, lastPlayedLevel: 1 };
    }
    return state[subject];
  }

  function getAllCards() {
    return [...DATA.english, ...DATA.math].flatMap((lvl) => lvl.words);
  }

  function showView(name) {
    Object.entries(views).forEach(([key, el]) => {
      el.classList.toggle("active", key === name);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  function openModal({ emoji, title, desc, actions }) {
    const backdrop = document.getElementById("modal-backdrop");
    document.getElementById("modal-emoji").textContent = emoji;
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-desc").textContent = desc;
    const actionsEl = document.getElementById("modal-actions");
    actionsEl.innerHTML = "";
    actions.forEach((act) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `btn ${act.cls || "btn-secondary"}`;
      btn.textContent = act.label;
      btn.addEventListener("click", () => {
        backdrop.hidden = true;
        if (act.onClick) act.onClick();
      });
      actionsEl.appendChild(btn);
    });
    backdrop.hidden = false;
  }

  function getRewardContext() {
    return {
      enDone: Storage.getCompletedLevelsCount(state, "english"),
      enTotal: DATA.english.length,
      mathDone: Storage.getCompletedLevelsCount(state, "math"),
      mathTotal: DATA.math.length,
      totalStars: Storage.getTotalStars(state),
      mastered: Storage.getMasteredCount(state),
      streak: state.streakDays || 0
    };
  }

  function checkBadgesAndNotify() {
    const unlocked = Rewards.evaluateBadges(state, getRewardContext());
    if (unlocked.length > 0) {
      Storage.save(state);
      const first = unlocked[0];
      showToast(`🏆 Mở khóa huy hiệu: ${first.emoji} ${first.title}!`);
    }
  }

  function applyMascot() {
    const m = state.mascot || "🦊";
    document.getElementById("topbar-mascot").textContent = m;
    document.getElementById("home-mascot").textContent = m;
    document.getElementById("btn-pick-mascot").textContent = m;
  }

  function updateHeaderStats() {
    const totalWords = getAllCards().length;
    const mastered = Storage.getMasteredCount(state);
    document.getElementById("stat-streak").textContent = state.streakDays || 0;
    document.getElementById("stat-stars").textContent = Storage.getTotalStars(state);
    document.getElementById("stat-mastered").textContent = `${mastered}/${totalWords}`;
    const badgeCountEl = document.getElementById("home-badges-count");
    if (badgeCountEl) {
      badgeCountEl.textContent = `${(state.unlockedBadges || []).length}/${Rewards.BADGES.length}`;
    }

    const soundBtn = document.getElementById("btn-sound");
    soundBtn.textContent = state.soundEnabled ? "🔊" : "🔇";
    soundBtn.classList.toggle("muted", !state.soundEnabled);
    Audio.setEnabled(state.soundEnabled);
    applyMascot();
  }

  function renderHome() {
    updateHeaderStats();

    const enDone = Storage.getCompletedLevelsCount(state, "english");
    const enTotal = DATA.english.length;
    document.getElementById("home-en-progress").style.width = `${Math.round((enDone / enTotal) * 100)}%`;
    document.getElementById("home-en-progress-text").textContent = `Đã hoàn thành ${enDone}/${enTotal} level`;

    const mathDone = Storage.getCompletedLevelsCount(state, "math");
    const mathTotal = DATA.math.length;
    document.getElementById("home-math-progress").style.width = `${Math.round((mathDone / mathTotal) * 100)}%`;
    document.getElementById("home-math-progress-text").textContent = `Đã hoàn thành ${mathDone}/${mathTotal} level`;

    const banner = document.getElementById("continue-banner");
    const mascotMsg = document.getElementById("home-mascot-msg");

    const activeSubj = state.lastSubject || "english";
    const subjState = getSubjectState(activeSubj);
    const subjLevels = getLevels(activeSubj);
    const nextLvlId = Math.min(subjState.unlockedLevel || 1, subjLevels.length);
    const nextLvl = subjLevels.find((l) => l.id === nextLvlId) || subjLevels[0];
    const hasProgress = enDone > 0 || mathDone > 0;

    if (hasProgress) {
      mascotMsg.textContent = `Mừng bé quay lại! Mình chơi tiếp ${SUBJECT_META[activeSubj].name} nhé! 🚀`;
      banner.innerHTML = `
        <button class="btn btn-primary btn-lg" id="btn-continue-level" type="button">
          ▶ Chơi tiếp ${SUBJECT_META[activeSubj].name} • ${nextLvl.level}
        </button>
        <button class="btn btn-secondary" id="btn-home-map" type="button">
          🗺 Xem bản đồ
        </button>
      `;
      document.getElementById("btn-continue-level").addEventListener("click", () => {
        Audio.playClick();
        currentSubject = activeSubj;
        openLevelHub(nextLvl);
      });
      document.getElementById("btn-home-map").addEventListener("click", () => {
        Audio.playClick();
        openLevelMap(activeSubj);
      });
    } else {
      mascotMsg.textContent = "Chào bé! Hôm nay mình học Tiếng Anh hay Toán nhé! 🌟";
      banner.innerHTML = `
        <button class="btn btn-primary btn-lg" id="btn-start-now" type="button">
          🚀 Bắt đầu Level 1 ngay!
        </button>
      `;
      document.getElementById("btn-start-now").addEventListener("click", () => {
        Audio.playClick();
        currentSubject = "english";
        openLevelHub(DATA.english[0]);
      });
    }
  }

  function openLevelMap(subject = currentSubject) {
    currentSubject = subject;
    state.lastSubject = subject;
    Storage.save(state);

    const meta = SUBJECT_META[subject];
    const subjState = getSubjectState(subject);
    const levels = getLevels(subject);

    document.getElementById("levels-title").textContent = meta.mapTitle;
    document.getElementById("levels-sub").textContent = meta.mapSub;

    const grid = document.getElementById("level-grid");
    grid.innerHTML = "";

    levels.forEach((lvl) => {
      const unlocked = lvl.id <= (subjState.unlockedLevel || 1);
      const stars = Number(subjState.levelStars[String(lvl.id)] || 0);
      const mastered = Storage.getMasteredCount(
        state,
        lvl.words.map((w) => w.id)
      );

      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card " + (unlocked ? "unlocked" : "locked");
      if (stars > 0) card.classList.add("completed");
      else if (unlocked && lvl.id === subjState.unlockedLevel) card.classList.add("current");

      const starsHtml = [1, 2, 3]
        .map((i) => `<span style="opacity:${i <= stars ? 1 : 0.22}">⭐</span>`)
        .join("");

      const stateLabel = !unlocked
        ? "🔒 Chưa mở"
        : stars > 0
          ? "✅ Đã qua màn"
          : "▶ Chơi ngay";

      card.innerHTML = `
        <div class="level-top-row">
          <span class="level-chip">${lvl.level}</span>
          <span class="level-stars">${starsHtml}</span>
        </div>
        <div class="level-emoji-row">
          <span>${unlocked ? lvl.badgeEmoji : "🔒"}</span>
        </div>
        <div class="level-name">${lvl.title}</div>
        <div class="level-desc">${lvl.subtitle}</div>
        <div class="level-footer">
          <span>🎴 ${mastered}/${lvl.words.length} thẻ</span>
          <span class="level-badge-state">${stateLabel}</span>
        </div>
      `;

      card.addEventListener("click", () => {
        if (!unlocked) {
          Audio.playWrong();
          showToast(`Hoàn thành Level ${lvl.id - 1} để mở khóa ${lvl.level} nhé! 🔒`);
          return;
        }
        Audio.playClick();
        openLevelHub(lvl);
      });

      grid.appendChild(card);
    });

    showView("levels");
  }

  function openLevelHub(level) {
    currentLevel = level;
    const subjState = getSubjectState(currentSubject);
    subjState.lastPlayedLevel = level.id;
    state.lastSubject = currentSubject;
    Storage.save(state);

    const meta = SUBJECT_META[currentSubject];
    document.getElementById("hub-level-badge").textContent = `${meta.name} • ${level.level}`;
    document.getElementById("hub-level-title").textContent = `${level.badgeEmoji} ${level.title}`;

    const mastered = Storage.getMasteredCount(
      state,
      level.words.map((w) => w.id)
    );
    document.getElementById("hub-flash-status").textContent =
      `${mastered}/${level.words.length} đã thuộc →`;

    const summary = document.getElementById("hub-summary");
    summary.innerHTML = `
      <div>
        <strong>${meta.hubListLabel}</strong>
        <div class="hub-words-preview" style="margin-top:8px">
          ${level.words.map((w) => `<span class="word-chip">${w.emoji} ${w.word}</span>`).join("")}
        </div>
      </div>
    `;

    // Render 3 game mode cards dynamically by subject
    const modeGrid = document.getElementById("game-mode-grid");
    modeGrid.innerHTML = "";
    meta.gameModes.forEach((gm) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `game-mode-card ${gm.cls}`;
      btn.innerHTML = `
        <div class="mode-icon">${gm.icon}</div>
        <h3>${gm.title}</h3>
        <p>${gm.desc}</p>
        <span class="mode-tag">${gm.tag}</span>
      `;
      btn.addEventListener("click", () => {
        Audio.playClick();
        startGame(gm.mode);
      });
      modeGrid.appendChild(btn);
    });

    showView("level-hub");
  }

  function startGame(mode) {
    lastGameMode = mode;
    const speedMode = Boolean(state.speedMode);
    if (currentSubject === "math") {
      Games.cancel();
      MathGames.start({
        level: currentLevel,
        mode,
        speedMode,
        onComplete: handleGameComplete
      });
    } else {
      MathGames.cancel();
      Games.start({
        level: currentLevel,
        mode,
        speedMode,
        onComplete: handleGameComplete
      });
    }
    showView("game");
  }

  function handleGameComplete(result) {
    Audio.playWin();
    const ratio = result.correct / Math.max(result.total, 1);
    const starsEarned = ratio >= 0.85 ? 3 : ratio >= 0.5 ? 2 : 1;

    const subjState = getSubjectState(currentSubject);
    const key = String(currentLevel.id);
    const prevStars = Number(subjState.levelStars[key] || 0);
    subjState.levelStars[key] = Math.max(prevStars, starsEarned);
    state.totalScore = (state.totalScore || 0) + result.score;

    const levels = getLevels(currentSubject);
    const nextId = currentLevel.id + 1;
    const hasNext = nextId <= levels.length;
    if (hasNext && subjState.unlockedLevel < nextId) {
      subjState.unlockedLevel = nextId;
    }
    Rewards.recordStudyToday(state);
    Storage.save(state);
    checkBadgesAndNotify();
    updateHeaderStats();

    const meta = SUBJECT_META[currentSubject];
    document.getElementById("result-title").textContent =
      `Hoàn Thành ${meta.name} ${currentLevel.level}!`;
    document.getElementById("result-sub").textContent =
      starsEarned === 3
        ? "Siêu đỉnh luôn! Bé trả lời xuất sắc!"
        : "Bé giỏi lắm! Chơi thêm để đạt đủ 3 sao nhé!";
    document.getElementById("res-score").textContent = result.score;
    document.getElementById("res-correct").textContent = `${result.correct}/${result.total}`;

    const starsEl = document.getElementById("result-stars");
    starsEl.innerHTML = [1, 2, 3]
      .map((i) => `<span class="${i <= starsEarned ? "" : "star-off"}">⭐</span>`)
      .join("");

    const nextBtn = document.getElementById("btn-result-next");
    nextBtn.textContent = hasNext ? `Qua Level ${nextId} →` : `🎉 Hoàn thành ${meta.name}!`;
    nextBtn.hidden = false;

    spawnConfetti();
    showView("result");
  }

  function spawnConfetti() {
    const layer = document.getElementById("confetti-layer");
    layer.innerHTML = "";
    const icons = ["⭐", "🎉", "✨", "🎈", "🌟", "🎊"];
    for (let i = 0; i < 18; i++) {
      const span = document.createElement("span");
      span.className = "confetti-piece";
      span.textContent = icons[i % icons.length];
      span.style.left = `${Math.random() * 94}%`;
      span.style.animationDelay = `${Math.random() * 0.6}s`;
      layer.appendChild(span);
    }
  }

  function openBadgesView() {
    checkBadgesAndNotify();
    const ctx = getRewardContext();
    const unlockedSet = new Set(state.unlockedBadges || []);

    document.getElementById("badges-sub").textContent =
      `Đã mở khóa ${unlockedSet.size}/${Rewards.BADGES.length} huy hiệu`;

    document.getElementById("badges-summary").innerHTML = `
      <div class="b-stat-card">
        <div class="b-stat-val">🔥 ${ctx.streak}</div>
        <div class="b-stat-lbl">Ngày liên tiếp</div>
      </div>
      <div class="b-stat-card">
        <div class="b-stat-val">⭐ ${ctx.totalStars}</div>
        <div class="b-stat-lbl">Tổng số sao</div>
      </div>
      <div class="b-stat-card">
        <div class="b-stat-val">🎴 ${ctx.mastered}</div>
        <div class="b-stat-lbl">Thẻ đã thuộc</div>
      </div>
    `;

    const grid = document.getElementById("badges-grid");
    grid.innerHTML = "";
    Rewards.BADGES.forEach((b) => {
      const done = unlockedSet.has(b.id);
      const card = document.createElement("div");
      card.className = "badge-card" + (done ? "" : " locked");
      card.innerHTML = `
        <div class="badge-emoji">${b.emoji}</div>
        <h3>${b.title}</h3>
        <p>${b.desc}</p>
        <span class="badge-state">${done ? "✅ Đã đạt" : "🔒 Chưa mở"}</span>
      `;
      grid.appendChild(card);
    });

    showView("badges");
  }

  function openMascotPicker() {
    const backdrop = document.getElementById("modal-backdrop");
    document.getElementById("modal-emoji").textContent = state.mascot || "🦊";
    document.getElementById("modal-title").textContent = "Chọn Bạn Đồng Hành";
    document.getElementById("modal-desc").textContent = "Chọn một linh vật dễ thương để học cùng bé nhé!";

    const actionsEl = document.getElementById("modal-actions");
    actionsEl.innerHTML = "";

    const grid = document.createElement("div");
    grid.className = "mascot-picker-grid";
    grid.style.width = "100%";
    Rewards.MASCOTS.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mascot-option" + (state.mascot === item.emoji ? " active" : "");
      btn.innerHTML = `<span>${item.emoji}</span><span>${item.name}</span>`;
      btn.addEventListener("click", () => {
        state.mascot = item.emoji;
        Storage.save(state);
        applyMascot();
        Audio.playCorrect();
        backdrop.hidden = true;
        showToast(`Xin chào! ${item.emoji} ${item.name} sẽ đồng hành cùng bé!`);
      });
      grid.appendChild(btn);
    });
    actionsEl.appendChild(grid);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "btn btn-nav";
    closeBtn.textContent = "Đóng";
    closeBtn.addEventListener("click", () => {
      backdrop.hidden = true;
    });
    actionsEl.appendChild(closeBtn);

    backdrop.hidden = false;
  }

  function bindEvents() {
    document.getElementById("btn-pick-mascot").addEventListener("click", () => {
      Audio.playClick();
      openMascotPicker();
    });

    document.getElementById("btn-open-badges").addEventListener("click", () => {
      Audio.playClick();
      openBadgesView();
    });

    document.getElementById("btn-badges-back").addEventListener("click", () => {
      Audio.playClick();
      renderHome();
      showView("home");
    });

    const speedToggle = document.getElementById("toggle-speed-mode");
    speedToggle.checked = Boolean(state.speedMode);
    speedToggle.addEventListener("change", () => {
      state.speedMode = speedToggle.checked;
      Storage.save(state);
      Audio.playClick();
      showToast(state.speedMode ? "Đã bật Chế độ Thách Đấu ⏱️" : "Đã tắt đếm giờ");
    });

    document.getElementById("btn-home").addEventListener("click", () => {
      Audio.playClick();
      Games.cancel();
      MathGames.cancel();
      renderHome();
      showView("home");
    });

    document.getElementById("btn-sound").addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      Storage.save(state);
      updateHeaderStats();
      if (state.soundEnabled) Audio.playClick();
      showToast(state.soundEnabled ? "Đã bật âm thanh 🔊" : "Đã tắt âm thanh 🔇");
    });

    document.getElementById("btn-open-english").addEventListener("click", () => {
      Audio.playClick();
      openLevelMap("english");
    });

    document.getElementById("btn-open-math").addEventListener("click", () => {
      Audio.playClick();
      openLevelMap("math");
    });

    document.getElementById("btn-quick-flash").addEventListener("click", () => {
      Audio.playClick();
      Flashcards.open({
        title: "Ôn Tập Toàn Bộ Thẻ",
        subtitle: "50 thẻ Tiếng Anh & Toán Học từ cơ bản đến nâng cao",
        cards: getAllCards(),
        state,
        returnTo: "home",
        speech: true
      });
      showView("flashcards");
    });

    document.getElementById("btn-reset-open").addEventListener("click", () => {
      Audio.playClick();
      openModal({
        emoji: "🔄",
        title: "Đặt lại tiến độ?",
        desc: "Toàn bộ số sao, level đã mở khóa của cả Tiếng Anh & Toán và trạng thái thẻ ghi nhớ sẽ quay về ban đầu.",
        actions: [
          { label: "Giữ lại", cls: "btn-nav" },
          {
            label: "Đặt lại ngay",
            cls: "btn-review",
            onClick: () => {
              state = Storage.reset();
              currentSubject = "english";
              renderHome();
              showToast("Đã đặt lại tiến độ về Level 1!");
            }
          }
        ]
      });
    });

    document.getElementById("btn-levels-back").addEventListener("click", () => {
      Audio.playClick();
      renderHome();
      showView("home");
    });

    document.getElementById("btn-hub-back").addEventListener("click", () => {
      Audio.playClick();
      openLevelMap(currentSubject);
    });

    document.getElementById("btn-start-flashcards").addEventListener("click", () => {
      Audio.playClick();
      const meta = SUBJECT_META[currentSubject];
      Flashcards.open({
        title: `Thẻ Ghi Nhớ • ${meta.name} ${currentLevel.level}`,
        subtitle: currentLevel.title,
        cards: currentLevel.words,
        state,
        returnTo: "hub",
        speech: meta.flashSpeech
      });
      showView("flashcards");
    });

    document.getElementById("btn-flash-back").addEventListener("click", () => {
      Audio.playClick();
      if (Flashcards.getBackTarget() === "home") {
        renderHome();
        showView("home");
      } else {
        openLevelHub(currentLevel);
      }
    });

    document.getElementById("btn-play-mix").addEventListener("click", () => {
      Audio.playClick();
      startGame("mix");
    });

    document.getElementById("btn-game-exit").addEventListener("click", () => {
      Audio.playClick();
      Games.cancel();
      MathGames.cancel();
      openLevelHub(currentLevel);
    });

    document.getElementById("btn-result-replay").addEventListener("click", () => {
      Audio.playClick();
      startGame(lastGameMode);
    });

    document.getElementById("btn-result-next").addEventListener("click", () => {
      Audio.playClick();
      const next = getLevels(currentSubject).find((l) => l.id === currentLevel.id + 1);
      if (next) openLevelHub(next);
      else openLevelMap(currentSubject);
    });

    document.getElementById("btn-result-map").addEventListener("click", () => {
      Audio.playClick();
      openLevelMap(currentSubject);
    });
  }

  function init() {
    views.home = document.getElementById("view-home");
    views.levels = document.getElementById("view-levels");
    views["level-hub"] = document.getElementById("view-level-hub");
    views.flashcards = document.getElementById("view-flashcards");
    views.game = document.getElementById("view-game");
    views.result = document.getElementById("view-result");
    views.badges = document.getElementById("view-badges");

    Flashcards.init({
      onStateChange: () => {
        Rewards.recordStudyToday(state);
        Storage.save(state);
        checkBadgesAndNotify();
        updateHeaderStats();
      }
    });

    bindEvents();
    renderHome();
  }

  window.KidLearn.App = {
    showToast
  };

  document.addEventListener("DOMContentLoaded", init);
})();
