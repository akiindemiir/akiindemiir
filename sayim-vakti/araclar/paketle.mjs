// Sayım Vakti'ni tek bir HTML dosyasında paketler (telefona göndermek veya çevrimdışı oynamak için).
// Kullanım:  node araclar/paketle.mjs [cikti.html] [--parca]
//   --parca : <html>/<head>/<body> iskeleti olmadan, gömülebilir HTML parçası üretir.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const parca = argv.includes('--parca');
const cikti = argv.find((a) => !a.startsWith('--')) || join(kok, 'sayim-vakti-tek-dosya.html');

const html = readFileSync(join(kok, 'index.html'), 'utf8');
const css = readFileSync(join(kok, 'style.css'), 'utf8');
const js = ['veri', 'motor', 'yasam', 'olaylar', 'olaylar2', 'gundem', 'arayuz'].map((f) => readFileSync(join(kok, 'js', f + '.js'), 'utf8')).join('\n');
if (/<\/script/i.test(js)) throw new Error('Betik içinde </script> geçiyor; paketleme güvenli değil.');

let bas = html.match(/<head>([\s\S]*)<\/head>/)[1].replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>');
const govde = html.match(/<body>([\s\S]*)<\/body>/)[1].replace(/<script src="js\/[^"]+"><\/script>\n?/g, '') + '<script>\n' + js + '\n</script>\n';

let sonuc;
if (parca) {
  bas = bas.replace(/<meta charset[^>]*>\n?/, '').replace(/<meta name="viewport"[^>]*>\n?/, '');
  sonuc = bas.trimStart() + govde;
} else {
  sonuc = '<!doctype html>\n<html lang="tr">\n<head>' + bas + '</head>\n<body>' + govde + '</body>\n</html>\n';
}
writeFileSync(cikti, sonuc);
console.log(cikti + ' · ' + (Buffer.byteLength(sonuc) / 1024).toFixed(1) + ' KB');
