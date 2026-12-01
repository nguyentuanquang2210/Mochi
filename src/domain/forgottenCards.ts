import type { ForgottenCardStats, ForgottenLevel, FsrsState, Rating } from './types';

export interface MinimalReviewLog {
  rating: Rating | string;
  reviewedAt: number;
}

export const FORGOTTEN_GRADUATION_STREAK = 3;

/**
 * Đánh giá xem một thẻ có thuộc nhóm "Từ hay quên" hay không dựa trên:
 * - Lịch sử lapses / số lần đánh giá 'again' hoặc 'hard'
 * - Trạng thái 'relearning' hoặc độ khó FSRS cao
 * - Cơ chế tự động tốt nghiệp: nếu kể từ lần quên/chật vật cuối cùng,
 *   người học đã nhớ chuẩn liên tiếp >= 3 lần ('good' hoặc 'easy') trong phiên FSRS chính thức,
 *   thẻ sẽ tự động rời khỏi danh sách hay quên.
 * - Hỗ trợ đánh dấu thủ công "Đã vững" (`dismissedAt`), và tự động đưa thẻ trở lại
 *   nếu người dùng lại quên sau thời điểm đánh dấu.
 */
export function evaluateForgottenCard(params: {
  state: Pick<FsrsState, 'state' | 'lapses' | 'difficulty' | 'reps' | 'lastReviewAt'>;
  logs: MinimalReviewLog[];
  dismissedAt?: number | null;
}): ForgottenCardStats | null {
  const { state, logs, dismissedAt } = params;

  const sortedLogs = [...logs].sort((a, b) => a.reviewedAt - b.reviewedAt);

  let againCount = 0;
  let hardCount = 0;
  let lastAgainAt: number | null = null;
  let lastHardAt: number | null = null;

  for (const log of sortedLogs) {
    if (log.rating === 'again') {
      againCount += 1;
      lastAgainAt = log.reviewedAt;
    } else if (log.rating === 'hard') {
      hardCount += 1;
      lastHardAt = log.reviewedAt;
    }
  }

  const isRelearning = state.state === 'relearning';
  const hasHighDifficulty = state.difficulty >= 7.0 && state.reps >= 2;
  const hasSignals =
    state.lapses >= 1 ||
    againCount >= 1 ||
    hardCount >= 2 ||
    isRelearning ||
    hasHighDifficulty;

  if (!hasSignals) {
    return null;
  }

  // Mốc lần gặp khó gần nhất để tính chuỗi nhớ lại liên tiếp
  const lastStruggleAt = lastAgainAt ?? lastHardAt ?? null;
  const lastForgottenAt =
    Math.max(
      lastAgainAt ?? 0,
      lastHardAt ?? 0,
      isRelearning ? state.lastReviewAt ?? 0 : 0
    ) || null;

  // Đếm chuỗi nhớ tốt liên tiếp ('good' / 'easy') sau lần gặp khó gần nhất
  let recentGoodStreak = 0;
  for (let i = sortedLogs.length - 1; i >= 0; i--) {
    const log = sortedLogs[i];
    if (lastStruggleAt !== null && log.reviewedAt <= lastStruggleAt) {
      break;
    }
    if (log.rating === 'good' || log.rating === 'easy') {
      recentGoodStreak += 1;
    } else {
      break;
    }
  }

  // Nếu người dùng đã đánh dấu "Đã vững" sau lần quên gần nhất (và không đang relearning) -> ẩn đi
  if (dismissedAt && !isRelearning && (!lastForgottenAt || lastForgottenAt <= dismissedAt)) {
    return null;
  }

  // Tự động tốt nghiệp nếu đã nhớ vững >= 3 lần liên tiếp sau lần quên/hard cuối cùng
  if (!isRelearning && recentGoodStreak >= FORGOTTEN_GRADUATION_STREAK) {
    return null;
  }

  const forgetScore =
    state.lapses * 3 +
    againCount * 2 +
    hardCount +
    (isRelearning ? 2 : 0) +
    (hasHighDifficulty ? 1 : 0);

  let level: ForgottenLevel = 'mild';
  if (againCount >= 2 || state.lapses >= 2 || forgetScore >= 9) {
    level = 'critical';
  } else if (againCount >= 1 || state.lapses >= 1 || isRelearning) {
    level = 'moderate';
  }

  return {
    againCount,
    hardCount,
    lapses: state.lapses,
    difficulty: state.difficulty,
    forgetScore,
    level,
    lastForgottenAt,
    recentGoodStreak
  };
}
