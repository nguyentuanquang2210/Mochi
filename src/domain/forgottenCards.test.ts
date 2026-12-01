import { describe, expect, it } from 'vitest';
import { evaluateForgottenCard } from './forgottenCards';

describe('evaluateForgottenCard', () => {
  it('returns null for a clean card without forget signals', () => {
    const result = evaluateForgottenCard({
      state: { state: 'review', lapses: 0, difficulty: 4.5, reps: 4, lastReviewAt: 4000 },
      logs: [
        { rating: 'good', reviewedAt: 1000 },
        { rating: 'good', reviewedAt: 2000 },
        { rating: 'easy', reviewedAt: 3000 }
      ]
    });
    expect(result).toBeNull();
  });

  it('classifies a card with 1 again review as moderate', () => {
    const result = evaluateForgottenCard({
      state: { state: 'relearning', lapses: 1, difficulty: 6.2, reps: 3, lastReviewAt: 3000 },
      logs: [
        { rating: 'good', reviewedAt: 1000 },
        { rating: 'again', reviewedAt: 3000 }
      ]
    });
    expect(result).not.toBeNull();
    expect(result?.level).toBe('moderate');
    expect(result?.againCount).toBe(1);
    expect(result?.recentGoodStreak).toBe(0);
    expect(result?.forgetScore).toBeGreaterThanOrEqual(5);
  });

  it('classifies frequently forgotten cards as critical', () => {
    const result = evaluateForgottenCard({
      state: { state: 'review', lapses: 2, difficulty: 8.1, reps: 6, lastReviewAt: 5000 },
      logs: [
        { rating: 'again', reviewedAt: 1000 },
        { rating: 'good', reviewedAt: 2000 },
        { rating: 'again', reviewedAt: 3000 },
        { rating: 'again', reviewedAt: 4000 },
        { rating: 'good', reviewedAt: 5000 }
      ]
    });
    expect(result).not.toBeNull();
    expect(result?.level).toBe('critical');
    expect(result?.againCount).toBe(3);
    expect(result?.recentGoodStreak).toBe(1);
  });

  it('classifies repeated hard cards as mild', () => {
    const result = evaluateForgottenCard({
      state: { state: 'review', lapses: 0, difficulty: 6.0, reps: 3, lastReviewAt: 3000 },
      logs: [
        { rating: 'hard', reviewedAt: 1000 },
        { rating: 'hard', reviewedAt: 2000 },
        { rating: 'good', reviewedAt: 3000 }
      ]
    });
    expect(result).not.toBeNull();
    expect(result?.level).toBe('mild');
    expect(result?.hardCount).toBe(2);
    expect(result?.recentGoodStreak).toBe(1);
  });

  it('graduates a card after 3 consecutive good/easy reviews since last struggle', () => {
    const result = evaluateForgottenCard({
      state: { state: 'review', lapses: 2, difficulty: 6.5, reps: 6, lastReviewAt: 5000 },
      logs: [
        { rating: 'again', reviewedAt: 1000 },
        { rating: 'good', reviewedAt: 2000 },
        { rating: 'good', reviewedAt: 3000 },
        { rating: 'easy', reviewedAt: 4000 }
      ]
    });
    expect(result).toBeNull();
  });

  it('keeps a manually dismissed card hidden unless forgotten again later', () => {
    const dismissedResult = evaluateForgottenCard({
      state: { state: 'review', lapses: 1, difficulty: 6.0, reps: 3, lastReviewAt: 2000 },
      logs: [
        { rating: 'again', reviewedAt: 1000 },
        { rating: 'good', reviewedAt: 2000 }
      ],
      dismissedAt: 2500
    });
    expect(dismissedResult).toBeNull();

    const relapsedResult = evaluateForgottenCard({
      state: { state: 'relearning', lapses: 2, difficulty: 7.2, reps: 4, lastReviewAt: 3000 },
      logs: [
        { rating: 'again', reviewedAt: 1000 },
        { rating: 'good', reviewedAt: 2000 },
        { rating: 'again', reviewedAt: 3000 }
      ],
      dismissedAt: 2500
    });
    expect(relapsedResult).not.toBeNull();
    expect(relapsedResult?.level).toBe('critical');
  });
});
