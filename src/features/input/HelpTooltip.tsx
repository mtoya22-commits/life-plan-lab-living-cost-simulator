import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

// ？ヘルプ。タップ／キーボードで開き、外側タップ・フォーカス移動・Escape で閉じる（申し送り §3）。
// 用語解説ではなく「どこを見れば入力できるか」の案内に使う。補足テキストのみのため
// role="tooltip" のままとし、強制フォーカス移動はしない（読み上げ・キーボード操作を自然に）。

/** bubble を画面内へ収めるための X 方向シフト量（px）。
 *  右端が viewport を超えた分だけ左へ寄せ、左端が margin を割る場合は右へ戻す（左端保護を優先）。
 *  収まっている場合は 0。純関数（テスト対象）。モバイル375px契約。 */
export function bubbleShiftX(
  left: number,
  right: number,
  viewportWidth: number,
  margin = 12,
): number {
  let dx = 0;
  if (right > viewportWidth - margin) dx = viewportWidth - margin - right;
  if (left + dx < margin) dx = margin - left;
  return dx;
}

export default function HelpTooltip({ text, label }: { text: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const bubbleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    // フォーカスがコンポーネント外へ移ったら閉じる。
    const onFocusIn = (e: FocusEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        // Escape で閉じたときはトリガーへフォーカスを戻す。
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  // 開いている間、実測位置から画面内へクランプする。resize / 画面回転でも再計算し、
  // 閉じたら transform をリセットする（次回オープン時の実測を汚さない）。
  useLayoutEffect(() => {
    if (!open) return;
    const el = bubbleRef.current;
    if (!el) return;
    const apply = () => {
      el.style.transform = ''; // 素の位置で実測してからシフト量を決める
      const rect = el.getBoundingClientRect();
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const dx = bubbleShiftX(rect.left, rect.right, vw);
      if (dx !== 0) el.style.transform = `translateX(${dx}px)`;
    };
    apply();
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', apply);
    return () => {
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
      el.style.transform = '';
    };
  }, [open]);


  return (
    <div className="help" ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        className="help__btn"
        aria-label={label ? `${label}の説明` : 'この項目の説明'}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        ？
      </button>
      {open && (
        <div className="help__pop" id={id} role="tooltip" ref={bubbleRef}>
          {text}
        </div>
      )}
    </div>
  );
}
