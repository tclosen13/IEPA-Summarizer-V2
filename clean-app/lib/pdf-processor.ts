import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFileSync, unlinkSync, readFileSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';

const execAsync = promisify(exec);

export async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {
  const tempId = randomUUID();
  const tempPdfPath = join('/tmp', `${tempId}.pdf`);
  const tempTxtPath = join('/tmp', `${tempId}.txt`);

  try {
    // Write PDF to temp file
    writeFileSync(tempPdfPath, pdfBuffer);

    // Try pdftotext first (best quality)
    try {
      await execAsync(`pdftotext -layout "${tempPdfPath}" "${tempTxtPath}"`);
      const text = readFileSync(tempTxtPath, 'utf-8');
      if (text.trim().length > 50) {
        return text;
      }
    } catch (e) {
      console.log('pdftotext failed, trying alternative...');
    }

    // If pdftotext fails or returns little text, try OCR
    try {
      // Convert PDF to images and OCR
      const tempImgPath = join('/tmp', `${tempId}-%d.png`);
      await execAsync(`pdftoppm -png -r 300 "${tempPdfPath}" "${join('/tmp', tempId)}"`);
      
      // Find generated images and OCR them
      const { stdout: files } = await execAsync(`ls /tmp/${tempId}-*.png 2>/dev/null || true`);
      const imageFiles = files.trim().split('\n').filter(f => f);
      
      let ocrText = '';
      for (const imgFile of imageFiles.slice(0, 10)) { // Limit to first 10 pages
        try {
          const { stdout } = await execAsync(`tesseract "${imgFile}" stdout 2>/dev/null`);
          ocrText += stdout + '\n\n';
          unlinkSync(imgFile);
        } catch (e) {
          // Continue with other pages
        }
      }
      
      if (ocrText.trim().length > 50) {
        return ocrText;
      }
    } catch (e) {
      console.log('OCR failed:', e);
    }

    return '';
  } finally {
    // Cleanup temp files
    try { unlinkSync(tempPdfPath); } catch (e) {}
    try { unlinkSync(tempTxtPath); } catch (e) {}
  }
}
