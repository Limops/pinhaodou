import { useState } from 'react';

interface UpdateNoticeProps {
  open: boolean;
  onClose: (skipReminder: boolean) => void;
}

export default function UpdateNotice({ open, onClose }: UpdateNoticeProps) {
  const [skip, setSkip] = useState(false);

  if (!open) return null;

  return (
    <div className="update-modal" onClick={(e) => e.target === e.currentTarget && onClose(skip)}>
      <div className="update-dialog" role="dialog" aria-modal="true" aria-labelledby="updateNoticeTitle">
        <div className="update-head">
          <strong id="updateNoticeTitle">最近更新</strong>
          <button className="qr-close" type="button" aria-label="关闭" onClick={() => onClose(skip)}>
            ×
          </button>
        </div>
        <div className="update-body">
          <p className="update-version">open-pinhaodou · 拼豆模式</p>
          <ul className="update-list">
            <li>开源版专注拼豆图纸：图片像素化、色号统计、导出图纸与采购清单。</li>
            <li>复用主站核心算法，浏览器本地运算，无登录、无次数限制。</li>
            <li>源码：github.com/Limops/pinhaodou</li>
          </ul>
          <label className="update-skip">
            <input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} />
            <span>本次更新内容不再提醒</span>
          </label>
          <div className="update-actions">
            <button className="primary" type="button" onClick={() => onClose(skip)}>
              知道了
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
