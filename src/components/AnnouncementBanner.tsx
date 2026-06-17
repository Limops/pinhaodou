import { SITE_FULL_URL } from '../constants/site';

export default function AnnouncementBanner() {
  return (
    <div className="pinhd-announce" role="note">
      <p>
        开源版仅含拼豆图纸核心功能；完整项目体验请前往{' '}
        <a href={SITE_FULL_URL} target="_blank" rel="noopener noreferrer">
          xiaodaiyang.top
        </a>
      </p>
    </div>
  );
}
