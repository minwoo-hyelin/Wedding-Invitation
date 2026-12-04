/* =========================================================
   배포용 빌드 (GitHub Actions에서 자동 실행)
   1) 사이트 파일을 _site 폴더로 복사
   2) photos/ 의 사진을 WebP로 변환해 assets/img/ 에 저장
      예) photos/main.jpg → assets/img/main.webp
   3) photos/gallery/ 의 사진은 큰 사진 + 썸네일을 만들고
      사진 개수를 자동 계산해 gallery.json 생성 (파일 이름 순, 최대 100장)
   4) 카카오톡·링크 미리보기 사진 assets/img/og.jpg (1200x630)
      기본: 메인 가로 사진(photos/main.jpg)의 가운데를 기준으로 잘라 자동 생성
      photos/og.jpg 를 따로 넣으면 그 사진을 대신 사용
   ========================================================= */
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, '_site');
const PHOTOS = path.join(ROOT, 'photos');
const IMG_OUT = path.join(OUT, 'assets/img');
const SKIP = new Set(['_site', 'photos', 'node_modules', '.git', '.github', 'tools', 'firebase', 'apps-script', 'package.json', 'package-lock.json', 'README.md', '.gitignore']);
const IMG = /\.(jpe?g|png|webp|tiff?|avif|heic|heif)$/i;
const MAX_GALLERY = 100;

const exists = p => fs.access(p).then(() => true, () => false);

async function copySite() {
  await fs.rm(OUT, { recursive: true, force: true });
  await fs.mkdir(OUT, { recursive: true });
  for (const name of await fs.readdir(ROOT)) {
    if (SKIP.has(name)) continue;
    await fs.cp(path.join(ROOT, name), path.join(OUT, name), { recursive: true });
  }
  // 수정한 내용이 휴대폰에 바로 보이도록 CSS·JS 주소에 배포 시각을 붙임 (옛 파일 캐시 방지)
  for (const page of ['index.html', 'admin.html']) {
    const f = path.join(OUT, page); if (!(await exists(f))) continue;
    const v = Date.now().toString(36);
    const html = (await fs.readFile(f, 'utf8')).replace(/((?:href|src)="assets\/(?:css|js|fonts)\/[^"?]+\.(?:css|js))"/g, `$1?v=${v}"`);
    await fs.writeFile(f, html);
  }
}

const sortNatural = arr => arr.sort((a, b) => a.localeCompare(b, 'ko', { numeric: true, sensitivity: 'base' }));

async function convertSingles() {
  if (!(await exists(PHOTOS))) return 0;
  let n = 0, mainSrc = '', ogDone = false;
  for (const f of await fs.readdir(PHOTOS, { withFileTypes: true })) {
    if (!f.isFile() || !IMG.test(f.name)) continue;
    const src = path.join(PHOTOS, f.name), base = f.name.replace(IMG, '');
    await fs.mkdir(IMG_OUT, { recursive: true });
    if (base.toLowerCase() === 'og') {
      await makeOg(src); ogDone = true;
    } else {
      if (base.toLowerCase() === 'main') mainSrc = src;
      await sharp(src).rotate().resize({ width: 1600, height: 2400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(IMG_OUT, base + '.webp'));
    }
    n++;
  }
  if (!ogDone && mainSrc) { await makeOg(mainSrc); console.log('미리보기 사진: 메인 사진 가운데 기준으로 생성'); }
  return n;
}

// 미리보기 사진: 가운데 기준으로 1200x630에 꽉 차게 자르기
const makeOg = src => sharp(src).rotate()
  .resize(1200, 630, { fit: 'cover', position: 'centre' })
  .jpeg({ quality: 85, mozjpeg: true })
  .toFile(path.join(IMG_OUT, 'og.jpg'));

async function buildGallery() {
  const dir = path.join(PHOTOS, 'gallery');
  const outDir = path.join(IMG_OUT, 'gallery');
  await fs.mkdir(path.join(outDir, 'thumb'), { recursive: true });
  const files = (await exists(dir)) ? sortNatural((await fs.readdir(dir)).filter(f => IMG.test(f))).slice(0, MAX_GALLERY) : [];
  const items = [];
  for (const [i, f] of files.entries()) {
    const id = String(i + 1).padStart(3, '0'), src = path.join(dir, f);
    const img = sharp(src).rotate();
    const big = await img.clone().resize({ width: 1600, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(outDir, `${id}.webp`));
    await img.clone().resize({ width: 720, height: 900, fit: 'cover', position: 'attention' }).webp({ quality: 76 }).toFile(path.join(outDir, 'thumb', `${id}.webp`));
    items.push({ src: `assets/img/gallery/${id}.webp`, thumb: `assets/img/gallery/thumb/${id}.webp`, w: big.width, h: big.height });
  }
  await fs.writeFile(path.join(outDir, 'gallery.json'), JSON.stringify({ count: items.length, items }, null, 1));
  if (files.length === MAX_GALLERY) console.log(`갤러리는 ${MAX_GALLERY}장까지만 사용됩니다.`);
  return items.length;
}

await copySite();
const singles = await convertSingles();
const gallery = await buildGallery();
console.log(`완료: 개별 사진 ${singles}장, 갤러리 ${gallery}장 → _site`);
