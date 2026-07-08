import { describe, expect, it } from 'vitest';
import { bubbleShiftX } from '../../src/features/input/HelpTooltip';

// モバイル375px契約: bubble を画面内へ収めるシフト量の純関数テスト。
// 実レイアウト幅は jsdom で保証しない（375px は実機/ブラウザ確認）。
// 注: 本リポの vitest include は tests/**/*.test.ts のため、
// コンポーネントの開閉 render テストは未整備（純関数のみを検証する）。
describe('bubbleShiftX (viewport clamp)', () => {
  it('収まっていれば 0', () => {
    expect(bubbleShiftX(100, 340, 375)).toBe(0);
  });
  it('右端のはみ出し分だけ左へシフト', () => {
    expect(bubbleShiftX(160, 400, 375)).toBe(-37);
  });
  it('左端が margin を割る場合は右へ戻す', () => {
    expect(bubbleShiftX(-20, 220, 375)).toBe(32);
  });
  it('画面より広い場合は左端保護を優先', () => {
    expect(0 + bubbleShiftX(0, 500, 375)).toBe(12);
  });
});
