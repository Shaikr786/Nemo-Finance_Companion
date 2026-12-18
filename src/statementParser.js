import { unzlibSync } from 'fflate';
import * as FileSystem from 'expo-file-system';

const decode = bytes => {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return out;
};
const fromBase64 = input => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = input.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes = new Uint8Array(Math.floor(clean.length * 3 / 4));
  let bits = 0, value = 0, index = 0;
  for (const character of clean) {
    value = (value << 6) | alphabet.indexOf(character); bits += 6;
    if (bits >= 8) { bits -= 8; bytes[index++] = (value >> bits) & 255; }
  }
  return bytes.subarray(0, index);
};
const fromAscii85 = input => {
  const clean = input.replace(/<~|~>|\s+/g, '');
  const output = [];
  for (let i = 0; i < clean.length;) {
    if (clean[i] === 'z') { output.push(0, 0, 0, 0); i += 1; continue; }
    const size = Math.min(5, clean.length - i);
    if (size === 1) break;
    let value = 0;
    for (let j = 0; j < 5; j += 1) value = value * 85 + (j < size ? clean.charCodeAt(i + j) - 33 : 84);
    output.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
    if (size < 5) output.length -= 5 - size;
    i += size;
  }
  return Uint8Array.from(output);
};
const unescapePdf = value => value.replace(/\\([\\()])/g, '$1').replace(/\\n/g, ' ').replace(/\\r/g, ' ').replace(/\\[0-7]{1,3}/g, ' ');
function pdfText(source) {
  const parts = [];
  const streams = /<<([\s\S]*?)>>\s*stream\r?\n([\s\S]*?)\s*endstream/g;
  let match;
  while ((match = streams.exec(source))) {
    const filters = match[1];
    if (/\/(?!FlateDecode\b|ASCII85Decode\b)[A-Za-z0-9]+Decode\b/.test(filters)) continue;
    try {
      let bytes = Uint8Array.from(match[2], character => character.charCodeAt(0) & 255);
      if (/\/ASCII85Decode\b/.test(filters)) bytes = fromAscii85(decode(bytes));
      if (/\/FlateDecode\b/.test(filters)) bytes = unzlibSync(bytes);
      parts.push(decode(bytes));
    } catch { /* Some PDFs contain non-deflate streams. Other page text may still be readable. */ }
  }
  const strings = [];
  const operators = /\(((?:\\.|[^\\)])*)\)\s*T[jJ]|\[((?:.|\n)*?)\]\s*TJ/g;
  for (const part of parts) {
    for (const item of part.matchAll(operators)) {
      if (item[1] !== undefined) strings.push(unescapePdf(item[1]));
      else strings.push([...item[2].matchAll(/\(((?:\\.|[^\\)])*)\)/g)].map(value => unescapePdf(value[1])).join(''));
    }
  }
  return strings.join(' ');
}
const categoryOf = text => {
  const value = text.toLowerCase();
  if (/rent|housing|landlord/.test(value)) return 'Housing';
  if (/grocer(?:y|ies)|market|food|restaurant|cafe/.test(value)) return 'Groceries';
  if (/uber|ola|metro|fuel|transport|travel/.test(value)) return 'Transport';
  if (/electric|water|gas|internet|utility/.test(value)) return 'Utilities';
  if (/netflix|spotify|subscription|prime/.test(value)) return 'Subscriptions';
  if (/pharmacy|medical|hospital|health/.test(value)) return 'Healthcare';
  if (/salary|payroll|income|credited/.test(value)) return 'Income';
  return 'Other';
};
export async function parseStatement(uri, fileName) {
  const encoded = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const bytes = fromBase64(encoded);
  const source = decode(bytes);
  if (!source.startsWith('%PDF')) throw new Error('This file is not a valid PDF.');
  const text = pdfText(source).replace(/\s+/g, ' ');
  if (text.length < 60) throw new Error('This PDF has no readable text. It may be scanned or encrypted. Enter transactions manually or choose a text-based statement.');
  const lines = text.split(/(?=\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b)/).map(value => value.trim()).filter(Boolean);
  const candidates = [];
  for (const line of lines) {
    const dateMatch = line.match(/\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/);
    const amounts = [...line.matchAll(/(?:₹|INR\s*)?([0-9,]+\.\d{2})\b/g)];
    if (!dateMatch || !amounts.length) continue;
    const amount = Number(amounts[amounts.length - 1][1].replace(/,/g, ''));
    const description = line.replace(dateMatch[0], '').replace(amounts[amounts.length - 1][0], '').replace(/\b(?:debit|credit)\b\s*$/i, '').trim().slice(0, 64);
    if (!Number.isFinite(amount) || amount <= 0 || !description) continue;
    const category = categoryOf(description);
    const direction = category === 'Income' || /salary|payroll|refund|credited|deposit/i.test(description) ? 'in' : 'out';
    const dateParts = dateMatch[1].split(/[/-]/);
    let day = Number(dateParts[0]), month = Number(dateParts[1]), year = Number(dateParts[2]);
    if (day <= 12 && month > 12) [day, month] = [month, day];
    if (year < 100) year += 2000;
    const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    candidates.push({ id: `statement-${Date.now()}-${candidates.length}`, date: isoDate, description, amount, category, direction, isEstimate: false, source: fileName });
  }
  if (!candidates.length) throw new Error('The PDF opened, but no transactions matched the supported date and amount format. Review the document and add entries manually.');
  return candidates;
}
