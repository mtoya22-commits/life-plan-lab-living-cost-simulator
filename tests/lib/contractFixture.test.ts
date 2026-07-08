import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildStoragePayload, calcResult } from '../../src/lib/calc';
import type { CategoryAmounts } from '../../src/types/livingCost';

// 送受信契約フィクスチャの送信側テスト。
// tests/fixtures/livingCostPayload.v1.json は、総合版リポの
// tests/fixtures/contracts/livingCostPayload.v1.json と**バイト単位で同一**の契約ファイル。
// このテストは「本アプリが実際に localStorage（lifePlanLab:livingCost）へ保存する
// ネスト形 payload がフィクスチャと完全一致する」ことを固定し、
// 総合版側は同じフィクスチャを「読める」ことをテストする。
// フィクスチャを変更するときは、送信側（本テスト）・受信側（総合版の parse テスト）・
// 両リポのフィクスチャを同じ変更単位で更新すること（sha256sum で一致確認）。

const FIXTURE_PATH = resolve(process.cwd(), 'tests/fixtures/livingCostPayload.v1.json');
const fixture = JSON.parse(readFileSync(FIXTURE_PATH, 'utf8'));

describe('livingCostPayload.v1 契約フィクスチャ（送信側）', () => {
  const categories: CategoryAmounts = {
    food: 65000,
    dailyGoods: 12000,
    utilities: 18000,
    communication: 9000,
    insurance: 15000,
    car: 20000,
    medical: 8000,
    children: 30000,
    leisure: 25000,
    subscription: 3000,
    other: 10000,
  };

  it('buildStoragePayload の実出力がフィクスチャと完全一致する', () => {
    const result = calcResult({ categories, householdSize: 3 });
    const payload = buildStoragePayload({
      result,
      categories,
      selectedSource: 'quickAdjust',
      quickAdjustedMonthlyTotal: 195000,
      savedAt: '2026-07-07T00:00:00.000Z', // 可変値は固定注入
    });

    expect(payload).toEqual(fixture);
    // JSON 化しても同一（キーの欠落・余剰・型のずれ・ネスト崩れがない）。
    expect(JSON.parse(JSON.stringify(payload))).toEqual(fixture);
  });

  it('フィクスチャは総合版が依存するネスト構造を持つ（フラット形ではない）', () => {
    // 総合版は payload.livingCost.selectedMonthlyTotal / selectedMonthlySource を読む。
    expect(typeof fixture.livingCost).toBe('object');
    expect(typeof fixture.livingCost.selectedMonthlyTotal).toBe('number');
    expect(typeof fixture.livingCost.selectedMonthlySource).toBe('string');
    // フラット形（トップレベル selectedMonthlyTotal）を再導入しない。
    expect(fixture.selectedMonthlyTotal).toBeUndefined();
    // 必須メタ。
    expect(fixture.version).toBe(1);
    expect(fixture.source).toBe('living-cost-simulator');
    expect(typeof fixture.savedAt).toBe('string');
  });
});
