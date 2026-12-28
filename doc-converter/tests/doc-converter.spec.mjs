import { TestRunner } from '../../test-helpers/test-framework.mjs';
import { expect } from '@playwright/test';
import { testOffline } from '../../test-helpers/offline.mjs';
import { fileURLToPath } from 'url';
import { basename } from 'path';

const filePath = basename(fileURLToPath(import.meta.url));
const runner = new TestRunner('doc-converter', filePath);

(async () => {
  try {
    await runner.setup();

    await runner.runTest('basic load', async (page, helper, reporter) => {
      await page.goto('/doc-converter/');
      await expect(page).toHaveTitle(/Document Converter/);
      
      const h1 = page.locator('h1').first();
      await expect(h1).toContainText('Document Converter');
      
      const app = page.locator('#app');
      await expect(app).toBeVisible();
    });

    await runner.runTest('pdf-to-md route loads in pdf-to-md mode with dropzone', async (page, helper, reporter) => {
      await page.goto('/pdf-to-md/');
      await expect(page).toHaveTitle(/PDF to Markdown/);

      const modeSelect = page.locator('#mode-select');
      await expect(modeSelect).toHaveValue('pdf-to-md');

      const dropZone = page.locator('#drop-zone');
      await expect(dropZone).toBeVisible();

      const convertBtn = page.getByRole('button', { name: /Convert PDF to Markdown/i });
      await expect(convertBtn).toBeVisible();
      await expect(convertBtn).toBeDisabled(); // Disabled until file is picked
    });

    await runner.runTest('pdf to markdown conversion flow', async (page, helper, reporter) => {
      await page.goto('/pdf-to-md/');

      // Generate a mock PDF in browser memory using vendored jsPDF
      const pdfBytes = await page.evaluate(async () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        doc.setFontSize(22);
        doc.text("Document Heading", 20, 20);
        doc.setFontSize(12);
        doc.text("This is body text extracted safely.", 20, 35);
        doc.text("- First bullet point item", 20, 45);
        doc.text("- Second bullet point item", 20, 55);
        return Array.from(new Uint8Array(doc.output('arraybuffer')));
      });

      // Upload mock PDF to file input
      await page.locator('#file-input').setInputFiles({
        name: 'report.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from(pdfBytes)
      });

      const convertBtn = page.getByRole('button', { name: /Convert PDF to Markdown/i });
      await expect(convertBtn).toBeEnabled();
      await convertBtn.click();

      // Verify success card & results appear
      await expect(page.locator('text=Conversion Complete')).toBeVisible();

      // Verify Download .md link exists with matching filename
      const downloadLink = page.locator('a[download="report.md"]');
      await expect(downloadLink).toBeVisible();

      // Verify raw markdown output textarea contains extracted text
      const outputArea = page.locator('#output-markdown');
      await expect(outputArea).toBeVisible();
      const text = await outputArea.inputValue();
      expect(text).toContain('Document Heading');
      expect(text).toContain('First bullet point item');

      // Verify Tab switching to rendered preview
      const previewTabBtn = page.getByRole('button', { name: 'Formatted Preview' });
      await previewTabBtn.click();
      await expect(page.locator('#preview-output')).toBeVisible();

      // Verify Copy Markdown button works
      const copyBtn = page.getByRole('button', { name: 'Copy Markdown' });
      await expect(copyBtn).toBeVisible();

      // Verify Convert Another resets cleanly
      const resetBtn = page.getByRole('button', { name: 'Convert Another' });
      await resetBtn.click();
      await expect(page.locator('#drop-zone')).toBeVisible();
    });

    await runner.runTest('pdf with table converts to markdown table', async (page, helper, reporter) => {
      await page.goto('/pdf-to-md/');

      // Generate a mock PDF containing a tabular structure
      const pdfBytes = await page.evaluate(async () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.text("Sales Report", 20, 20);

        doc.setFontSize(10);
        // Table Header
        doc.text("Quarter", 20, 40);
        doc.text("Revenue", 80, 40);
        doc.text("Profit", 140, 40);

        // Table Rows
        doc.text("Q1", 20, 50);
        doc.text("$10,000", 80, 50);
        doc.text("$2,500", 140, 50);

        doc.text("Q2", 20, 60);
        doc.text("$15,000", 80, 60);
        doc.text("$4,000", 140, 60);

        doc.text("Q3", 20, 70);
        doc.text("$22,000", 80, 70);
        doc.text("$6,200", 140, 70);

        return Array.from(new Uint8Array(doc.output('arraybuffer')));
      });

      await page.locator('#file-input').setInputFiles({
        name: 'table-report.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from(pdfBytes)
      });

      const convertBtn = page.getByRole('button', { name: /Convert PDF to Markdown/i });
      await convertBtn.click();

      await expect(page.locator('text=Conversion Complete')).toBeVisible();
      const outputArea = page.locator('#output-markdown');
      const text = await outputArea.inputValue();

      // Check pipe table markdown
      expect(text).toContain('| Quarter | Revenue | Profit |');
      expect(text).toContain('| --- | --- | --- |');
      expect(text).toContain('| Q1 | $10,000 | $2,500 |');
      expect(text).toContain('| Q2 | $15,000 | $4,000 |');
      expect(text).toContain('| Q3 | $22,000 | $6,200 |');

      // Verify HTML preview renders a <table> element
      const previewTabBtn = page.getByRole('button', { name: 'Formatted Preview' });
      await previewTabBtn.click();
      await expect(page.locator('#preview-output table')).toBeVisible();
    });

    await runner.runTest('markdown to pdf conversion flow', async (page, helper, reporter) => {
      await page.goto('/md-to-pdf/');

      const modeSelect = page.locator('#mode-select');
      await expect(modeSelect).toHaveValue('md-to-pdf');

      const textarea = page.locator('#main-input');
      await expect(textarea).toBeVisible();
      await textarea.fill('# Title From MD\n\nBody paragraph.');

      const convertBtn = page.getByRole('button', { name: /Convert Document/i });
      await convertBtn.click();

      await expect(page.locator('text=PDF Ready')).toBeVisible();
      const downloadLink = page.locator('a[download="converted.pdf"]');
      await expect(downloadLink).toBeVisible();
    });

    await runner.runTest('markdown to rich text conversion flow', async (page, helper, reporter) => {
      await page.goto('/md-to-rich-text/');

      const modeSelect = page.locator('#mode-select');
      await expect(modeSelect).toHaveValue('md-to-html');

      const textarea = page.locator('#main-input');
      await expect(textarea).toBeVisible();
      await textarea.fill('# Heading\n\nParagraph with **bold**.');

      const convertBtn = page.getByRole('button', { name: /Convert Document/i });
      await convertBtn.click();

      await expect(page.locator('text=Rendered HTML Output')).toBeVisible();
      const downloadLink = page.locator('a[download="converted.html"]');
      await expect(downloadLink).toBeVisible();
    });

    await runner.runTest('rich text to markdown conversion flow', async (page, helper, reporter) => {
      await page.goto('/rich-text-to-md/');

      const modeSelect = page.locator('#mode-select');
      await expect(modeSelect).toHaveValue('html-to-md');

      const textarea = page.locator('#main-input');
      await expect(textarea).toBeVisible();
      await textarea.fill('<h1>Heading</h1><p>Paragraph with <strong>bold</strong>.</p>');

      const convertBtn = page.getByRole('button', { name: /Convert Document/i });
      await convertBtn.click();

      await expect(page.locator('text=Conversion Complete')).toBeVisible();
      const outputArea = page.locator('#output-markdown');
      await expect(outputArea).toBeVisible();
      const text = await outputArea.inputValue();
      expect(text).toContain('Heading');
      expect(text).toContain('bold');

      const downloadLink = page.locator('a[download="converted.md"]');
      await expect(downloadLink).toBeVisible();
    });

    await runner.runTest('bidirectional round-trip markdown to pdf to markdown', async (page, helper, reporter) => {
      // 1. Start with canonical Markdown document containing all structural types and high difficulty
      const inputMarkdown = [
        '# Enterprise Architecture Audit',
        'This is a comprehensive round-trip verification document testing multi-structure preservation between Markdown and PDF formats.',
        'System audit confirms assets of $1,250,000 with 99.8% precision across high-throughput clusters running v2.4.0 in zero-retention mode.',
        '## Performance and Capacity Matrix',
        '| Component | Version | Latency | Status |',
        '| --- | --- | --- | --- |',
        '| Edge Worker | v1.8.2 | < 5ms | Active |',
        '| Core Engine | v2.4.0 | < 12ms | Optimal |',
        '| WASM Parser | v3.1.0 | < 25ms | Verified |',
        '## Infrastructure Deployment',
        '### Operational Checklist',
        '- [x] Cloudflare edge distribution deployed',
        '- [x] Zero-retention memory sandbox active',
        '- [ ] Multi-region automated failover verified',
        '### Architectural Guarantees',
        '- Client-side WebAssembly parser execution',
        '- Zero server-side data retention guarantee',
        '- High-fidelity layout geometry reconstruction',
        '### Pipeline Execution Stages',
        '1. Ingest input document file',
        '2. Extract vector text geometry',
        '3. Reconstruct structured syntax tree',
        '4. Emit clean GitHub Flavored Markdown',
        '### Production Verification Commands',
        '```',
        'curl -sI https://www.0mod.com/pdf-to-md',
        'npm run test:platform',
        '```'
      ].join('\n');

      // 2. Navigate to /md-to-pdf/ and compile to PDF
      await page.goto('/md-to-pdf/');
      await page.locator('#main-input').fill(inputMarkdown);
      await page.getByRole('button', { name: /Convert Document/i }).click();
      await expect(page.locator('text=PDF Ready')).toBeVisible();

      // 3. Extract generated PDF blob bytes from the download link
      const downloadLink = page.locator('a[download="converted.pdf"]');
      const href = await downloadLink.getAttribute('href');
      expect(href).toBeTruthy();

      const pdfBytes = await page.evaluate(async (blobUrl) => {
        const res = await fetch(blobUrl);
        const buf = await res.arrayBuffer();
        return Array.from(new Uint8Array(buf));
      }, href);

      // 4. Navigate to /pdf-to-md/ and convert that PDF back into Markdown!
      await page.goto('/pdf-to-md/');
      await page.locator('#file-input').setInputFiles({
        name: 'roundtrip.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from(pdfBytes)
      });

      const convertBtn = page.getByRole('button', { name: /Convert PDF to Markdown/i });
      await convertBtn.click();
      await expect(page.locator('text=Conversion Complete')).toBeVisible();

      // 5. Verify the extracted markdown matches all original elements!
      const outputArea = page.locator('#output-markdown');
      const outputText = await outputArea.inputValue();

      // Headings (H1, H2, H3) preserved
      expect(outputText).toContain('# Enterprise Architecture Audit');
      expect(outputText).toContain('## Performance and Capacity Matrix');
      expect(outputText).toContain('## Infrastructure Deployment');
      expect(outputText).toContain('### Operational Checklist');
      expect(outputText).toContain('### Architectural Guarantees');
      expect(outputText).toContain('### Pipeline Execution Stages');
      expect(outputText).toContain('### Production Verification Commands');

      // Complex paragraph and numeric/currency data preserved
      expect(outputText).toContain('$1,250,000');
      expect(outputText).toContain('99.8%');
      expect(outputText).toContain('v2.4.0');
      expect(outputText).toContain('zero-retention mode');

      // Multi-column Table preserved with GFM pipes & alignment
      expect(outputText).toContain('| Component | Version | Latency | Status |');
      expect(outputText).toContain('| --- | --- | --- | --- |');
      expect(outputText).toContain('| Edge Worker | v1.8.2 | < 5ms | Active |');
      expect(outputText).toContain('| Core Engine | v2.4.0 | < 12ms | Optimal |');
      expect(outputText).toContain('| WASM Parser | v3.1.0 | < 25ms | Verified |');

      // Task List (checked and unchecked) preserved
      expect(outputText).toContain('- [x] Cloudflare edge distribution deployed');
      expect(outputText).toContain('- [x] Zero-retention memory sandbox active');
      expect(outputText).toContain('- [ ] Multi-region automated failover verified');

      // Unordered Bullet List preserved
      expect(outputText).toContain('- Client-side WebAssembly parser execution');
      expect(outputText).toContain('- Zero server-side data retention guarantee');
      expect(outputText).toContain('- High-fidelity layout geometry reconstruction');

      // Ordered Numbered List preserved
      expect(outputText).toContain('1. Ingest input document file');
      expect(outputText).toContain('2. Extract vector text geometry');
      expect(outputText).toContain('3. Reconstruct structured syntax tree');
      expect(outputText).toContain('4. Emit clean GitHub Flavored Markdown');

      // Fenced Monospace Code Block preserved
      expect(outputText).toContain('```');
      expect(outputText).toContain('curl -sI https://www.0mod.com/pdf-to-md');
      expect(outputText).toContain('npm run test:platform');
    });

    await runner.runTest('should work offline', async (page, helper, reporter) => {
      await testOffline(page, '/doc-converter/', reporter);
    });

  } catch (error) {
    console.error('Test suite failed:', error);
    process.exit(1);
  } finally {
    await runner.teardown();
  }
})();
