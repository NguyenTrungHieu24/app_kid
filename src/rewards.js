/**
 * Mô-đun Phần Thưởng: Chuỗi ngày học (Streak), Huy hiệu (Badges) & Linh vật đồng hành
 */
window.KidLearn = window.KidLearn || {};

(function () {
  const MASCOTS = [
    { emoji: "🦊", name: "Cáo Nhỏ" },
    { emoji: "🐼", name: "Gấu Trúc" },
    { emoji: "🐱", name: "Mèo Mun" },
    { emoji: "🐰", name: "Thỏ Bông" },
    { emoji: "🦉", name: "Cú Thông Thái" },
    { emoji: "🦁", name: "Sư Tử Dũng Cảm" }
  ];

  const BADGES = [
    {
      id: "first_win",
      emoji: "🌟",
      title: "Khởi Đầu Vui",
      desc: "Hoàn thành level đầu tiên",
      check: (ctx) => ctx.enDone + ctx.mathDone >= 1
    },
    {
      id: "card_starter",
      emoji: "🎴",
      title: "Mọt Thẻ Nhí",
      desc: "Đánh dấu thuộc ít nhất 5 thẻ ghi nhớ",
      check: (ctx) => ctx.mastered >= 5
    },
    {
      id: "card_master",
      emoji: "🧠",
      title: "Trí Nhớ Siêu Đẳng",
      desc: "Thuộc ít nhất 20 thẻ ghi nhớ",
      check: (ctx) => ctx.mastered >= 20
    },
    {
      id: "star_collector",
      emoji: "⭐",
      title: "Sưu Tầm Sao",
      desc: "Đạt tổng cộng 15 sao trở lên",
      check: (ctx) => ctx.totalStars >= 15
    },
    {
      id: "en_star",
      emoji: "🇬🇧",
      title: "Ngôi Sao Tiếng Anh",
      desc: "Hoàn thành đủ 5 level Tiếng Anh",
      check: (ctx) => ctx.enDone >= ctx.enTotal
    },
    {
      id: "math_star",
      emoji: "🧮",
      title: "Thần Đồng Toán",
      desc: "Hoàn thành đủ 5 level Toán Học",
      check: (ctx) => ctx.mathDone >= ctx.mathTotal
    },
    {
      id: "streak_3",
      emoji: "🔥",
      title: "Chăm Chỉ 3 Ngày",
      desc: "Học liên tiếp 3 ngày",
      check: (ctx) => ctx.streak >= 3
    },
    {
      id: "champion",
      emoji: "👑",
      title: "Nhà Vô Địch KidJoy",
      desc: "Hoàn thành toàn bộ 10 level!",
      check: (ctx) => ctx.enDone >= ctx.enTotal && ctx.mathDone >= ctx.mathTotal
    }
  ];

  function getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getYesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function recordStudyToday(state) {
    const today = getTodayKey();
    if (state.lastStudyDate === today) {
      return state.streakDays || 1;
    }
    if (state.lastStudyDate === getYesterdayKey()) {
      state.streakDays = (Number(state.streakDays) || 0) + 1;
    } else {
      state.streakDays = 1;
    }
    state.lastStudyDate = today;
    return state.streakDays;
  }

  function evaluateBadges(state, ctx) {
    if (!Array.isArray(state.unlockedBadges)) {
      state.unlockedBadges = [];
    }
    const newlyUnlocked = [];
    BADGES.forEach((badge) => {
      const already = state.unlockedBadges.includes(badge.id);
      if (!already && badge.check(ctx)) {
        state.unlockedBadges.push(badge.id);
        newlyUnlocked.push(badge);
      }
    });
    return newlyUnlocked;
  }

  window.KidLearn.Rewards = {
    MASCOTS,
    BADGES,
    recordStudyToday,
    evaluateBadges
  };
})();
