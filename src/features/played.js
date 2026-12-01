// Từ đã chơi dùng chung cho Bắn Từ, Thính Xạ Thủ và Nối Từ. Hàm thuần: nhận get/set của localStore.
// Dữ liệu cũ của Nối Từ (nt_used) được gộp vào khi đọc và xóa khi ghi.
export const PLAYED_KEY = 'meo_played';

const parseList = (raw) => {
  try { const a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; }
};

export function readPlayed(get) {
  return [...new Set([...parseList(get(PLAYED_KEY, '[]')), ...parseList(get('nt_used', '[]'))])];
}

export function writePlayed(set, ids) {
  set(PLAYED_KEY, JSON.stringify([...new Set(ids)]));
  set('nt_used', '[]');
}

export function addPlayed(get, set, ids) {
  writePlayed(set, [...readPlayed(get), ...ids]);
}

export function resetPlayed(get, set, ids) {
  const drop = new Set(ids);
  writePlayed(set, readPlayed(get).filter((x) => !drop.has(x)));
}
