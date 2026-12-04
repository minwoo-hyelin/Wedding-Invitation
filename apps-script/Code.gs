/**
 * 하객 스냅 → 구글 드라이브 업로드 (Google Apps Script)
 *
 * 1) 내 드라이브 > Wedding > 하객 스냅 폴더에 저장됩니다 (FOLDER_PATH). 폴더 ID를 따로 찾을 필요가 없습니다.
 *    폴더 이름을 바꾸면 FOLDER_PATH도 똑같이 바꿔 주세요. (원하면 FOLDER_ID에 폴더 ID를 직접 넣어도 됩니다)
 * 2) 배포 > 새 배포 > 유형: 웹 앱 / 실행 사용자: 나 / 액세스 권한: 모든 사용자
 * 3) 나온 웹 앱 URL을 config.js 의 backend.driveUploadUrl 에 붙여넣습니다.
 * 폴더는 '나만 보기' 상태로 두세요. 하객은 올리기만 하고, 폴더 안의 사진은 볼 수 없습니다.
 */
const FOLDER_PATH = ['Wedding', '하객 스냅'];  // 내 드라이브 기준 경로
const FOLDER_ID = '';                           // 비워두면 위 경로로 찾습니다
const MAX_BYTES = 15 * 1024 * 1024;      // 사진 1장 최대 15MB (화면에서 미리 줄여서 보냅니다)
const OPEN_UNTIL = '';                     // 업로드 마감일 (예: '2027-05-31'), 비워두면 계속 허용

function doPost(e) {
  try {
    if (OPEN_UNTIL && new Date() > new Date(OPEN_UNTIL + 'T23:59:59+09:00')) return json_({ ok: false, error: 'closed' });
    const d = JSON.parse(e.postData.contents);
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(String(d.mimeType))) return json_({ ok: false, error: 'type' });
    const bytes = Utilities.base64Decode(String(d.data || ''));
    if (!bytes.length || bytes.length > MAX_BYTES) return json_({ ok: false, error: 'size' });

    const clean = s => String(s || '').replace(/[\\/:*?"<>|\n\r]/g, '').trim();
    const who = clean(d.uploader).slice(0, 20) || '하객';
    const stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd_HHmmss');
    const name = `${stamp}_${who}_${clean(d.name).slice(0, 40) || 'photo.jpg'}`;

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const file = folder_().createFile(Utilities.newBlob(bytes, d.mimeType, name));
      return json_({ ok: true, id: file.getId(), url: file.getUrl() });
    } finally { lock.releaseLock(); }
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}

// 주소를 브라우저로 열었을 때 동작 확인용
function doGet() { return json_({ ok: true, service: 'wedding-snap-upload' }); }

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// 처음 한 번 실행해서 드라이브 권한을 승인하세요 (편집기 상단에서 함수 선택 후 ▶ 실행)
function authorize() { Logger.log('업로드 폴더: ' + folder_().getName()); }

function folder_() {
  if (FOLDER_ID) return DriveApp.getFolderById(FOLDER_ID);
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty('FOLDER_ID');
  if (saved) { try { return DriveApp.getFolderById(saved); } catch (e) {} }
  let f = DriveApp.getRootFolder();
  FOLDER_PATH.forEach(n => { const it = f.getFoldersByName(n); f = it.hasNext() ? it.next() : f.createFolder(n); });
  props.setProperty('FOLDER_ID', f.getId());
  return f;
}
