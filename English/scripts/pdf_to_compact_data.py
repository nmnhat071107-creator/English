#!/usr/bin/env python3
"""
Chuyển đổi HACKERS TOEIC VOCA _FULL.pdf (541 trang ảnh scan)
sang bộ file JSON cực nhẹ chia theo từng Day (day-01.json ... day-30.json)
để Antigravity và Web App đọc tốn ít token nhất.

Cài đặt thư viện:
  pip install pymupdf google-genai pillow

Chạy chế độ Gemini Flash (khuyên dùng - OCR tiếng Việt + IPA + JSON chuẩn):
  set GEMINI_API_KEY=your_api_key_here   (Windows)
  export GEMINI_API_KEY=your_api_key_here (macOS/Linux)
  python pdf_to_compact_data.py --pdf "HACKERS TOEIC VOCA _FULL.pdf" --days 3-30

Hoặc chạy chế độ Offline OCR miễn phí (cần cài Tesseract + gói eng, vie):
  pip install pymupdf pytesseract pillow
  python pdf_to_compact_data.py --pdf "HACKERS TOEIC VOCA _FULL.pdf" --mode tesseract --days 1-30
"""

import argparse
import io
import json
import os
import time
from pathlib import Path

import fitz  # PyMuPDF
from PIL import Image

DAY_RANGES = {
    1: ("Tuyển dụng", 26, 41),
    2: ("Phép tắc - Quy định", 42, 57),
    3: ("Công việc văn phòng (1)", 58, 73),
    4: ("Công việc văn phòng (2)", 74, 89),
    5: ("Công việc văn phòng (3)", 90, 105),
    6: ("Thời gian rảnh - Cộng đồng", 106, 121),
    7: ("Marketing (1)", 122, 137),
    8: ("Marketing (2)", 138, 153),
    9: ("Kinh tế", 154, 167),
    10: ("Mua sắm", 168, 183),
    11: ("Phát triển sản phẩm", 186, 201),
    12: ("Sản xuất", 202, 217),
    13: ("Dịch vụ khách hàng", 218, 233),
    14: ("Du lịch - Sân bay", 234, 249),
    15: ("Hợp đồng", 250, 265),
    16: ("Giao dịch", 266, 281),
    17: ("Thương mại - Vận chuyển", 282, 297),
    18: ("Nơi lưu trú - Nhà hàng", 298, 311),
    19: ("Doanh thu", 312, 327),
    20: ("Kế toán", 328, 343),
    21: ("Xu hướng của doanh nghiệp", 346, 361),
    22: ("Hội họp", 362, 379),
    23: ("Phúc lợi của nhân viên", 380, 395),
    24: ("Luân chuyển nhân sự", 396, 409),
    25: ("Giao thông", 410, 425),
    26: ("Ngân hàng", 426, 441),
    27: ("Đầu tư", 442, 455),
    28: ("Tòa nhà - Nhà", 456, 469),
    29: ("Môi trường", 470, 485),
    30: ("Sức khỏe", 486, 499),
}

EXTRACTION_PROMPT = """Trích xuất TOÀN BỘ từ vựng trọng tâm (có đánh số 1..40) trong các ảnh trang sách Hackers TOEIC Vocabulary này sang đúng JSON array.
Bỏ qua trang truyện tranh mở đầu, bỏ qua trang lặp/bị che đen nếu trùng lặp.
Chỉ trả về JSON hợp lệ theo schema sau (không bọc markdown ```json):
[
  {
    "id": 1,
    "w": "từ vựng chính",
    "f": 3,
    "ipa": "UK /.../ | US /.../",
    "pos": ["v"],
    "vi": "nghĩa tiếng Việt",
    "der": ["từ phái sinh (loại từ): nghĩa"],
    "syn": ["từ đồng nghĩa: nghĩa"],
    "ant": ["từ trái nghĩa: nghĩa"],
    "phr": ["cụm từ thường gặp / cấu trúc: nghĩa"],
    "ex": [{"en": "câu ví dụ tiếng Anh trong sách", "vi": "dịch nghĩa tiếng Việt"}],
    "note": "lưu ý ngữ pháp / phân biệt từ dễ nhầm lẫn trong sách"
  }
]"""


def parse_day_selection(spec: str):
    days = []
    for part in spec.split(","):
        part = part.strip()
        if "-" in part:
            a, b = map(int, part.split("-"))
            days.extend(range(a, b + 1))
        else:
            days.append(int(part))
    return sorted(set(d for d in days if d in DAY_RANGES))


def render_page_jpeg(doc, page_num_1based: int, dpi: int = 150) -> bytes:
    page = doc[page_num_1based - 1]
    pix = page.get_pixmap(dpi=dpi)
    img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("L")  # Grayscale saves size
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=80)
    return buf.getvalue()


def extract_day_gemini(doc, day: int, out_dir: Path, model_name: str):
    from google import genai
    from google.genai import types

    client = genai.Client()
    topic, start_p, end_p = DAY_RANGES[day]
    # Core words usually occupy first ~10 pages after comic page
    all_words = {}

    pages = list(range(start_p + 1, min(end_p + 1, len(doc) + 1)))
    batch_size = 4
    for i in range(0, len(pages), batch_size):
        batch = pages[i : i + batch_size]
        parts = [EXTRACTION_PROMPT]
        for p in batch:
            jpeg_bytes = render_page_jpeg(doc, p)
            parts.append(types.Part.from_bytes(data=jpeg_bytes, mime_type="image/jpeg"))

        resp = client.models.generate_content(
            model=model_name,
            contents=parts,
            config=types.GenerateContentConfig(response_mime_type="application/json"),
        )
        try:
            items = json.loads(resp.text)
            for item in items:
                wid = item.get("id")
                if wid is not None and wid not in all_words:
                    all_words[wid] = item
        except Exception as e:
            print(f"[Day {day} pages {batch}] JSON parse warning: {e}")
        time.sleep(1)

    ordered = [all_words[k] for k in sorted(all_words.keys())]
    payload = {"day": day, "topic": topic, "core_words": ordered}
    out_path = out_dir / f"day-{day:02d}.json"
    out_path.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"Saved {out_path} ({len(ordered)} words, {out_path.stat().st_size/1024:.1f} KB)")


def extract_day_tesseract(doc, day: int, out_dir: Path):
    import pytesseract

    topic, start_p, end_p = DAY_RANGES[day]
    lines = [f"# DAY {day:02d} - {topic}\n"]
    for p in range(start_p, min(end_p + 1, len(doc) + 1)):
        page = doc[p - 1]
        pix = page.get_pixmap(dpi=200)
        img = Image.open(io.BytesIO(pix.tobytes("png")))
        txt = pytesseract.image_to_string(img, lang="eng+vie")
        cleaned = "\n".join(ln.strip() for ln in txt.splitlines() if ln.strip())
        lines.append(f"## Page {p}\n{cleaned}\n")

    out_path = out_dir / f"day-{day:02d}.md"
    out_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"Saved {out_path} ({out_path.stat().st_size/1024:.1f} KB)")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", required=True, help="Đường dẫn tới HACKERS TOEIC VOCA _FULL.pdf")
    parser.add_argument("--out", default="data", help="Thư mục lưu file đầu ra")
    parser.add_argument("--days", default="1-30", help="VD: 1-30 hoặc 3-10 hoặc 5,6,7")
    parser.add_argument("--mode", choices=["gemini", "tesseract"], default="gemini")
    parser.add_argument("--model", default="gemini-2.5-flash")
    args = parser.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(args.pdf)
    days = parse_day_selection(args.days)

    for d in days:
        print(f"=== Processing Day {d:02d} ({DAY_RANGES[d][0]}) ===")
        if args.mode == "gemini":
            extract_day_gemini(doc, d, out_dir, args.model)
        else:
            extract_day_tesseract(doc, d, out_dir)


if __name__ == "__main__":
    main()
