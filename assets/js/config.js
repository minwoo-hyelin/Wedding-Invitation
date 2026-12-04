/* =========================================================
   청첩장 설정 파일 — 내용 수정은 대부분 이 파일에서 합니다.
   · 빈 값('')인 항목은 화면에 자리(placeholder)만 표시됩니다.
   · 사진은 photos 폴더에 넣으면 배포할 때 WebP로 자동 변환됩니다.
     (예: photos/main.jpg → assets/img/main.webp)
   · 작은따옴표(') 안의 글자만 바꾸고, 쉼표와 괄호는 지우지 마세요.
   ========================================================= */
window.WEDDING = {
  groom: { name: '송민우', enName: 'Min Woo', father: '송성훈', mother: '정인란', relation: '장남', phone: '' },
  bride: { name: '한혜린', enName: 'Hye Lin', father: '한충열', mother: '김선자', relation: '장녀', phone: '' },

  /* ※ 관리자 페이지의 '청첩장 편집'에서 저장한 값이 있으면 그 값이 이 파일보다 우선합니다. */

  // 디자인 (편집기에서 고를 수 있습니다)
  style: {
    preset: 'burgundy',
    colors: { main: '#48161d', sub: '#e0ddd4', gold: '#B99A6A', char: '#34332F', heart: '#cec6bf' },
    fonts: { en: 'tagesschrift', ko: 'pretendard', type: 'tagesschrift' },   // 영문 Tagesschrift, 국문 프리텐다드(미디움·볼드·엑스트라볼드)
    reveal: true,                                  // 스크롤할 때 부드럽게 나타나기
    // 메인 화면 위치·크기 (관리자 편집기의 '위치 · 크기 조정'에서 슬라이더로 바꿀 수 있어요)
    layout: { heroTopY: 21, heroPhotoY: 33, heroPhotoH: 32, heroBottomY: 74.5, heroPhotoX: 50, heroPhotoFocusY: 50, heroPhotoZoom: 1, heroInfoGap: 0 }
  },

  // 섹션 순서 · 숨김 · 제목 바꾸기 (메인 화면은 항상 맨 위)
  sections: {
    order: ['greeting', 'parents', 'interview', 'story', 'gallery', 'video', 'date', 'location', 'rsvp', 'guestbook', 'account', 'wreath', 'notice', 'snaps', 'closing'],
    hidden: [],
    // 배경 톤: ivory(아이보리·화이트) | beige(베이지) | burgundy(버건디). 적지 않은 섹션은 아이보리·베이지 번갈아
    tones: { greeting: 'beige', parents: 'burgundy', interview: 'ivory', story: 'beige', gallery: 'ivory', video: 'burgundy',
             date: 'ivory', location: 'beige', rsvp: 'ivory', guestbook: 'burgundy', account: 'beige', wreath: 'ivory',
             notice: 'burgundy', snaps: 'ivory', closing: 'burgundy' },
    titles: {}                                     // 예: { greeting: { en: 'Invitation', ko: '초대의 글' } }
  },

  // 1. 오프닝 봉투
  opening: { enabled: true, line1: 'A WEDDING INVITATION FROM', line2: '', hint: 'OPEN THE INVITATION' },   // line2 비우면 영문 이름 (Min Woo & Hye Lin)

  // 2. 메인 화면 (버건디 배경 + 화이트 하트 안에 가로 사진)
  hero: {
    topText: 'We invite you\nto our wedding',     // 하트 안 사진 위 문구
    photo: 'assets/img/main.webp',                // photos/main.jpg (가로 사진, 3:2 권장) 를 넣으면 자동 생성
    bottomText: 'With love in\nour hearts',       // 하트 안 사진 아래 문구
    note: ''                                      // 하트 아래 버건디 영역의 추가 문구 (선택)
  },

  // 예식 일시 (한국 시간 기준)
  wedding: { date: '2027-05-15', time: '15:30' },

  venue: {
    name: '메리빌리아 더 프레스티지',
    hall: '',                                  // 홀 이름 (예: 컨벤션홀 / 가든홀)
    address: '경기도 수원시 권선구 세화로 116',
    tel: '',
    lat: '', lng: '',                          // 선택: 좌표를 넣으면 카카오맵 길찾기가 정확해집니다
    mapDrawn: true,                            // 다시 그린 약도 표시
    mapEmbed: false,                           // 실제 지도(구글) 함께 표시하려면 true
    mapQuery: '경기도 수원시 권선구 세화로 116', // 지도에서 찾을 주소
    mapImage: 'assets/img/map.webp',           // 선택: 예식장 공식 약도 이미지를 photos/map.jpg 로 넣으면 지도 아래에 함께 표시
    links: { naver: '', kakao: '' }            // 비워두면 예식장 이름으로 검색 링크가 만들어집니다
  },

  // 오시는 길 (줄 앞에 '## ' 를 붙이면 소제목, '일반 : 번호' 처럼 쓰면 앞부분이 굵게 표시됩니다)
  transport: [
    { type: '지하철', lines: ['1호선 · 수인분당선 · KTX 수원역', '2층 3번 출구에서 도보 8분', '(타임빌라스 수원(구 롯데몰) 맞은편)'] },
    { type: '버스', lines: [
      '수원역 환승센터(1승강장) 하차 / 평동 동남아파트 하차',
      '## 세화로 방면',
      '일반 : 22-1, 22-2, 42, 51, 400-1',
      '좌석 : 1004, 1004-1',
      '## 덕영대로 방면',
      '일반 : 2, 2-1, 2-2, 9, 9-1, 9-2, 10, 10-2, 10-5, 11-1, 13, 13-4, 15, 15-1, 36, 37, 39, 46-1, 47, 60, 66-4, 66, 82-2, 83-1, 88, 88-1, 92, 92-1, 660, 700-2, 720-2, 730, 777',
      '좌석 : 110, 909',
      '직행 : 1007, 2007, 7770, 8401, 8409',
      '공항 : 4100',
      '시외 : 3000, 8426, 8448, 8450, 8471, 8472, 8805, 9801, 9802',
      '마을 : 6-1, 6-3, 27-2, 31'
    ] },
    { type: '자가용', lines: ['내비게이션에 "경기도 수원시 권선구 세화로 116 (서둔동 389)"', '또는 "메리빌리아 더 프레스티지 웨딩홀" 입력'] },
    { type: '주차', lines: ['예식장 주차장 이용 (약 600대 수용)', '하객 2시간 무료 주차 제공'] }
  ],

  // 3. 인사말 (예시 문구)
  greeting: `봄빛이 고운 날,
서로 다른 길을 걸어온 두 사람이
같은 곳을 바라보며 한 걸음을 내딛으려 합니다.

저희의 새로운 시작을
가까이에서 축복해 주시면 감사하겠습니다.`,

  // 4. 부모님 손편지 (photos/letter-groom-parents.jpg 등으로 스캔본을 넣으세요)
  parentsLetters: [
    { from: '신랑 부모님이 전하는 편지', image: 'assets/img/letter-groom-parents.webp', text: '', seal: 'GROOM' },
    { from: '신부 부모님이 전하는 편지', image: 'assets/img/letter-bride-parents.webp', text: '', seal: 'BRIDE' }
  ],

  // 5. 인터뷰 (사진 + 손글씨 스캔 + 선택: 글로 적은 문답)
  interview: [
    { label: '신랑', photo: 'assets/img/interview-groom.webp', scan: 'assets/img/interview-groom-letter.webp',
      qa: [{ q: '결혼을 앞둔 소감은?', a: '' }] },
    { label: '신부', photo: 'assets/img/interview-bride.webp', scan: 'assets/img/interview-bride-letter.webp',
      qa: [{ q: '결혼을 앞둔 소감은?', a: '' }] }
  ],

  // 6. 만나게 된 이야기 (image 예: 'assets/img/story-1.webp')
  // 사진: photos/story-1.jpg 처럼 넣으면 자동으로 들어갑니다. 한 이야기에 사진을 더 넣으려면 photos 에 줄마다 경로를 적으세요
  //       (예: photos/story-1-2.jpg 를 올리고 'assets/img/story-1-2.webp')
  story: [
    { date: '20○○. ○○', title: '첫 만남', text: '', image: 'assets/img/story-1.webp', photos: [] },
    { date: '20○○. ○○', title: '연인이 된 날', text: '', image: 'assets/img/story-2.webp', photos: [] },
    { date: '20○○. ○○', title: '프러포즈', text: '', image: 'assets/img/story-3.webp', photos: [] },
    { date: '20○○. ○○', title: '결혼을 결심한 순간', text: '', image: 'assets/img/story-4.webp', photos: [] }
  ],

  // 7. 갤러리: photos/gallery 폴더에 사진을 넣으면 개수가 자동으로 계산됩니다 (최대 100장, 파일 이름 순서)
  gallery: { max: 100, placeholders: 6, view: 'slide' },   // view: 'slide'(잡지형 넘기기) | 'grid'(바둑판)

  // 8. 식전 영상: assets/video/main.mp4 파일을 넣거나, 유튜브 영상 ID를 적으세요 (유튜브가 우선)
  video: { src: 'assets/video/main.mp4', poster: 'assets/img/video-poster.webp', youtubeId: '' },

  // 배경음악: assets/audio 폴더에 bgm.mp3 (또는 bgm.mp4, bgm.m4a)를 넣으면 봉투를 여는 순간 재생됩니다
  bgm: { enabled: true, src: 'assets/audio/bgm.mp4', volume: 0.5 },

  // 11. 안내사항
  notices: [
    { title: '안내 제목', text: '내용을 입력해 주세요' }
  ],

  // 12. 참석 여부
  rsvp: {
    cardTitle: 'Will You Join Us?',   // 참석 여부 카드 맨 위 영문 제목
    deadline: '',            // 예: '2027-04-03' (비워두면 마감 안내 문구 없음)
    maxCompanions: 5,        // 본인을 제외한 동반 인원 최대치
    intro: '동시예식으로 진행되어 좌석과 식사를 미리 준비하고자 합니다.\n참석 여부를 알려주시면 감사하겠습니다.'
  },

  // 13. 마음 전하실 곳 + 연락처 (총 6명)
  accounts: {
    groom: [
      { role: '신랑', name: '', bank: '', number: '', phone: '' },
      { role: '신랑 아버지', name: '', bank: '', number: '', phone: '' },
      { role: '신랑 어머니', name: '', bank: '', number: '', phone: '' }
    ],
    bride: [
      { role: '신부', name: '', bank: '', number: '', phone: '' },
      { role: '신부 아버지', name: '', bank: '', number: '', phone: '' },
      { role: '신부 어머니', name: '', bank: '', number: '', phone: '' }
    ]
  },

  guestbookPublic: true,   // true = 하객도 방명록 글을 볼 수 있음

  // 15. 화환
  wreath: { text: '축하 화환을 보내실 분은 아래 정보를 참고해 주세요.', receiver: '', address: '', link: '', linkLabel: '화환 보내기' },

  // 16. 하객 스냅
  snaps: { note: '예식 날 찍어주신 사진을 나눠주세요.\n소중한 순간을 오래 간직하겠습니다.', maxFiles: 30 },

  // 17. 마무리 인사: 인생네컷 사진 4장 (photos/closing-1.jpg ~ closing-4.jpg 를 넣으세요) + 감사 인사
  closingBooth: {
    title: 'Thank you',
    photos: ['assets/img/closing-1.webp', 'assets/img/closing-2.webp', 'assets/img/closing-3.webp', 'assets/img/closing-4.webp']
  },
  closing: `바쁘신 와중에도 저희의 새로운 시작을
축하해 주신 모든 분들께 진심으로 감사드립니다.

보내주신 따뜻한 마음 오래도록 간직하며
서로 아끼고 배려하며 예쁘게 살겠습니다.`,

  // 공유 (카카오톡 공유 카드)
  share: {
    kakaoKey: 'ee41fcd84d9ddba132d632a930d00697',                              // Kakao Developers의 JavaScript 키
    title: '',                                 // 비워두면 '신랑 ♥ 신부 결혼합니다'
    description: '',                           // 비워두면 예식 일시와 장소
    image: 'assets/img/og.jpg'                 // photos/og.jpg 를 넣으면 자동 생성 (가로 1200 x 세로 630 권장)
  },

  /* ---------- 연동 설정 (안내서의 순서대로 채우세요) ---------- */
  backend: {
    // Firebase 콘솔 > 프로젝트 설정 > 내 앱 > firebaseConfig 값을 그대로 붙여넣으세요.
    // apiKey가 비어 있으면 '미리보기 모드'로 동작합니다 (이 브라우저에만 저장).
    firebase: {
      apiKey: 'AIzaSyCYyBh1plfw86WCjrR6UXQqp_ZS_ugN5VQ',
      authDomain: 'wedding-eae7b.firebaseapp.com',
      projectId: 'wedding-eae7b',
      storageBucket: 'wedding-eae7b.firebasestorage.app',
      messagingSenderId: '9009896207',
      appId: '1:9009896207:web:5b0e05cf637dba9288fc7a'
    },
    // apps-script/Code.gs 를 웹 앱으로 배포한 주소 (하객 스냅 → 구글 드라이브)
    driveUploadUrl: 'https://script.google.com/macros/s/AKfycbxcqV2BDQEk87t4WIPDJSHxteElorfPy4XsLbzte6uLfHblX4Gz6rB60ANxLOC6Utni/exec',
    // 관리자 페이지에서 바로 열 드라이브 폴더 주소
    driveFolderUrl: 'https://drive.google.com/drive/folders/1WwZ2IHip9w_7Cg0FJJ72CmAHRH2_Bo6b'
  }
};
