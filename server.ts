import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import { createServer as createViteServer } from 'vite';
import { AssetScanner } from './src/main/services/assetScanner';
import { LocalAssetAnalyzer } from './src/main/services/localAssetAnalyzer';
import { ImageOptimizer } from './src/main/services/imageOptimizer';
import { AudioOptimizer } from './src/main/services/audioOptimizer';
import { GitService } from './src/main/services/gitService';
import { ReportService } from './src/main/services/reportService';
import { DemoGenerator } from './src/main/services/demoGenerator';
import { BackupService } from './src/main/services/backupService';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '100mb' }));

  // Automatically provision the default demo-repo workspace on boot for frictionless onboarding
  const DEMO_REPO_PATH = './demo-repo';
  await DemoGenerator.generate(DEMO_REPO_PATH);

  app.get('/api/config-status', (req, res) => {
    res.json({
      defaultDemoPath: path.resolve(DEMO_REPO_PATH)
    });
  });

  app.get('/api/asset-preview', async (req, res) => {
    try {
      const filePath = typeof req.query.path === 'string' ? req.query.path : '';
      const previewSize = req.query.size === 'large' ? 640 : 96;
      const ext = path.extname(filePath).toLowerCase().replace('.', '');

      if (!filePath || !['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
        res.status(400).json({ success: false, error: 'Unsupported image preview request.' });
        return;
      }

      const resolvedPath = path.resolve(filePath);
      if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
        res.status(404).json({ success: false, error: 'Image file not found.' });
        return;
      }

      const previewBuffer = await sharp(resolvedPath)
        .rotate()
        .resize({
          width: previewSize,
          height: previewSize,
          fit: 'inside',
          withoutEnlargement: true
        })
        .webp({ quality: 82 })
        .toBuffer();

      res.setHeader('Content-Type', 'image/webp');
      res.setHeader('Cache-Control', 'no-store');
      res.send(previewBuffer);
    } catch (e) {
      res.status(500).json({ success: false, error: (e as Error).message });
    }
  });

  // --- IPC MAPPED API ROUTER HANDLERS ---
  
  // 1. selectRepositoryFolder simulation (resolves folder existence)
  app.post('/ipc/selectRepositoryFolder', (req, res) => {
    const { folderPath } = req.body;
    const resolvedPath = path.resolve(folderPath || DEMO_REPO_PATH);
    
    if (fs.existsSync(resolvedPath)) {
      const gitService = new GitService(resolvedPath);
      res.json({
        success: true,
        path: resolvedPath,
        isGit: gitService.isRepository()
      });
    } else {
      res.status(404).json({
        success: false,
        error: `The specified directory target was not found: ${folderPath}`
      });
    }
  });

  // 2. scanAssets scan engine
  app.post('/ipc/scanAssets', async (req, res) => {
    const { repoRoot } = req.body;
    try {
      const scanner = new AssetScanner(repoRoot);
      const assets = await scanner.scan();
      const gitService = new GitService(repoRoot);
      
      res.json({
        success: true,
        assets,
        isGit: gitService.isRepository()
      });
    } catch (e) {
      res.status(500).json({ success: false, error: (e as Error).message });
    }
  });

  // 3. analyzeAssets strategist
  app.post('/ipc/analyzeAssets', async (req, res) => {
    const { repoRoot, totalAssetSize, targetSize, files } = req.body;
    try {
      const analyzer = new LocalAssetAnalyzer();
      const analysisResult = await analyzer.analyze({
        repoRoot,
        totalAssetSize,
        targetSize,
        requiredReduction: Math.max(0, totalAssetSize - targetSize),
        files
      });

      res.json({
        success: true,
        data: analysisResult
      });
    } catch (e) {
      res.status(500).json({ success: false, error: (e as Error).message });
    }
  });

  // 4. optimizeSelectedAssets dispatcher
  app.post('/ipc/optimizeSelectedAssets', async (req, res) => {
    const { repoRoot, selections } = req.body;
    // selections: Array of { path, action, params }
    try {
      const imageOptimizer = new ImageOptimizer(repoRoot);
      const audioOptimizer = new AudioOptimizer(repoRoot);
      const results = [];

      for (const item of selections) {
        const ext = path.extname(item.path).toLowerCase();
        let result;

        if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
          result = await imageOptimizer.optimize(item.path, item.params);
        } else if (['.mp3', '.wav', '.ogg'].includes(ext)) {
          result = await audioOptimizer.optimize(item.path, item.params);
        } else {
          result = {
            path: item.path,
            success: false,
            originalSize: 0,
            optimizedSize: 0,
            savedBytes: 0,
            error: `Unsupported file category format extension ${ext}`
          };
        }
        results.push(result);
      }

      // Generate Report MD & JSON
      const reportService = new ReportService(repoRoot);
      const savedReportPath = reportService.saveReport(results);

      res.json({
        success: true,
        results,
        reportPath: savedReportPath
      });
    } catch (e) {
      res.status(500).json({ success: false, error: (e as Error).message });
    }
  });

  // 5. getGitDiffSummary
  app.post('/ipc/getGitDiffSummary', async (req, res) => {
    const { repoRoot } = req.body;
    try {
      const gitService = new GitService(repoRoot);
      const diffSummary = await gitService.getDiffSummary();
      res.json({
        success: true,
        diff: diffSummary
      });
    } catch (e) {
      res.status(500).json({ success: false, error: (e as Error).message });
    }
  });

  // 6. openBackupFolder simulator - list the files currently inside backing folder
  app.post('/ipc/openBackupFolder', (req, res) => {
    const { repoRoot } = req.body;
    try {
      const backupDir = new BackupService(path.resolve(repoRoot)).getBackupDirectory();
      if (fs.existsSync(backupDir)) {
        const files = fs.readdirSync(backupDir);
        res.json({
          success: true,
          backupPath: backupDir,
          files: files.filter(f => !f.startsWith('.'))
        });
      } else {
        res.json({
          success: false,
          backupPath: backupDir,
          error: "No backups created yet. Backup directory does not exist."
        });
      }
    } catch (e) {
      res.status(500).json({ success: false, error: (e as Error).message });
    }
  });

  // 7. saveReport - reads and returns the last generated reports
  app.post('/ipc/saveReport', (req, res) => {
    const { repoRoot, reportPath } = req.body;
    try {
      if (fs.existsSync(reportPath)) {
        const markdown = fs.readFileSync(reportPath, 'utf8');
        res.json({
          success: true,
          reportPath,
          content: markdown
        });
      } else {
        res.status(404).json({
          success: false,
          error: `Markdown report file could not be read: ${reportPath}`
        });
      }
    } catch (e) {
      res.status(500).json({ success: false, error: (e as Error).message });
    }
  });

  // --- VITE MIDDLEWARE OR STATIC REGISTRY SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AI Asset Optimizer] Backed-up and ready on http://0.0.0.0:${PORT}`);
  });
}

startServer();
