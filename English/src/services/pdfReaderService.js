import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function mapPdfError(err) {
  const name = err?.name || '';
  const msg = String(err?.message || '');

  if (name === 'PasswordException' || /password/i.test(msg)) {
    return new Error(
      'File PDF này được bảo vệ bằng mật khẩu / mã hóa. Vui lòng mở khóa PDF trước khi tải lên.'
    );
  }
  if (name === 'InvalidPDFException' || /invalid pdf/i.test(msg)) {
    return new Error('File không đúng định dạng PDF hợp lệ hoặc đã bị hỏng.');
  }
  if (/worker/i.test(msg)) {
    return new Error(
      'Không khởi tạo được PDF Worker trên trình duyệt. Hãy thử tải lại trang hoặc kiểm tra bundler.'
    );
  }
  return new Error(msg || 'Không thể đọc file PDF này.');
}

async function openPdfDocument(file) {
  if (!file) {
    throw new Error('Chưa có file PDF được chọn.');
  }
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
      useSystemFonts: true,
    });
    return await loadingTask.promise;
  } catch (err) {
    throw mapPdfError(err);
  }
}

/**
 * Reads basic metadata (total pages, title) from an uploaded PDF file.
 */
export async function inspectPdfFile(file) {
  const pdf = await openPdfDocument(file);
  try {
    let title = '';
    try {
      const meta = await pdf.getMetadata();
      title = meta?.info?.Title || '';
    } catch {
      // metadata optional
    }
    return {
      numPages: pdf.numPages,
      title: String(title || '').trim(),
    };
  } finally {
    await pdf.destroy();
  }
}

/**
 * Reconstructs readable lines from PDF.js text items using (x, y) coordinates.
 */
function reconstructLinesFromItems(items = []) {
  if (!items.length) return '';

  const positioned = items
    .filter((item) => typeof item.str === 'string' && item.str.length > 0)
    .map((item) => {
      const tx = item.transform || [1, 0, 0, 1, 0, 0];
      return {
        str: item.str,
        x: tx[4] || 0,
        y: tx[5] || 0,
        width: item.width || 0,
        height: Math.abs(tx[3] || item.height || 10),
        hasEOL: Boolean(item.hasEOL),
      };
    });

  if (!positioned.length) return '';

  // Group into rows using y coordinate tolerance
  const rows = [];
  const yTolerance = 3.5;

  for (const token of positioned) {
    let targetRow = null;
    for (const row of rows) {
      if (Math.abs(row.y - token.y) <= yTolerance) {
        targetRow = row;
        break;
      }
    }
    if (!targetRow) {
      rows.push({ y: token.y, tokens: [token], maxHeight: token.height });
    } else {
      targetRow.tokens.push(token);
      targetRow.maxHeight = Math.max(targetRow.maxHeight, token.height);
    }
  }

  // PDF y-axis grows upward, so sort descending for top-to-bottom reading order
  rows.sort((a, b) => b.y - a.y);

  const lines = [];
  let prevY = null;

  for (const row of rows) {
    row.tokens.sort((a, b) => a.x - b.x);
    let lineText = '';
    let prevRight = null;

    for (const tk of row.tokens) {
      const text = tk.str;
      if (prevRight !== null) {
        const gap = tk.x - prevRight;
        if (gap > Math.max(2.5, tk.height * 0.22) && !lineText.endsWith(' ') && !text.startsWith(' ')) {
          lineText += ' ';
        }
      }
      lineText += text;
      prevRight = tk.x + (tk.width || text.length * tk.height * 0.45);
    }

    const trimmedLine = lineText.replace(/\s+/g, ' ').trim();
    if (!trimmedLine) continue;

    if (prevY !== null && prevY - row.y > Math.max(18, row.maxHeight * 1.7)) {
      lines.push('');
    }
    lines.push(trimmedLine);
    prevY = row.y;
  }

  return lines.join('\n');
}

/**
 * Extracts text per page within [startPage, endPage] preserving line breaks.
 * Detects scanned / image-only PDFs automatically.
 */
export async function extractPdfTextRange(file, { startPage = 1, endPage, onProgress } = {}) {
  const pdf = await openPdfDocument(file);
  try {
    const totalPages = pdf.numPages;
    const safeStart = Math.max(1, Math.min(Number(startPage) || 1, totalPages));
    const safeEnd = Math.max(safeStart, Math.min(Number(endPage) || totalPages, totalPages));
    const pagesToRead = safeEnd - safeStart + 1;

    const pages = [];
    let totalChars = 0;

    for (let p = safeStart; p <= safeEnd; p += 1) {
      const page = await pdf.getPage(p);
      const textContent = await page.getTextContent();
      const text = reconstructLinesFromItems(textContent.items);
      const charCount = text.replace(/\s+/g, '').length;
      totalChars += charCount;

      pages.push({
        pageNumber: p,
        text,
        charCount,
      });

      const done = p - safeStart + 1;
      onProgress?.({
        currentPage: p,
        doneCount: done,
        totalToRead: pagesToRead,
        percent: Math.round((done / pagesToRead) * 100),
      });
    }

    const avgCharsPerPage = pagesToRead > 0 ? totalChars / pagesToRead : 0;
    const isLikelyScanned = avgCharsPerPage < 25;

    return {
      totalPages,
      startPage: safeStart,
      endPage: safeEnd,
      pages,
      fullText: pages.map((p) => `--- TRANG ${p.pageNumber} ---\n${p.text}`).join('\n\n'),
      totalChars,
      avgCharsPerPage: Math.round(avgCharsPerPage),
      isLikelyScanned,
    };
  } catch (err) {
    throw mapPdfError(err);
  } finally {
    await pdf.destroy();
  }
}

/**
 * Renders selected PDF pages onto offscreen canvas as JPEG base64 images
 * for multimodal AI Vision OCR on scanned image PDFs.
 */
export async function renderPdfPagesToImages(
  file,
  { startPage = 1, endPage, scale = 1.45, maxPages = 8, onProgress } = {}
) {
  const pdf = await openPdfDocument(file);
  try {
    const totalPages = pdf.numPages;
    const safeStart = Math.max(1, Math.min(Number(startPage) || 1, totalPages));
    const requestedEnd = Math.max(safeStart, Math.min(Number(endPage) || safeStart, totalPages));
    const cappedEnd = Math.min(requestedEnd, safeStart + maxPages - 1);
    const totalToRender = cappedEnd - safeStart + 1;

    const images = [];

    for (let p = safeStart; p <= cappedEnd; p += 1) {
      const page = await pdf.getPage(p);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      await page.render({ canvasContext: context, viewport }).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      const base64 = dataUrl.split(',')[1] || '';

      images.push({
        pageNumber: p,
        mimeType: 'image/jpeg',
        base64,
        dataUrl,
      });

      const done = p - safeStart + 1;
      onProgress?.({
        currentPage: p,
        doneCount: done,
        totalToRead: totalToRender,
        percent: Math.round((done / totalToRender) * 100),
      });
    }

    return {
      images,
      renderedRange: [safeStart, cappedEnd],
      wasCapped: requestedEnd > cappedEnd,
    };
  } catch (err) {
    throw mapPdfError(err);
  } finally {
    await pdf.destroy();
  }
}
