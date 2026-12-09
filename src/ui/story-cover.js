// Ảnh bìa Story dùng chung cho thẻ danh sách và trang chi tiết.
// Giữ tỷ lệ khung bằng aspect-ratio, ảnh object-fit: cover (không méo). Nếu chưa có ảnh hoặc URL lỗi thì hiện khung thay thế, không hiện alt text.
import React from 'react';

export function StoryCover({ src, title, a, ratio = '16 / 9' }) {
  const E = React.createElement;
  const [failed, setFailed] = React.useState(false);
  const frame = { aspectRatio: ratio, borderRadius: '1rem', overflow: 'hidden', width: '100%' };
  if (!src || failed) {
    return E('div', {
      role: 'img', 'aria-label': 'Chưa có ảnh bìa: ' + title,
      style: { ...frame, backgroundColor: a.accentSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem' },
    }, E('span', { 'aria-hidden': true }, '🏮'));
  }
  return E('div', { style: { ...frame, backgroundColor: a.accentSoft } },
    E('img', {
      src, alt: title, loading: 'lazy', decoding: 'async', onError: () => setFailed(true),
      style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
    }));
}
