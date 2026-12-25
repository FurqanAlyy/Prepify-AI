const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Collapse repeated whitespace, normalize line endings, and trim.
 * @param {string} text
 * @returns {string}
 */
const cleanText = (text) =>
  text
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

/**
 * Extract plain text from a PDF buffer.
 * @param {Buffer} buffer
 * @returns {Promise<string>}
 */
const parsePDF = async (buffer) => {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return cleanText(result.pages.map((page) => page.text).join('\n'));
  } catch (cause) {
    throw Object.assign(new Error('Could not read this PDF. Upload a readable, unlocked copy.', { cause }), { status: 422 });
  } finally {
    await parser.destroy();
  }
};

/**
 * Extract plain text from a DOCX buffer.
 * @param {Buffer} buffer
 * @returns {Promise<string>}
 */
const parseDOCX = async (buffer) => {
  const result = await mammoth.extractRawText({ buffer });
  if (result.messages.length) {
    result.messages.forEach((m) => console.warn('[mammoth]', m.message));
  }
  return cleanText(result.value);
};

/**
 * Auto-detect resume format by mimetype and return extracted plain text.
 * @param {Buffer} buffer  - file content
 * @param {string} mimetype - MIME type from multer
 * @returns {Promise<string>}
 */
const parseResume = async (buffer, mimetype) => {
  if (mimetype === 'application/pdf') {
    return parsePDF(buffer);
  }
  if (
    mimetype ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return parseDOCX(buffer);
  }
  throw new Error(`Unsupported file type: ${mimetype}`);
};

module.exports = { parseResume, parsePDF, parseDOCX };
