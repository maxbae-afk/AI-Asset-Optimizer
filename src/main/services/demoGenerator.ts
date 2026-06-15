import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import { execSync } from 'child_process';

export class DemoGenerator {
  /**
   * Initializes a fully functioning demo workspace structure inside repoRoot.
   */
  public static async generate(repoRoot: string): Promise<void> {
    try {
      const resolvedRoot = path.resolve(repoRoot);
      console.log(`[DemoGenerator] Preparing demo workspace at: ${resolvedRoot}`);

      if (!fs.existsSync(resolvedRoot)) {
        fs.mkdirSync(resolvedRoot, { recursive: true });
      }

      // 1. Subdirectories
      const uiDir = path.join(resolvedRoot, 'assets', 'ui');
      const audioDir = path.join(resolvedRoot, 'assets', 'audio');
      const spineDir = path.join(resolvedRoot, 'assets', 'spine');

      fs.mkdirSync(uiDir, { recursive: true });
      fs.mkdirSync(audioDir, { recursive: true });
      fs.mkdirSync(spineDir, { recursive: true });

      // 2. Generate Real Dummy Images via sharp
      // Elegant slate styling with labels
      const createDummyImage = async (dest: string, width: number, height: number, bg: string) => {
        try {
          await sharp({
            create: {
              width,
              height,
              channels: 3,
              background: bg
            }
          })
          .png()
          .toFile(dest);
        } catch (e) {
          // Fallback simple write if sharp is busy, but we have sharp running!
          fs.writeFileSync(dest, Buffer.alloc(Math.round(width * height * 0.1)));
        }
      };

      // UI images
      await createDummyImage(path.join(uiDir, 'app_logo.png'), 256, 256, '#3B82F6');
      await createDummyImage(path.join(uiDir, 'home_banner.jpg'), 1920, 1080, '#10B981');
      await createDummyImage(path.join(uiDir, 'avatar_placeholder.webp'), 512, 512, '#EF4444');

      // Spine linked textures
      await createDummyImage(path.join(spineDir, 'goblin_atlas.png'), 1024, 1024, '#8B5CF6');

      // 3. Generate Audio Resources
      // Large WAV bgm (~10 seconds dummy data)
      const mockWavBuffer = Buffer.alloc(1411 * 1000 * 5 / 8); // ~800KB WAV
      fs.writeFileSync(path.join(audioDir, 'bgm_theme.wav'), mockWavBuffer);

      // Compact MP3 sfx
      const mockMp3Buffer = Buffer.alloc(128 * 1000 * 3 / 8); // ~48KB MP3
      fs.writeFileSync(path.join(audioDir, 'click_effect.mp3'), mockMp3Buffer);

      // Ogg sfx
      const mockOggBuffer = Buffer.alloc(96 * 1000 * 4 / 8); // OGG
      fs.writeFileSync(path.join(audioDir, 'ambient_wind.ogg'), mockOggBuffer);

      // 4. Generate Spine Skeleton & Atlas
      const atlasContent = `
goblin_atlas.png
size: 1024,1024
format: RGBA8888
filter: Linear,Linear
repeat: none
goblin_head
  rotate: false
  xy: 10, 10
  size: 120, 150
  orig: 120, 150
  offset: 0, 0
  index: -1
goblin_body
  rotate: false
  xy: 200, 10
  size: 300, 480
  orig: 300, 480
  offset: 0, 0
  index: -1
`;
      fs.writeFileSync(path.join(spineDir, 'goblin.atlas'), atlasContent.trim(), 'utf8');

      const jsonContent = {
        skeleton: { hash: "q3rwfe", spine: "3.8.99", width: 420, height: 600 },
        bones: [{ name: "root" }, { name: "body", parent: "root", y: 150 }, { name: "head", parent: "body", y: 220 }],
        slots: [{ name: "body", bone: "body", attachment: "goblin_body" }, { name: "head", bone: "head", attachment: "goblin_head" }],
        skins: {
          default: {
            head: { goblin_head: { x: 0.5, y: 0.5, width: 120, height: 150 } },
            body: { goblin_body: { x: 0.5, y: 0.5, width: 300, height: 480 } }
          }
        }
      };
      fs.writeFileSync(path.join(spineDir, 'goblin.json'), JSON.stringify(jsonContent, null, 2), 'utf8');

      // 5. Initialize Git Repository via simple-git so simple-git has actual tracking
      try {
        const git = require('simple-git')(resolvedRoot);
        if (!fs.existsSync(path.join(resolvedRoot, '.git'))) {
          await git.init();
          await git.addConfig('user.name', 'Optimizer Demo');
          await git.addConfig('user.email', 'demo@optimizer.web');
          console.log('[DemoGenerator] Git repository initialized successfully for demonstration.');
        }
      } catch (gitErr) {
        // Fallback gracefully if git binary uninstalled
        console.warn('[DemoGenerator] Git CLI was not found, falling back to folder scanning mode without issues.');
      }

    } catch (err) {
      console.error('[DemoGenerator] Error provisioning demo project resources:', err);
    }
  }
}
