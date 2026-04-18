import { mdToPdf } from 'md-to-pdf';
import { fileURLToPath } from 'url';
import { dirname, join, resolve } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

async function convertMarkdownToPdf(inputFile, outputFile) {
  try {
    const inputPath = resolve(projectRoot, inputFile);
    const outputPath = resolve(projectRoot, outputFile);

    if (!existsSync(inputPath)) {
      console.error(`Error: Input file not found: ${inputPath}`);
      process.exit(1);
    }

    console.log(`Converting ${inputFile} to PDF...`);
    console.log(`Input: ${inputPath}`);
    console.log(`Output: ${outputPath}`);

    const stylesheetPath = join(__dirname, 'pdf-styles.css');
    
    const pdf = await mdToPdf(
      { path: inputPath },
      {
        pdf_options: {
          format: 'A4',
          margin: {
            top: '20mm',
            right: '15mm',
            bottom: '20mm',
            left: '15mm',
          },
          printBackground: true,
        },
        stylesheet: stylesheetPath,
        body_class: 'markdown-body',
        marked_options: {
          headerIds: true,
          mangle: false,
        },
      }
    );

    if (pdf) {
      const fs = await import('fs/promises');
      await fs.writeFile(outputPath, pdf.content);
      console.log(`\n✅ Successfully converted to PDF!`);
      console.log(`📄 Output file: ${outputPath}`);
    } else {
      console.error('Error: PDF generation failed');
      process.exit(1);
    }
  } catch (error) {
    console.error('Error converting markdown to PDF:', error);
    process.exit(1);
  }
}

// Get command line arguments
const args = process.argv.slice(2);
const inputFile = args[0] || 'docs/COMPLETE_APPLICATION_DOCUMENTATION.md';
const outputFile = args[1] || 'docs/COMPLETE_APPLICATION_DOCUMENTATION.pdf';

convertMarkdownToPdf(inputFile, outputFile);

