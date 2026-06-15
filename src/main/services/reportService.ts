import * as fs from 'fs';
import * as path from 'path';
import { OptimizerReport, OptimizationResult } from '../../shared/types';
import { formatBytes } from '../../shared/sizeFormat';
import { BackupService } from './backupService';

export class ReportService {
  private repoRoot: string;

  constructor(repoRoot: string) {
    this.repoRoot = repoRoot;
  }

  /**
   * Generates and writes both JSON and Markdown optimization reports
   */
  public saveReport(results: OptimizationResult[]): string {
    const totalBefore = results.reduce((acc, r) => acc + (r.success ? r.originalSize : 0), 0);
    const totalAfter = results.reduce((acc, r) => acc + (r.success ? r.optimizedSize : 0), 0);
    const totalSaved = results.reduce((acc, r) => acc + (r.success ? r.savedBytes : 0), 0);

    const report: OptimizerReport = {
      timestamp: new Date().toISOString(),
      repoRoot: this.repoRoot,
      totalBeforeBytes: totalBefore,
      totalAfterBytes: totalAfter,
      totalSavedBytes: totalSaved,
      results
    };

    const optimizerDir = new BackupService(this.repoRoot).ensureBackupDir();
    if (!fs.existsSync(optimizerDir)) {
      fs.mkdirSync(optimizerDir, { recursive: true });
    }

    const baseName = `optimization-report-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    const jsonPath = path.join(optimizerDir, `${baseName}.json`);
    const mdPath = path.join(optimizerDir, `${baseName}.md`);

    // Write JSON format
    fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');

    // Write readable Markdown report
    const mdContent = this.generateMarkdownReport(report);
    fs.writeFileSync(mdPath, mdContent, 'utf8');

    return mdPath;
  }

  private generateMarkdownReport(report: OptimizerReport): string {
    let md = `# 📊 AI Asset Optimizer Results Report\n\n`;
    md += `- **Date/Time**: ${new Date(report.timestamp).toLocaleString()}\n`;
    md += `- **Repository Location**: \`${report.repoRoot}\`\n\n`;

    md += `## 🚀 Saving Metrics Summary\n\n`;
    md += `| Category | Byte Size | Human Readable |\n`;
    md += `| :--- | :--- | :--- |\n`;
    md += `| **Size Before** | ${report.totalBeforeBytes} | ${formatBytes(report.totalBeforeBytes)} |\n`;
    md += `| **Size After** | ${report.totalAfterBytes} | ${formatBytes(report.totalAfterBytes)} |\n`;
    md += `| **Total Safe Savings** | **${report.totalSavedBytes}** | **${formatBytes(report.totalSavedBytes)}** |\n`;
    
    const savingPercent = report.totalBeforeBytes > 0 
      ? ((report.totalSavedBytes / report.totalBeforeBytes) * 100).toFixed(1)
      : '0.0';
    md += `| **Reduction Rate** | - | **${savingPercent}%** |\n\n`;

    md += `## 📂 Optimized Files details\n\n`;
    md += `| # | Status | File Path | Original Size | Compressed Size | Saved Space | Risk Level / Details |\n`;
    md += `| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n`;

    report.results.forEach((r, idx) => {
      const relPath = path.relative(this.repoRoot, r.path);
      const statusIcon = r.success ? '✅ Success' : '❌ Failed';
      md += `| ${idx + 1} | ${statusIcon} | \`${relPath}\` | ${formatBytes(r.originalSize)} | ${formatBytes(r.optimizedSize)} | **${formatBytes(r.savedBytes)}** | ${r.error ? `Error: ${r.error}` : 'Safe Compression'} |\n`;
    });

    md += `\n\n_Protected by AI Asset Optimizer. Backups are preserved at \`${path.relative(this.repoRoot, path.join(this.repoRoot, '.asset-optimizer-backup'))}\`._\n`;
    
    return md;
  }
}
