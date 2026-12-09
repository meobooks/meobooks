// Kiểm thử song ngữ truyện: mỗi đoạn tiếng Nhật kèm bản dịch ngay bên dưới, đều căn trái; tiếng Việt in nghiêng.
// Đoạn tiếng Nhật có marker ngữ pháp {{id|chữ}} được in đậm (một lần cho cả đoạn); bản dịch không in đậm.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AnnotatedStory } from '../src/ui/annotated-story.js';
import { StoryReader } from '../src/ui/story-reader.js';

const t = (name, fn) => { try { fn(); console.log('ok -', name); } catch (e) { console.error('FAIL -', name, e.message); process.exitCode = 1; } };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const theme = { accent: '#f472b6', accentSoft: '#fce7f3', card: '#fff', border: '#eee', text: '#333' };
const JA = ['彼女は窓の外を静かに眺めていた。', '冬の風が頬を優しく撫でた。'];
const VI = ['Cô lặng lẽ nhìn ra ngoài cửa sổ.', 'Gió mùa đông khẽ lướt qua gò má cô.'];

const html = (props) => renderToStaticMarkup(React.createElement(AnnotatedStory, { chapterId: 'c1', inventory: null, theme, ...props }));

t('có bản dịch: mỗi cặp là JA rồi VI ngay bên dưới, trong cùng một khối .story-pair', () => {
  const out = html({ paragraphs: JA, translations: VI });
  const pairs = out.match(/<div class="story-pair"><p class="story-ja">[^<]*<\/p><p class="story-vi">[^<]*<\/p><\/div>/g) || [];
  assert.equal(pairs.length, 2);
  assert.ok(pairs[0].includes(JA[0]) && pairs[0].includes(VI[0]));
  assert.ok(pairs[1].includes(JA[1]) && pairs[1].includes(VI[1]));
});

t('bản dịch ẩn (translations = null): chỉ có tiếng Nhật, vẫn căn trái, không có .story-vi', () => {
  const out = html({ paragraphs: JA, translations: null });
  assert.equal((out.match(/class="story-ja"/g) || []).length, 2);
  assert.ok(!out.includes('story-vi'));
  assert.ok(!out.includes(VI[0]));
});

t('bản dịch thừa so với tiếng Nhật vẫn hiển thị, nối ở cuối', () => {
  const out = html({ paragraphs: JA, translations: [VI[0], VI[1], 'Dòng thừa.'] });
  assert.ok(out.endsWith('<p class="story-vi">Dòng thừa.</p></div>'));
});

t('giữ thứ tự: JA trước VI, đoạn sau đứng sau cặp trước', () => {
  const out = html({ paragraphs: JA, translations: VI });
  assert.ok(out.indexOf(JA[0]) < out.indexOf(VI[0]));
  assert.ok(out.indexOf(VI[0]) < out.indexOf(JA[1]));
});

t('StoryReader mặc định ẩn bản dịch; nút Xem bản dịch vẫn có', () => {
  const series = { title: 'S', chapters: [{ id: 'c1', title: '一', row: { body_ja: JA.join('\n'), translation_vi: VI.join('\n'), title_ja: '一' } }] };
  const out = renderToStaticMarkup(React.createElement(StoryReader, { series, chapterId: 'c1', inventory: null, theme, onBack() {} }));
  assert.ok(out.includes('Xem bản dịch'));
  assert.ok(!out.includes('story-vi'));
  assert.ok(out.includes('story-ja'));
});

t('đoạn tiếng Nhật có marker ngữ pháp: in đậm đúng một lần cho cả đoạn; đoạn thường không đậm', () => {
  const paras = ['若い{{n1-shiori-2|がゆえ}}の失敗です。', '{{a|一}}と{{b|二}}が混ざった文。', JA[0]];
  const out = html({ paragraphs: paras, translations: VI.concat(['Dòng thứ ba.']) });
  // Lấy riêng các thẻ tiếng Nhật (.story-ja), bỏ qua .story-vi.
  const jaTags = [...out.matchAll(/<p class="(story-ja[^"]*)"/g)].map((m) => m[1]);
  assert.equal(jaTags.length, 3);
  assert.equal(jaTags[0], 'story-ja story-ja--grammar');
  assert.equal(jaTags[1], 'story-ja story-ja--grammar', 'nhiều marker vẫn chỉ một lớp đậm trên đoạn');
  assert.equal(jaTags[2], 'story-ja', 'đoạn không có marker không được đậm');
  // Ký hiệu {{ }} không được lộ ra; chữ hiển thị vẫn còn đủ.
  assert.ok(!out.includes('{{') && !out.includes('|'));
  assert.ok(out.includes('がゆえ'));
});

t('bản dịch tiếng Việt của đoạn có ngữ pháp vẫn không in đậm và vẫn căn trái', () => {
  const out = html({ paragraphs: ['若い{{n1-shiori-2|がゆえ}}の失敗。'], translations: ['Vì còn trẻ nên thất bại.'] });
  assert.ok(out.includes('<p class="story-vi">Vì còn trẻ nên thất bại.</p>'));
  const css = read('src/styles/global.css');
  assert.ok(!/\.story-vi\s*\{[^}]*font-weight:\s*(700|bold)/.test(css));
});

t('không còn căn giữa trong CSS của truyện (.sg-text, .story-ja, .story-vi, .story-pair)', () => {
  const css = read('src/styles/global.css');
  const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(([, sel]) => /\.(sg-text|story-ja|story-vi|story-pair)\b/.test(sel));
  for (const [, sel, body] of rules) {
    assert.ok(!/text-align:\s*center/.test(body), 'còn căn giữa ở selector: ' + sel.trim());
  }
});

t('CSS: căn trái cả hai loại đoạn; tiếng Nhật đứng thường; tiếng Việt in nghiêng, không in đậm', () => {
  const css = read('src/styles/global.css');
  // Gom nội dung mọi rule có chứa selector (kể cả rule dùng chung .story-ja, .story-vi).
  const declsFor = (sel) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(([, selector]) => selector.split(',').map((s) => s.trim()).includes(sel))
    .map(([, , body]) => body).join(';');
  const ja = declsFor('.story-ja');
  const vi = declsFor('.story-vi');
  assert.ok(/text-align:\s*left/.test(ja), 'tiếng Nhật chưa căn trái');
  assert.ok(/text-align:\s*left/.test(vi), 'tiếng Việt chưa căn trái');
  assert.ok(/font-style:\s*normal/.test(ja), 'tiếng Nhật không được đứng thường');
  assert.ok(/font-style:\s*italic/.test(vi), 'tiếng Việt chưa in nghiêng');
  assert.ok(/font-weight:\s*400/.test(ja) && /font-weight:\s*400/.test(vi), 'rule nền của song ngữ phải không đậm');
  const grammar = declsFor('.story-ja.story-ja--grammar');
  assert.ok(/font-weight:\s*700/.test(grammar), 'đoạn có ngữ pháp chưa in đậm');
});

t('không đổi chức năng đọc: nút đánh dấu đã đọc và đăng nhập vẫn còn', () => {
  const r = read('src/ui/story-reader.js');
  assert.ok(r.includes('Đánh dấu đã đọc xong'));
  assert.ok(r.includes('Đăng nhập để lưu tiến độ đọc.'));
  assert.ok(r.includes('Chương kế tiếp ▶'));
});
