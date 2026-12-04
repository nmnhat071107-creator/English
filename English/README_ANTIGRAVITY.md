# Hướng dẫn dùng bộ dữ liệu Hackers TOEIC trong Antigravity (Siêu tiết kiệm Token)

## 1. Tại sao PDF gốc tốn rất nhiều token?
- File `HACKERS TOEIC VOCA _FULL.pdf` nặng **98.58 MB**, gồm **541 trang ảnh scan** (0 trang có lớp chữ nhúng).
- Nếu ném thẳng PDF vào Antigravity, AI phải đọc ảnh (vision tokens) → cực tốn token và dễ tràn context.

## 2. Cấu trúc file tiết kiệm token tối đa (JSON nén chia theo Day)
Thư mục này chuyển dữ liệu sang **JSON rút gọn key (`w`, `f`, `ipa`, `pos`, `vi`, `der`, `syn`, `ant`, `phr`, `ex`, `note`)** và chia nhỏ thành 30 file `data/day-01.json` → `data/day-30.json`:
- `data/manifest.json`: Mục lục 30 Day (chỉ ~2.5 KB).
- `data/schema.json`: Cấu trúc dữ liệu (~0.8 KB).
- `data/day-01.json` & `data/day-02.json`: Đã trích xuất sẵn trọn bộ **80 từ vựng trọng tâm** (bao gồm từ `prohibit` ở Day 02), mỗi file chỉ ~14–16 KB (~3.500–4.000 token).
- `data/sample_day01_02.jsonl`: Bản JSON Lines (1 từ / 1 dòng) dùng để stream/đọc từng dòng.

## 3. Quy tắc vàng để Antigravity gần như KHÔNG tốn token dữ liệu
1. **Thêm `data/day-*.json` vào `.antigravityignore` hoặc `.gitignore` (hoặc dặn Agent chỉ đọc `data/schema.json` và 10 dòng đầu của `data/day-02.json`)**.
2. Web app sẽ tự `fetch('/data/day-01.json')` lúc chạy thực tế — Antigravity chỉ cần đọc `schema.json` (~200 token) để viết toàn bộ code Flashcard, Luyện gõ, Luyện nghe!
3. Dùng script `scripts/pdf_to_compact_data.py` chạy 1 lần trên máy cá nhân để tách nốt `day-03.json` → `day-30.json` từ file PDF gốc.
