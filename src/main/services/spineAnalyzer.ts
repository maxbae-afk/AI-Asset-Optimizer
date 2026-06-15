import * as fs from 'fs';
import * as path from 'path';

export class SpineAnalyzer {
  /**
   * Reads an atlas file and returns listed PNG file names referenced inside it.
   */
  public static parseAtlasFile(atlasPath: string): string[] {
    try {
      if (!fs.existsSync(atlasPath)) {
        return [];
      }
      
      const content = fs.readFileSync(atlasPath, 'utf8');
      const lines = content.split(/\r?\n/);
      const referencedPngs: string[] = [];

      // Simple spine atlas parsing:
      // Lines that are not empty, don't contain a colon (:) or spaces at start
      // usually represent the texture image name (e.g. skin.png)
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line && !line.includes(':') && line.endsWith('.png')) {
          referencedPngs.push(line);
        } else if (line && !line.includes(':') && (line.endsWith('.jpg') || line.endsWith('.jpeg'))) {
          referencedPngs.push(line);
        }
      }

      return referencedPngs;
    } catch (error) {
      console.error(`Failed to parse spine atlas at ${atlasPath}:`, error);
      return [];
    }
  }

  /**
   * Scans a dictionary of files to establish relationships between spine atlases and textures.
   */
  public static linkSpineAssets(allFiles: { path: string; name: string }[]): Map<string, string> {
    const pngToAtlasMap = new Map<string, string>(); // texturePath -> atlasPath
    const atlasFiles = allFiles.filter(f => f.name.endsWith('.atlas'));

    for (const atlas of atlasFiles) {
      const referencedNames = this.parseAtlasFile(atlas.path);
      const atlasDir = path.dirname(atlas.path);

      for (const pngName of referencedNames) {
        // Find matching PNG in the same directory
        const prospectivePath = path.join(atlasDir, pngName);
        const matched = allFiles.find(f => path.resolve(f.path) === path.resolve(prospectivePath));
        if (matched) {
          pngToAtlasMap.set(matched.path, atlas.path);
        } else {
          // Soft match by name
          const softMatched = allFiles.find(f => f.name.toLowerCase() === pngName.toLowerCase());
          if (softMatched) {
            pngToAtlasMap.set(softMatched.path, atlas.path);
          }
        }
      }
    }

    return pngToAtlasMap;
  }
}
