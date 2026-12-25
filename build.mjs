/** 把源码和本地资源打包为单个可离线运行的 HTML 文件。 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { basename, extname, join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = dirname(fileURLToPath(import.meta.url));
const read = (name) => readFileSync(join(root, name), 'utf8');
const modules = ['core', 'avatar', 'start', 'world', 'map', 'menu', 'battle', 'boot'];

function embed(name) {
  const suffix = extname(name);
  const mime = { '.webp': 'image/webp', '.wav': 'audio/wav' }[suffix];
  if (!mime || basename(name) !== name || !/^[a-z0-9.-]+$/i.test(name)) {
    throw new Error('不支持的素材路径 ' + name);
  }
  const bytes = readFileSync(join(root, 'assets', name));
  const kind = suffix === '.webp' ? 'WEBP' : 'WAVE';
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== kind) {
    throw new Error('素材文件格式不匹配 ' + name);
  }
  return 'data:' + mime + ';base64,' + bytes.toString('base64');
}

export function build() {
  const data = JSON.parse(read('src/assets.json'));
  data.pic = data.pic.map(embed);
  data.decor = data.decor.map(embed);
  for (const name of ['sky', 'arena', 'logo', 'floor', 'field', 'battle', 'impact']) {
    data[name] = embed(data[name]);
  }
  for (const image of Object.values(data.hero)) image.src = embed(image.src);
  data.prompts = JSON.parse(read('src/art-prompts.json'));

  // 每个文件共享同一脚本作用域，保留 HTML 里的事件处理函数。
  const source = modules.map((name) => read('src/' + name + '.js')).join('\n');
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  const script = "'use strict';\nconst A = " + json + ';\n' + source;
  new Script(script, { filename: 'star-isle.js' });
  const css = read('src/style.css');
  const template = read('src/page.html');
  if (!template.includes('<!-- STYLES -->') || !template.includes('<!-- GAME -->')) {
    throw new Error('页面模板缺少样式或脚本占位符');
  }
  return template
    .replace('<!-- STYLES -->', () => '<style>\n' + css + '</style>')
    .replace('<!-- GAME -->', () => '<script>\n' + script + '\n</script>');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const html = build();
  writeFileSync(join(root, 'index.html'), html);
  console.log('生成 index.html，大小为 ' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB');
}
