/**
 * Lưu và tải tiến độ học tập bằng localStorage
 * Hỗ trợ song song 2 môn: Tiếng Anh (english) và Toán Học (math),
 * tương thích ngược với dữ liệu lưu cũ.
 */
window.KidLearn = window.KidLearn || {};

(function () {
  const STORAGE_KEY = "kidjoy_learning_progress_v1";

  function createSubjectProgress() {
    return {
      unlockedLevel: 1,
      levelStars: {},
      lastPlayedLevel: 1
    };
  }

  function createDefaultState() {
    return {
      english: createSubjectProgress(),
      math: createSubjectProgress(),
      lastSubject: "english",
      cardStatus: {}, // { "l1_red": "mastered" | "review", "m1_three": "mastered" }
      totalScore: 0,
      soundEnabled: true,
      mascot: "🦊",
      streakDays: 0,
      lastStudyDate: null,
      unlockedBadges: [],
      speedMode: false,
      updatedAt: new Date().toISOString()
    };
  }

  function normalizeSubject(raw) {
    if (!raw || typeof raw !== "object") return createSubjectProgress();
    return {
      unlockedLevel: Math.max(1, Number(raw.unlockedLevel) || 1),
      levelStars: raw.levelStars && typeof raw.levelStars === "object" ? raw.levelStars : {},
      lastPlayedLevel: Math.max(1, Number(raw.lastPlayedLevel) || 1)
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);

      const state = createDefaultState();
      // Tương thích ngược với bản v1 chỉ có tiếng Anh ở cấp gốc
      if (parsed.english) {
        state.english = normalizeSubject(parsed.english);
      } else if (parsed.levelStars || parsed.unlockedLevel) {
        state.english = normalizeSubject({
          unlockedLevel: parsed.unlockedLevel,
          levelStars: parsed.levelStars,
          lastPlayedLevel: parsed.lastPlayedLevel
        });
      }

      state.math = normalizeSubject(parsed.math);
      state.lastSubject = parsed.lastSubject === "math" ? "math" : "english";
      state.cardStatus = parsed.cardStatus && typeof parsed.cardStatus === "object" ? parsed.cardStatus : {};
      state.totalScore = Number(parsed.totalScore) || 0;
      state.soundEnabled = parsed.soundEnabled !== false;
      state.mascot = typeof parsed.mascot === "string" && parsed.mascot ? parsed.mascot : "🦊";
      state.streakDays = Number(parsed.streakDays) || 0;
      state.lastStudyDate = parsed.lastStudyDate || null;
      state.unlockedBadges = Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [];
      state.speedMode = Boolean(parsed.speedMode);
      state.updatedAt = parsed.updatedAt || new Date().toISOString();
      return state;
    } catch (err) {
      console.warn("Không đọc được localStorage:", err);
      return createDefaultState();
    }
  }

  function save(state) {
    try {
      state.updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.warn("Không lưu được localStorage:", err);
      return false;
    }
  }

  function reset() {
    const fresh = createDefaultState();
    save(fresh);
    return fresh;
  }

  function getSubjectStars(state, subject) {
    const subj = state[subject] || createSubjectProgress();
    return Object.values(subj.levelStars || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  }

  function getTotalStars(state) {
    return getSubjectStars(state, "english") + getSubjectStars(state, "math");
  }

  function getCompletedLevelsCount(state, subject) {
    const subj = state[subject] || createSubjectProgress();
    return Object.values(subj.levelStars || {}).filter((n) => Number(n) > 0).length;
  }

  function getMasteredCount(state, wordIds) {
    if (Array.isArray(wordIds)) {
      return wordIds.filter((id) => state.cardStatus[id] === "mastered").length;
    }
    return Object.values(state.cardStatus || {}).filter((v) => v === "mastered").length;
  }

  window.KidLearn.Storage = {
    load,
    save,
    reset,
    getSubjectStars,
    getTotalStars,
    getCompletedLevelsCount,
    getMasteredCount
  };
})();
