import { SITE_FULL_URL } from '../constants/site';

interface AppHeaderProps {
  onDonate: () => void;
  onGroup: () => void;
}

export default function AppHeader({ onDonate, onGroup }: AppHeaderProps) {
  return (
    <header className="pinhd-topbar">
      <div className="pinhd-brand">
        <img className="pinhd-logo" src="/assets/logo.png" alt="拼好豆" />
        <div className="pinhd-brand-copy">
          <h1 className="pinhd-title">拼好豆</h1>
          <p className="pinhd-tagline">免费拼豆图纸生成器 · 浏览器本地运算</p>
        </div>
      </div>

      <p className="pinhd-topbar-hint">上传图片即可生成拼豆底稿与采购清单 · 运算不上传服务器</p>

      <div className="pinhd-topbar-actions">
        <a
          className="pinhd-chip-btn pinhd-chip-btn--cta"
          href={SITE_FULL_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          完整版
        </a>
        <button type="button" className="pinhd-chip-btn" onClick={onGroup}>
          交流群
        </button>
        <button type="button" className="pinhd-chip-btn pinhd-chip-btn--accent" onClick={onDonate}>
          打赏
        </button>
        <a
          className="pinhd-chip-btn"
          href="https://github.com/Limops/pinhaodou"
          target="_blank"
          rel="noopener noreferrer"
        >
          源码
        </a>
      </div>
    </header>
  );
}
