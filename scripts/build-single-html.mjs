import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.resolve(rootDir, 'dist-single');
const tmpDir = path.resolve(outDir, '.tmp-bundle');

function toDataUri(filePath, mime) {
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function escapeInlineScript(code) {
  // 防止打包后的 JS 字符串中出现 `</script` 提前闭合 HTML 标签
  return code.replace(/<\/(script)/gi, '<\\/$1');
}

async function run() {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  console.log('1/3 正在以 IIFE 单包模式构建 JS 与 CSS...');
  await build({
    root: rootDir,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    build: {
      outDir: tmpDir,
      emptyOutDir: true,
      target: 'es2020',
      sourcemap: false,
      minify: 'esbuild',
      cssCodeSplit: false,
      assetsInlineLimit: 100_000_000,
      lib: {
        entry: path.resolve(rootDir, 'src/main.js'),
        name: 'QingmingPaperTrails',
        formats: ['iife'],
        fileName: () => 'bundle.iife.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  console.log('2/3 正在编码内联图集与纸纹贴图（file:// 零跨域依赖）...');
  const jsCode = fs.readFileSync(path.resolve(tmpDir, 'bundle.iife.js'), 'utf8');
  const cssFiles = fs.readdirSync(tmpDir).filter((f) => f.endsWith('.css'));
  const cssCode = cssFiles.map((f) => fs.readFileSync(path.resolve(tmpDir, f), 'utf8')).join('\n');

  const atlasJsonPath = path.resolve(rootDir, 'public/textures/art/atlas.json');
  const atlasWebpPath = path.resolve(rootDir, 'public/textures/art/atlas.webp');
  const animalsJsonPath = path.resolve(rootDir, 'public/textures/art/animals.json');
  const animalsWebpPath = path.resolve(rootDir, 'public/textures/art/animals.webp');
  const cardNormalPath = path.resolve(rootDir, 'public/textures/paper/card_normal.jpg');
  const pageNormalPath = path.resolve(rootDir, 'public/textures/paper/page_normal.jpg');

  const inlineAssets = {
    atlasJson: JSON.parse(fs.readFileSync(atlasJsonPath, 'utf8')),
    atlasWebp: toDataUri(atlasWebpPath, 'image/webp'),
    animalsJson: JSON.parse(fs.readFileSync(animalsJsonPath, 'utf8')),
    animalsWebp: toDataUri(animalsWebpPath, 'image/webp'),
    cardNormal: toDataUri(cardNormalPath, 'image/jpeg'),
    pageNormal: toDataUri(pageNormalPath, 'image/jpeg'),
  };

  console.log('3/3 正在合成单文件独立 HTML...');
  let html = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf8');

  // 移除开发用 ESM script 标签
  html = html.replace(/<script\s+type="module"\s+src="\/src\/main\.js"\s*><\/script>/i, () => '');

  // 注意：必须使用回调函数形式 `() => ...`，防止 JS 压缩代码中的 `$&` / `$'` 等变量组合被 replace() 误解析为替换指令！
  html = html.replace('</head>', () => `    <style>\n${cssCode}\n    </style>\n  </head>`);

  // 将内联资源与 IIFE 主程序注入 </body> 前（普通 <script>，双击 file:// 直接运行！）
  const assetsScript = `window.__QINGMING_INLINE_ASSETS__=${JSON.stringify(inlineAssets)};`;
  const bundleBlock = [
    `    <script>${escapeInlineScript(assetsScript)}</script>`,
    `    <script>${escapeInlineScript(jsCode)}</script>`,
  ].join('\n');

  html = html.replace('</body>', () => `${bundleBlock}\n  </body>`);

  // 自检：验证每个内联 <script> 均语法完全合法且未破坏 HTML 结构
  const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (inlineScripts.length !== 2) {
    throw new Error(`预期 2 个内联 script，实际检测到 ${inlineScripts.length} 个`);
  }
  inlineScripts.forEach((m, idx) => {
    new Function(m[1]);
    if (m[1].includes('</body>')) {
      throw new Error(`第 ${idx} 个内联 script 中检测到意外的 </body> 注入`);
    }
  });

  const outHtmlPath = path.resolve(outDir, 'qingming-scroll.html');
  fs.writeFileSync(outHtmlPath, html, 'utf8');
  fs.rmSync(tmpDir, { recursive: true, force: true });

  const sizeMB = (fs.statSync(outHtmlPath).size / (1024 * 1024)).toFixed(2);
  console.log(`✓ 单文件打包与语法自检全部通过: ${outHtmlPath} (${sizeMB} MB)`);
}

run().catch((err) => {
  console.error('单文件构建失败:', err);
  process.exit(1);
});
