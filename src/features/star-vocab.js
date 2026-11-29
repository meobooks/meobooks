// Đưa từ vựng sang sổ "Sổ !" (sổ gom các từ đã đánh dấu quan trọng). Hàm thuần, không đụng state hay DOM.
// Sổ và trang được tạo ngay khi đưa từ lần đầu, nên tài khoản cũ không cần dữ liệu mặc định mới.

export const STAR_NB_ID = 'nb-star';
export const STAR_PAGE_ID = 'pg-star-vocab';
export const STAR_COLUMNS = [
  { id: 'word', label: 'Từ vựng' },
  { id: 'reading', label: 'Cách đọc' },
  { id: 'meaning', label: 'Nghĩa' },
  { id: 'note', label: 'Lưu ý' },
];

// Trả về { pages, notebooks, added }. Không đổi đối số đầu vào.
// Từ đã có trong trang (so khớp theo cột word) sẽ bị bỏ qua.
export function addRowsToStar({ pages = [], notebooks = [], rows = [], nowIso, idSeed = Date.now() }) {
  if (!rows.length) return { pages, notebooks, added: 0 };

  let nextNotebooks = notebooks;
  if (!notebooks.some((n) => n.id === STAR_NB_ID)) {
    nextNotebooks = [...notebooks, {
      id: STAR_NB_ID, title: 'Sổ !', subject: '!', color: '#FFF0C9', icon: '',
      desc: 'Từ và ghi chú đã đánh dấu', createdAt: nowIso, updatedAt: nowIso,
    }];
  }

  let nextPages = pages;
  if (!pages.some((p) => p.id === STAR_PAGE_ID)) {
    nextPages = [...pages, {
      id: STAR_PAGE_ID, notebookId: STAR_NB_ID, title: 'Từ vựng', type: 'vocabulary', subject: '!',
      content: '', customColumns: STAR_COLUMNS, vocabRows: [], paperStyle: 'cream',
      fontFamily: "'Nunito', sans-serif", stickers: [], createdAt: nowIso, updatedAt: nowIso,
    }];
  }

  const star = nextPages.find((p) => p.id === STAR_PAGE_ID);
  const have = new Set((star.vocabRows || []).map((x) => String(x.word || '')));
  const add = [];
  rows.forEach((r, i) => {
    const key = String(r.word || '');
    if (have.has(key)) return;
    have.add(key);
    add.push({ ...r, id: 'star-' + r.id + '-' + idSeed + '-' + i });
  });

  if (!add.length) return { pages: nextPages, notebooks: nextNotebooks, added: 0 };

  nextPages = nextPages.map((p) => (p.id === STAR_PAGE_ID
    ? { ...p, vocabRows: [...add, ...(p.vocabRows || [])], updatedAt: nowIso }
    : p));
  return { pages: nextPages, notebooks: nextNotebooks, added: add.length };
}
