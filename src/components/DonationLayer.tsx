import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface DonationLayerProps {
  open: boolean;
  onClose: () => void;
}

const PAY_ITEMS = [
  { src: '/assets/zhifubao-qr.jpg', title: '支付宝收款码', label: '支付宝' },
  { src: '/assets/donation-qr.jpg', title: '微信收款码', label: '微信支付' },
] as const;

function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}

export default function DonationLayer({ open, onClose }: DonationLayerProps) {
  const [preview, setPreview] = useState<{ src: string; title: string } | null>(null);
  const overlayOpen = open || !!preview;

  useBodyScrollLock(overlayOpen);

  if (!overlayOpen) return null;

  const openPreview = (src: string, title: string) => setPreview({ src, title });

  return createPortal(
    <>
      {open ? (
        <div className="overlay-root donation-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
          <div className="donation-sheet" role="dialog" aria-modal="true" aria-labelledby="donationModalTitle">
            <div className="donation-sheet__grab" aria-hidden="true" />
            <header className="donation-sheet__bar">
              <button type="button" className="donation-sheet__action donation-sheet__action--cancel" onClick={onClose}>
                关闭
              </button>
              <strong id="donationModalTitle" className="donation-sheet__title">
                请作者喝杯奶茶
              </strong>
              <button type="button" className="donation-sheet__action donation-sheet__action--confirm" onClick={onClose}>
                感谢支持
              </button>
            </header>

            <div className="donation-sheet__body">
              <p className="donation-desc">若您觉得拼好豆好用，可以请作者喝一杯奶茶，支持项目继续维护。</p>

              <p className="donation-section-label">扫码支持</p>
              <p className="donation-tap-hint">点击图片可放大预览，方便手机扫码</p>
              <div className="donation-pay-grid">
                {PAY_ITEMS.map((item) => (
                  <button
                    key={item.src}
                    type="button"
                    className="donation-item"
                    onClick={() => openPreview(item.src, item.title)}
                  >
                    <img src={item.src} alt={item.title} loading="lazy" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {preview ? (
        <div className="overlay-root qr-preview-modal" onClick={() => setPreview(null)}>
          <div
            className="donation-sheet donation-sheet--preview"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="donation-sheet__grab" aria-hidden="true" />
            <header className="donation-sheet__bar">
              <button
                type="button"
                className="donation-sheet__action donation-sheet__action--cancel"
                onClick={() => setPreview(null)}
              >
                关闭
              </button>
              <strong className="donation-sheet__title">{preview.title}</strong>
              <span className="donation-sheet__action donation-sheet__action--placeholder" aria-hidden="true" />
            </header>

            <div className="donation-sheet__body donation-sheet__body--preview">
              <img src={preview.src} alt={preview.title} />
              <p className="donation-tap-hint">微信 / 支付宝可长按识别二维码</p>
            </div>
          </div>
        </div>
      ) : null}
    </>,
    document.body,
  );
}
