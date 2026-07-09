import { afterEach, describe, it, expect } from 'vitest';
import {
  buildResizeMessage,
  buildScrollTopMessage,
  clampHeight,
  isEmbedded,
  notifyScreenChange,
} from '../../src/lib/iframeResize';

describe('clampHeight', () => {
  it('実コンテンツ高さに 8px の安全余白を足す', () => {
    expect(clampHeight(800)).toBe(808);
    expect(clampHeight(400)).toBe(408);
  });

  it('小数は切り上げてから余白を足す', () => {
    expect(clampHeight(1234.2)).toBe(1243); // ceil(1234.2)=1235 +8
  });

  it('最低高さ 320px を下回らない（小さい値・負値・NaN・Infinity）', () => {
    expect(clampHeight(100)).toBe(320);
    expect(clampHeight(0)).toBe(320);
    expect(clampHeight(-50)).toBe(320);
    expect(clampHeight(Number.NaN)).toBe(320);
    expect(clampHeight(Number.POSITIVE_INFINITY)).toBe(320);
  });
});

describe('buildResizeMessage', () => {
  it('type と source を固定値で返し、height は clampHeight 済み', () => {
    const msg = buildResizeMessage(800);
    expect(msg.type).toBe('lifeplanlab:resize');
    expect(msg.source).toBe('living-cost-simulator');
    expect(msg.height).toBe(808);
  });
});

describe('buildScrollTopMessage', () => {
  it('画面遷移用の scrollTop メッセージを返す', () => {
    expect(buildScrollTopMessage()).toEqual({
      type: 'lifeplanlab:scrollTop',
      source: 'living-cost-simulator',
    });
  });
});

describe('isEmbedded', () => {
  it('Node 環境（window 未定義）では false', () => {
    expect(isEmbedded()).toBe(false);
  });
});

// モバイルUX: 画面遷移時の先頭スクロール。単独表示では window.scrollTo fallback、
// 埋め込み時は親へ scrollTop を送る（node 環境のため window はモックで注入する）。
describe('notifyScreenChange', () => {
  type G = { window?: unknown; requestAnimationFrame?: unknown };
  const g = globalThis as unknown as G;

  afterEach(() => {
    delete g.window;
    delete g.requestAnimationFrame;
  });

  it('単独表示（parent === window）では window.scrollTo で先頭へ戻し、postMessage は送らない', () => {
    const scrolls: unknown[] = [];
    const posted: unknown[] = [];
    const win: Record<string, unknown> = {
      scrollTo: (arg: unknown) => void scrolls.push(arg),
    };
    win.parent = win; // 単独表示
    (win.parent as Record<string, unknown>).postMessage = (m: unknown) => void posted.push(m);
    g.window = win;

    notifyScreenChange();

    expect(scrolls).toEqual([{ top: 0, behavior: 'auto' }]);
    expect(posted).toEqual([]);
  });

  it('埋め込み時（parent !== window）は scrollTop を親へ送り、自分はスクロールしない', () => {
    const scrolls: unknown[] = [];
    const posted: unknown[] = [];
    const parent = { postMessage: (m: unknown) => void posted.push(m) };
    g.window = { parent, scrollTo: (arg: unknown) => void scrolls.push(arg) };
    g.requestAnimationFrame = () => 0; // 高さ再送はここでは実行しない

    notifyScreenChange();

    expect(posted).toEqual([
      { type: 'lifeplanlab:scrollTop', source: 'living-cost-simulator' },
    ]);
    expect(scrolls).toEqual([]);
  });
});
