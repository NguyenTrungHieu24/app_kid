/**
 * Mô-đun Thẻ Ghi Nhớ (Flashcards) 3D lật mặt
 * Hỗ trợ lọc theo trạng thái (Tất cả / Cần ôn lại / Đã thuộc) và tự động lưu tiến độ.
 */
window.KidLearn = window.KidLearn || {};

(function () {
  const Audio = () => window.KidLearn.Audio;
  const Storage = () => window.KidLearn.Storage;

  let allCards = [];
  let filteredCards = [];
  let currentFilter = "all";
  let currentIndex = 0;
  let isFlipped = false;
  let stateRef = null;
  let onStateChange = null;
  let backTarget = "hub";
  let allowSpeech = true;

  const els = {};

  function cacheElements() {
    els.title = document.getElementById("flash-title");
    els.subtitle = document.getElementById("flash-subtitle");
    els.filters = document.getElementById("flash-filters");
    els.counter = document.getElementById("flash-counter");
    els.progressBar = document.getElementById("flash-progress-bar");
    els.masteredBadge = document.getElementById("flash-mastered-badge");
    els.stage = document.getElementById("flash-stage");
    els.card = document.getElementById("flashcard");
    els.controls = document.getElementById("flash-controls");
    els.empty = document.getElementById("flash-empty");
    els.emptyTitle = document.getElementById("flash-empty-title");
    els.emptyDesc = document.getElementById("flash-empty-desc");

    els.statusFront = document.getElementById("fc-status-front");
    els.emoji = document.getElementById("fc-emoji");
    els.word = document.getElementById("fc-word");
    els.phonetic = document.getElementById("fc-phonetic");
    els.meaning = document.getElementById("fc-meaning");
    els.exampleEn = document.getElementById("fc-example-en");
    els.exampleVi = document.getElementById("fc-example-vi");

    els.btnSpeakFront = document.getElementById("btn-fc-speak-front");
    els.btnSpeakBack = document.getElementById("btn-fc-speak-back");
    els.btnPrev = document.getElementById("btn-fc-prev");
    els.btnNext = document.getElementById("btn-fc-next");
    els.btnReview = document.getElementById("btn-fc-review");
    els.btnMaster = document.getElementById("btn-fc-master");
    els.btnShowAll = document.getElementById("btn-flash-show-all");
  }

  function applyFilter(filter) {
    currentFilter = filter;
    els.filters.querySelectorAll(".chip-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === filter);
    });

    if (filter === "mastered") {
      filteredCards = allCards.filter((c) => stateRef.cardStatus[c.id] === "mastered");
    } else if (filter === "review") {
      filteredCards = allCards.filter((c) => stateRef.cardStatus[c.id] !== "mastered");
    } else {
      filteredCards = allCards.slice();
    }

    currentIndex = 0;
    isFlipped = false;
    renderCard();
  }

  function renderCard() {
    const masteredCount = allCards.filter((c) => stateRef.cardStatus[c.id] === "mastered").length;
    els.masteredBadge.textContent = `✅ ${masteredCount}/${allCards.length}`;

    if (filteredCards.length === 0) {
      els.stage.hidden = true;
      els.controls.hidden = true;
      els.empty.hidden = false;
      els.counter.textContent = "0 / 0";
      els.progressBar.style.width = "0%";
      if (currentFilter === "review") {
        els.emptyTitle.textContent = "Xuất sắc! Bé đã thuộc hết!";
        els.emptyDesc.textContent = "Không còn thẻ nào cần ôn lại trong bộ này.";
      } else {
        els.emptyTitle.textContent = "Chưa có thẻ đã thuộc";
        els.emptyDesc.textContent = "Hãy lật thẻ và bấm \"Đã thuộc!\" để lưu lại nhé.";
      }
      return;
    }

    els.stage.hidden = false;
    els.controls.hidden = false;
    els.empty.hidden = true;

    if (currentIndex >= filteredCards.length) currentIndex = 0;
    if (currentIndex < 0) currentIndex = filteredCards.length - 1;

    const card = filteredCards[currentIndex];
    const status = stateRef.cardStatus[card.id];
    const cardIsEnglish = allowSpeech && card.id && card.id.startsWith("l");

    els.card.classList.toggle("flipped", isFlipped);
    els.emoji.textContent = card.emoji;
    els.word.textContent = card.word;
    els.phonetic.textContent = card.phonetic;
    els.meaning.textContent = card.meaning;
    els.exampleEn.textContent = card.exampleEn;
    els.exampleVi.textContent = card.exampleVi;
    els.btnSpeakFront.hidden = !cardIsEnglish;
    els.btnSpeakBack.hidden = !cardIsEnglish;

    els.statusFront.className = "card-status-pill";
    if (status === "mastered") {
      els.statusFront.textContent = "✅ Đã thuộc";
      els.statusFront.classList.add("is-mastered");
    } else if (status === "review") {
      els.statusFront.textContent = "🤔 Cần ôn lại";
      els.statusFront.classList.add("is-review");
    } else {
      els.statusFront.textContent = "✨ Mới học";
    }

    els.counter.textContent = `${currentIndex + 1} / ${filteredCards.length}`;
    const pct = Math.round(((currentIndex + 1) / filteredCards.length) * 100);
    els.progressBar.style.width = `${pct}%`;
  }

  function flipCard() {
    isFlipped = !isFlipped;
    els.card.classList.toggle("flipped", isFlipped);
    Audio().playFlip();
  }

  function markCard(status) {
    if (!filteredCards.length) return;
    const card = filteredCards[currentIndex];
    stateRef.cardStatus[card.id] = status;
    Storage().save(stateRef);
    if (onStateChange) onStateChange();

    if (status === "mastered") {
      Audio().playCorrect();
      window.KidLearn.App.showToast(`Tuyệt vời! Bé đã thuộc "${card.word}" ⭐`);
    } else {
      Audio().playClick();
      window.KidLearn.App.showToast(`Đã đưa "${card.word}" vào mục Cần ôn lại!`);
    }

    // Cập nhật lại danh sách khi đang ở bộ lọc
    if (currentFilter !== "all") {
      filteredCards = filteredCards.filter((c) => {
        if (currentFilter === "review") return stateRef.cardStatus[c.id] !== "mastered";
        if (currentFilter === "mastered") return stateRef.cardStatus[c.id] === "mastered";
        return true;
      });
      if (currentIndex >= filteredCards.length) currentIndex = 0;
    } else {
      currentIndex = (currentIndex + 1) % filteredCards.length;
    }

    isFlipped = false;
    renderCard();
  }

  function init(callbacks) {
    cacheElements();
    onStateChange = callbacks && callbacks.onStateChange;

    els.card.addEventListener("click", flipCard);
    els.card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        flipCard();
      }
    });

    els.btnSpeakFront.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!filteredCards.length) return;
      Audio().speak(filteredCards[currentIndex].word);
    });

    els.btnSpeakBack.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!filteredCards.length) return;
      Audio().speak(filteredCards[currentIndex].exampleEn, 0.9);
    });

    els.btnPrev.addEventListener("click", () => {
      Audio().playClick();
      currentIndex -= 1;
      isFlipped = false;
      renderCard();
    });

    els.btnNext.addEventListener("click", () => {
      Audio().playClick();
      currentIndex += 1;
      isFlipped = false;
      renderCard();
    });

    els.btnReview.addEventListener("click", () => markCard("review"));
    els.btnMaster.addEventListener("click", () => markCard("mastered"));

    els.filters.querySelectorAll(".chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio().playClick();
        applyFilter(btn.dataset.filter);
      });
    });

    els.btnShowAll.addEventListener("click", () => {
      Audio().playClick();
      applyFilter("all");
    });
  }

  function open({ title, subtitle, cards, state, returnTo, speech = true }) {
    allCards = cards.slice();
    stateRef = state;
    backTarget = returnTo || "hub";
    allowSpeech = speech;
    els.title.textContent = title;
    els.subtitle.textContent = subtitle || "Chạm vào thẻ để lật xem nghĩa nhé!";
    applyFilter("all");
  }

  function getBackTarget() {
    return backTarget;
  }

  window.KidLearn.Flashcards = {
    init,
    open,
    getBackTarget
  };
})();
