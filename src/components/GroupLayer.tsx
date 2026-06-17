import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { QQ_GROUP_NUMBER } from '../constants/site';

interface GroupLayerProps {
  open: boolean;
  onClose: () => void;
}

const GROUP_QR = {
  src: '/assets/qq-group.jpg',
  title: `拼好豆技术反馈群 · 群号 ${QQ_GROUP_NUMBER}`,
} as const;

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

export default function GroupLayer({ open, onClose }: GroupLayerProps) {
  useBodyScrollLock(open);
  if (!open) return null;

  return createPortal(
    <div className="overlay-root donation-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="donation-sheet" role="dialog" aria-modal="true" aria-labelledby="groupModalTitle">
        <div className="donation-sheet__grab" aria-hidden="true" />
        <header className="donation-sheet__bar">
          <button type="button" className="donation-sheet__action donation-sheet__action--cancel" onClick={onClose}>
            关闭
          </button>
          <strong id="groupModalTitle" className="donation-sheet__title">
            技术交流群
          </strong>
          <button type="button" className="donation-sheet__action donation-sheet__action--confirm" onClick={onClose}>
            知道了
          </button>
        </header>

        <div className="donation-sheet__body donation-sheet__body--preview">
          <p className="donation-desc">欢迎加入拼好豆 QQ 群，反馈问题、交流拼豆经验。</p>
          <img src={GROUP_QR.src} alt={GROUP_QR.title} />
          <p className="donation-tap-hint">
            群号 <strong>{QQ_GROUP_NUMBER}</strong> · 长按或截图扫码加群
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
