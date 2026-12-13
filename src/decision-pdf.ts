import { existsSync } from "node:fs";
import PDFDocument from "pdfkit";

export async function decisionPdf(text: string) {
  const font = [
    process.env.PDF_FONT_PATH,
    "C:/Windows/Fonts/arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  ].find((candidate): candidate is string => Boolean(candidate && existsSync(candidate)));
  if (!font) throw Error("Шрифт для PDF отсутствует. Укажите PDF_FONT_PATH.");
  const document = new PDFDocument({ size: "A4", margin: 48, font });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    document.on("data", chunk => chunks.push(chunk));
    document.once("end", () => resolve(Buffer.concat(chunks)));
    document.once("error", reject);
  });
  document.fontSize(20).text("Разбор решения").moveDown();
  document.fontSize(11).text(text, { lineGap: 4 });
  document.end();
  return result;
}
