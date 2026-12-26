/* 맹그라미 업무 허브 — NAS 저장 서버
   QNAP Container Station 에서 실행합니다. (node:22-alpine, 추가 설치 없음)

   하는 일
     1. QNAP 계정 확인 (허브 로그인)         POST /auth
     2. 허브 데이터 읽기·쓰기 (구글 시트 대신)  POST /rpc
     3. 외부 공개 기능 (정산 정보 제출 폼)     POST /public
     4. 구글 시트 → NAS 한 번 옮기기          POST /import
     5. NAS 파일 (Claude 커넥터)              POST /rpc nas.* , /xfer/up · /xfer/down (1회용 주소)
     6. 세무 자료 → MGRM-Doc (엑셀)          POST /rpc taxdoc.* + 매월 자동
     7. 컬러 다이어리 연동 (1.18.0)            GET /diary/projects · /diary/sources · /diary/file, POST /diary/pdf
     8. 자료 찾기 (1.22.0)                    POST /rpc find.* — 서버 파일 목록 검색·미리보기·내려받기 (관리자·PD)
     9. 납품 폴더 (1.23.0)                    Web/delivery/<프로젝트키>/ 파일 → 납품 페이지에서 비밀번호 확인 뒤 1회용 주소로 받기
    10. 업무 도우미 (1.24.0)                  견적서 PDF → 의뢰 폴더 00_ADMIN/01_CONTRACT_견적계약, 거래처 연락처(전화·메모),
                                              촬영 회차 장비 체크, 홈 '오늘·내일'(calendar.agenda — MGRM 캘린더 전부 읽기)
    11. 세금계산서 자동 등록 (1.28.0)         홈택스 목록 엑셀 → 매출·매입(승인번호로 중복 막음, 거래처 자동 등록)
                                              메일 알림 → '계산서메일' (Gmail 읽기 전용, 워크스페이스 도메인 전체 위임 필요, 30분마다)
    12. 문진 현장 DIT 나눔 (1.28.0 PR) + 세금계산서 자동 등록을 한 파일로 합침 (1.29.0)
    13. 자료 받기 (1.30.0)                    프로젝트 명단의 사람마다 업로드 링크 hub.mgrm.kr/up/<토큰> → /inbox/up (조각·이어 올리기)
                                              → 1. 의뢰/<프로젝트 폴더>/20_IN/28_INBOX_수신함/<날짜>_<보낸사람>/
    14. 리뷰·납품을 프로젝트 폴더에서 (1.31.0) 의뢰 폴더 40_OUT/41_REVIEW → Web/review/<코드> 바로가기(심볼릭 링크)로 NAS 웹 서버가 그대로 재생
                                              의뢰 폴더 40_OUT/43_DELIVERY → 납품 페이지 1회용 주소 (링크 'prj:<경로>') · 예전 Web/review·Web/delivery 도 그대로
    15. 구글 연락처 양방향 (1.32.0)           허브 연락처(사람) ↔ 회사 구글 계정 연락처('맹그라미 허브' 라벨) → 아이폰·안드로이드
                                              관리 콘솔 도메인 전체 위임에 https://www.googleapis.com/auth/contacts 범위 추가 필요
    16. 시안 확인 (1.33.0)                    의뢰 폴더 10_PRE/14_DESIGN_시안/<차수>/<시안>/01_장면.png(+.mp4) → hub.mgrm.kr/s/<키>
                                              장면별 의견 · 전체 의견 · 최종 시안 승인(승인하면 잠김). 그림은 Web/proposal/<키> 바로가기로 NAS 웹 서버가 내보냄
    17. 작업 순서 옮기기 (1.34.0)            프로젝트 방 작업 탭에서 끌어서 순서 바꾸기 · 다른 단계(프리·프로덕션·포스트)로 옮기기 → task.order
    18. 견적서 서버에서 만들기 (1.35.0)        Claude 커넥터 hub_quote → quote.save(render) · quote.list · quote.link
                                              레이아웃은 허브 화면과 같은 quote-layout.js · 파일은 HubData/quote-lib/
    19. 견적서 양식 고르기 (1.36.0)          layout: mgrm(MGRM-E 견적서 양식 · 기본 · 직인) / form(예전 엑셀 양식 · 직인) / brand(1.0.0 디자인)
                                              항목 group(구분) · 담당 · 부제 · 조건 칸 추가. quote-lib 에 직인·글꼴 4개 더 (없으면 직인 없이·굵은 글꼴로)
    20. 기존 견적서 등록 (1.37.0)            quote.import — 허브 밖에서 만든 견적서 PDF 를 그대로 두고 기록만 허브 '견적서' 에 연결 (양식 '기존')
    21. 지우기는 QNAP 휴지통으로 (1.38.0)    nas.trash·덮어쓰기 → 공유 폴더의 @Recycle/원래경로 (휴지통이 꺼진 공유 폴더만 예전처럼 _to_delete)

    22. 묶음 리뷰 (1.39.0)                    리뷰 여러 개를 링크 하나(mgrm.kr/review-all.html?g=<키>)로. 리뷰·코멘트는 그대로 두고 묶음만 얹음
                                              영상을 바꾸면 전 버전을 '이전버전' 에 남김 · 클라이언트가 고친 코멘트는 '남은 코멘트' 로 셈
                                              1.39.1: 파일이 없는 옛 버전은 버튼을 숨김 (기록은 그대로 — 파일을 되살리면 다시 보임)
    23. 홈 날씨 (1.39.0)                      weather — Open-Meteo 예보 (안동), 1시간 기억
    24. DI컴퓨터 켜기 (1.40.0)               pc.wake — 사무실 홈어시스턴트 웹훅을 부름 (관리자만 · 켜기만)

   Cloudflare 터널을 통해 hub.mgrm.kr Worker 만 접근합니다.
   모든 요청은 비밀 열쇠(STORE_TOKEN)가 있어야 하고,
   누가 요청했는지(아이디·역할)는 Worker 가 확인한 뒤 붙여 보냅니다.

   기존 앱스스크립트(Code.gs, 원천징수 자료관리)의 동작을 그대로 옮겼습니다.
   시트 탭 이름·열 이름도 같아서, 나중에 엑셀로 내보내도 같은 모양입니다. */
'use strict';
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const VERSION = 'hub-store 1.40.0';
const HA_URL = process.env.HA_URL || 'http://192.168.0.46';   // 사무실 홈어시스턴트 (DI컴퓨터 켜기)
const PORT = +(process.env.PORT || 8080);
const DATA = path.resolve(process.env.DATA_DIR || '/data');
const TOKEN = process.env.STORE_TOKEN || '';
const DATA_KEY = process.env.DATA_KEY || '';          // 개인키를 디스크에 잠가 두는 열쇠
const QNAP_URL = process.env.QNAP_URL || '';
/* 그룹 파일: 쉼표로 여러 경로를 주면 앞에서부터 읽히는 파일을 씁니다.
   QNAP 은 /etc/group 을 통째로 갈아끼우므로 파일 하나를 마운트하면 옛 내용이 남습니다.
   → 폴더(/etc/config)를 마운트하고 그 안의 group 을 읽는 것이 안전합니다. */
const GROUP_FILES = String(process.env.GROUP_FILE || '/qnap/config/group,/qnap/group')
  .split(',').map((x) => x.trim()).filter(Boolean);
function readGroupFile_() {
  for (const p of GROUP_FILES) {
    try { const t = fs.readFileSync(p, 'utf8'); if (t) return t; } catch {}
  }
  return '';
}
const ADMIN_GROUP = process.env.HUB_ADMIN_GROUP || 'hub-admin';
const STAFF_GROUP = process.env.HUB_STAFF_GROUP || 'hub-staff';
const BLOCKED_USERS = ['admin'];                      // QNAP 기본 관리자는 허브 로그인 금지
const MAX_BYTES = 9 * 1024 * 1024;

for (const [k, v] of [['STORE_TOKEN', TOKEN], ['DATA_KEY', DATA_KEY]]) {
  if (v.length < 32) { console.error(`${k} 가 비어 있거나 너무 짧아요 (32자 이상).`); process.exit(1); }
}
if (!QNAP_URL) console.warn('QNAP_URL 이 비어 있어요 — 로그인이 동작하지 않습니다.');

fs.mkdirSync(path.join(DATA, 'files'), { recursive: true });
fs.mkdirSync(path.join(DATA, '백업'), { recursive: true });
process.umask(0o007);

// ══════════════════════════════════════════ 저장소 (SQLite)
const db = new DatabaseSync(path.join(DATA, 'hub.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS rows (
    pos   INTEGER PRIMARY KEY AUTOINCREMENT,
    sheet TEXT NOT NULL,
    data  TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS rows_sheet ON rows(sheet, pos);
  CREATE TABLE IF NOT EXISTS log (
    at TEXT NOT NULL, user TEXT, role TEXT, action TEXT, ip TEXT, ok INTEGER
  );
`);

/* 시트(탭) 구조 — Code.gs 의 SHEETS 와 같습니다 */
const SHEETS = {
  '설정':   ['키', '값'],
  '초대':   ['토큰', '라벨', '역할', '만료', '생성', '사용', '정원', '제출수', '차단'],
  '제출함': ['제출ID', '수신시각', '구분', '토큰', '라벨', '파일ID', '크기', '상태'],
  '인력':   ['ID', '성명', '역할', '은행', '예금주', '계좌표시', '봉투ID',
             '업종코드', '동의일', '활성', '등록일', '소득구분', '지문'],
  '거래처': ['ID', '상호', '사업자번호', '대표자', '업태', '종목', '주소',
             '담당자', '이메일', '은행', '예금주', '계좌표시', '봉투ID', '등록일', '전화', '메모', '구분'],
  '프로젝트': ['ID', '이름', '클라이언트', '활성', '단계', '시작일', '마감일',
             '계약금액', '담당', '메모', '등록일', '코드', '폴더', '회차표',
             '예산계획'],   // 예산계획: [{cat, amount}] JSON (1.26.0 예산 탭)
  // 프로젝트 방 '기록' 탭 (1.26.0) — 허브에서 한 일. 코멘트·수령·파일 같은 바깥 일은 볼 때 모아서 붙임
  '프로젝트기록': ['ID', '프로젝트ID', '시각', '누가', '종류', '내용'],
  // 연락처 · 사람 (1.27.0) — 회사가 아는 모든 사람을 한 번씩. 프리랜서(인력)·거래처 담당·테이크 체크 명단과 이어 둠
  '사람':         ['ID', '이름', '소속', '전화', '메일', '거래처ID', '인력ID', '메모', '등록일'],
  // 구글 연락처 연결 (1.32.0) — 허브 사람 ↔ 구글 연락처 리소스. 상태 '구글삭제' = 폰에서 지움 (다시 넣지 않음)
  '구글연락처':   ['사람ID', '리소스', 'etag', '해시', '구글해시', '상태', '시각'],
  // 프로젝트마다 연결된 사람 (쪽: 클라이언트 | 스태프)
  '프로젝트사람': ['ID', '프로젝트ID', '사람ID', '맡은일', '쪽', '등록일'],
  '회차':   ['ID', '프로젝트ID', '회차', '날짜', '장소', '주소', '집합', '내용', '상태', '등록일', '장비'],
  // 견적서 (1.24.0) — 항목은 JSON 으로 두고 다시 고쳐 새 버전으로 저장
  '견적서': ['ID', '프로젝트ID', '버전', '일자', '받는곳', '제목', '항목', '부가세', '비고', '공급가액', '합계', '파일', '작성자', '등록일', '유효기간',
            '양식', '담당', '부제', '조건', '원래번호'],   // 1.36.0 양식 mgrm|form|brand(|기존 1.37.0) · 조건 [{k,v}] JSON · 원래번호 = 허브 밖에서 만든 견적서 번호
  '작업':   ['ID', '프로젝트ID', '단계', '제목', '담당', '마감일', '완료', '순서', '등록일', '캘린더',
             '시작일', '캘린더이름'],
  '지급':   ['ID', '인력ID', '성명', '지급일', '귀속월', '프로젝트', '역할',
             '지급액', '소득세', '지방소득세', '실지급', '소액부징수', '상태', '메모', '등록일',
             '소득구분', '소득금액', '프로젝트ID'],   // 프로젝트ID (1.26.0): 비면 프로젝트 이름으로 찾음, -1 은 '연결 안 함'
  '게시판': ['ID', '분류', '제목', '내용', '작성자', '작성일', '수정일', '고정'],
  '금고':   ['ID', '분류', '이름', '봉투ID', '메모', '수정일', '등록일'],
  '캘린더': ['키', '제목', '날짜', '캘린더', '이벤트ID', '동기시각', '지문'],
  '매출':   ['ID', '일자', '프로젝트', '거래처', '항목', '공급가액', '부가세', '합계',
             '발행상태', '발행일', '입금일', '증빙', '메모', '등록일', '프로젝트ID', '승인번호', '사업자번호'],
  '매입':   ['ID', '일자', '프로젝트', '거래처', '분류', '항목', '공급가액', '부가세', '합계',
             '증빙', '공제여부', '메모', '등록일', '프로젝트ID', '승인번호', '사업자번호'],
  // 메일로 온 세금계산서 알림 (1.28.0) — 금액은 메일에 없을 때가 많아 비어 있을 수 있음
  '계산서메일': ['ID', '메일ID', '받은때', '제목', '보낸곳', '방향', '거래처', '사업자번호', '작성일',
             '공급가액', '세액', '합계', '링크', '상태', '연결ID', '등록일'],
  '급여자': ['ID', '성명', '구분', '기본급여', '기본소득세', '메모', '활성', '등록일',
             '국민연금', '건강보험', '고용보험'],
  '급여':   ['ID', '지급연월', '급여자ID', '성명', '지급액', '소득세', '지방소득세', '메모', '등록일',
             '국민연금료', '건강보험료', '장기요양료', '고용보험료'],
  '원천세': ['지급연월', '귀속연월', '사업소득인원', '사업소득지급액', '사업소득세',
             '근로소득인원', '근로소득지급액', '근로소득세', '소득세합계', '지방소득세',
             '홈택스신고일', '위택스신고일', '메모', '기록일',
             '기타소득인원', '기타소득지급액', '기타소득세'],
  // ── 컬러리버브 리뷰·납품·문진·문의 (예전 앱스스크립트 v2.4 와 같은 열)
  '리뷰프로젝트': ['키', '작품명', '버전', '영상주소', '비밀번호', '만료일', 'FPS', '활성',
             '납품허용', '납품안내', '납품만료', '메모', '등록일', '컬러링크', '허브프로젝트',
               '묶음', '이전버전'],   // 컬러링크: 컬러 다이어리 공유 링크 (1.18.0) · 허브프로젝트: 허브 프로젝트 ID (1.25.0 프로젝트 방)
  // 묶음 리뷰 (1.39.0) — 링크 하나로 리뷰 여러 개. 비밀번호·만료일은 묶음 것만 봄. 이전버전: [{ver, src, at}] JSON
  '리뷰묶음':   ['키', '제목', '비밀번호', '만료일', '활성', '허브프로젝트', '등록일'],
  '리뷰코멘트': ['접수시각', '프로젝트키', '작품명', '버전', '타임코드', '초', '작성자', '내용', '처리', '코멘트ID', '읽음'],
  '납품파일': ['ID', '프로젝트키', '파일명', '구분', '규격', '용량', '체크섬', '링크', '활성'],
  '납품기록': ['최근수령', '프로젝트키', '작품명', '이름', '소속', '받은파일', '횟수', '최초수령', '읽음'],
  '문진':   ['접수번호', '접수시각', '담당자', '회사명', '연락처', '이메일',
             '프로젝트명', '작업 종류', '영상 종류', '러닝타임', '컷 수', '게재처', '편집 상태',
             '납품 희망일', '중간 확인일',
             // 현장 DIT 문진 (1.28.0) — 작업 종류: 색보정 / 현장 DIT / 현장 DIT + 색보정
             '촬영 시작일', '촬영 종료일', '총 촬영 회차', '촬영 지역', '카메라 기종·대수', '녹화 포맷',
             '하루 촬영 분량', '백업 사본 수', '저장장치 준비', '편집용 파일', '편집 프로그램',
             '라이브 그레이딩', '현장 모니터', '무선 송출', '현장 룩 방향', '테이크 체크', '현장 여건',
             '카메라 기종', '촬영 포맷', '프레임레이트', '해상도',
             '현장 LUT', '멀티 카메라', '편집본 형태', '자막·CG', '촬영 담당자 연락처',
             '레퍼런스 링크', '레퍼런스에서 좋았던 점', '피하고 싶은 느낌',
             '피부톤', '브랜드색', '브랜드색 기준', '기존 시리즈', '기존 영상 링크',
             '최종 전달처', '규격서', '추가 버전', '최종 결정권자', '피드백 담당자', '감수 방식', '리뷰 환경', '기타 참고사항',
             '동의: 소스 보관', '동의: 수정 범위', '_유입경로', '_lang', '진행 상태', '읽음', '메모'],
  '문의':   ['접수번호', '접수시각', '이름/회사', '이메일', '문의 분야', '내용', '_유입경로', '진행 상태', '읽음', '메모'],
  // ── 테이크 체크 (구 스크립터 클립 확인, 1.5.0~)
  '스크립터':       ['키', '프로젝트ID', '작품명', '폴더', '스크립터비번', '보기비번', '활성', '만료일', '메모', '등록일'],
  '스크립터클립':   ['키', '회차폴더', '클립', '씬', '컷', '테이크', '상태', '메모', '수정자', '수정시각'],
  '스크립터코멘트': ['ID', '키', '회차폴더', '클립', '작성자', '내용', '작성시각', '기기', '읽음'],
  // 1.6.0: 사람마다 이름 + 비밀번호 (이름이 곧 아이디). 페이지의 스크립터비번·보기비번은 더 이상 안 씀
  '스크립터명단':   ['ID', '키', '이름', '역할', '비번', '활성', '등록일', '마지막접속', '소속', '키컷', '다운로드', '사람ID'],   // 사람ID: 연락처의 그 사람 (1.27.0)   // 다운로드: 원본 클립 받기 허락 (1.21.0)
  // 키컷 리뷰 (1.13.0) — 테이크 체크 페이지(키)마다
  '키컷':           ['ID', '키', '회차폴더', '클립', '씬', '컷', '테이크', '상태', '상태자', '상태시각', '메모', '등록일',
                    '타임코드', '보낸이'],   // 1.19.0: 테이크 체크에서 멈춘 장면의 TC · 보낸 사람
  '키컷버전':       ['ID', '키', '키컷ID', '슬롯', '버전', '파일', '올린이', '올린시각'],
  '키컷코멘트':     ['ID', '키', '키컷ID', '작성자', '내용', '작성시각'],
  // 1.7.0: 접속·재생 기록 (같은 사람·같은 클립 재생은 10분 안이면 한 번만, 90일 지나면 자동 삭제)
  '스크립터기록':   ['키', '이름', '종류', '회차폴더', '클립', '시각', 'IP', '기기'],
  // 회사 서류 보내기 (1.15.0) — 사업자등록증·통장사본을 링크로 보냄
  '회사서류':       ['ID', '이름', '파일', '종류', '크기', '순서', '올린시각'],
  '서류링크':       ['ID', '토큰', '받는곳', '서류', '도장', '만료', '만든이', '만든시각', '열람', '내려받기', '마지막열람', '닫음'],
  '서류기록':       ['링크ID', '시각', '동작', '서류', 'IP', '기기'],
  // NAS 파일 (1.16.0) — Claude 커넥터가 한 파일 작업 기록, 휴지통(@Recycle, 1.38.0 전에는 _to_delete)으로 옮긴 것
  'NAS기록':        ['시각', '누가', '동작', '경로', '대상', '결과', '메모'],
  'NAS휴지통':      ['ID', '원래경로', '휴지통경로', '시각', '누가', '이유', '되돌림'],
  // 자료 받기 (1.30.0) — 프로젝트 명단의 사람마다 업로드 링크(hub.mgrm.kr/up/<토큰>) → 의뢰 폴더 20_IN/28_INBOX_수신함
  '업로드링크':     ['ID', '토큰', '프로젝트ID', '사람ID', '받는사람', '소속', '비밀번호', '만료', '만든이', '만든시각', '닫음', '올린수', '올린용량', '마지막업로드'],
  '업로드기록':     ['ID', '링크ID', '프로젝트ID', '시각', '보낸사람', '소속', '파일수', '용량', '폴더', '메모', '읽음'],
  // 시안 확인 (1.33.0) — 링크(hub.mgrm.kr/s/<키>)마다 의뢰 폴더 10_PRE/14_DESIGN_시안/<폴더> 를 보여 줌
  '시안링크':       ['ID', '키', '프로젝트ID', '제목', '폴더', '비밀번호', '만료일', '활성', '안내', '보일시안', '만든이', '등록일'],
  // 장면 비우면 '전체 의견'. 토큰: 쓴 사람 브라우저만 자기 의견을 지울 수 있게 (해시)
  '시안코멘트':     ['ID', '키', '시안', '장면', '이름', '소속', '내용', '시각', '처리', '읽음', '토큰', 'IP'],
  // 상태: 승인 | 취소됨 (관리자가 잠금을 풀면 기록은 남기고 '취소됨')
  '시안승인':       ['ID', '키', '시안', '이름', '소속', '메모', '시각', 'IP', '기기', '상태', '취소', '읽음'],
};
const VIDEO_BASE = process.env.VIDEO_BASE || 'https://mgrm.myqnapcloud.com:8081/review/';
/* 리뷰 영상 올리기: 허브에서 올린 파일을 이 폴더에 저장합니다.
   QNAP 웹 서버가 이 폴더를 VIDEO_BASE 주소로 내보내야 합니다 (예: Web 공유 폴더의 review). */
const REVIEW_DIR = process.env.REVIEW_DIR || '/web/review';
const REVIEW_BASE = process.env.REVIEW_BASE || 'https://mgrm.kr/review.html?p=';
const GROUP_BASE = process.env.GROUP_BASE || REVIEW_BASE.replace(/review\.html\?p=$/, 'review-all.html?g=');
const DELIVERY_BASE = process.env.DELIVERY_BASE || 'https://mgrm.kr/delivery.html?p=';
/* 납품 폴더 (1.23.0): Web/delivery/<프로젝트키>/ — 파일을 넣고 허브에서 골라 연결하면,
   클라이언트는 납품 페이지에서 비밀번호가 맞을 때만 12시간짜리 1회용 주소(hub.mgrm.kr/f/…)로 받습니다.
   QNAP 웹 서버로 바로 열리지 않게 이 폴더에 .htaccess(접근 막기)를 둡니다. */
const DELIVERY_DIR = path.resolve(process.env.DELIVERY_DIR || path.join(path.dirname(REVIEW_DIR), 'delivery'));
const HUB_ORIGIN = process.env.HUB_ORIGIN || 'https://hub.mgrm.kr';

const Q = {
  all: db.prepare('SELECT pos, data FROM rows WHERE sheet = ? ORDER BY pos'),
  ins: db.prepare('INSERT INTO rows (sheet, data) VALUES (?, ?)'),
  upd: db.prepare('UPDATE rows SET data = ? WHERE pos = ?'),
  del: db.prepare('DELETE FROM rows WHERE pos = ?'),
  wipe: db.prepare('DELETE FROM rows WHERE sheet = ?'),
  log: db.prepare('INSERT INTO log (at, user, role, action, ip, ok) VALUES (?, ?, ?, ?, ?, ?)'),
};

/** 시트 전체를 객체 배열로. 각 행에 _pos(행 번호 대신)가 붙습니다. */
function rows_(name) {
  return Q.all.all(name).map((r) => Object.assign(JSON.parse(r.data), { _pos: r.pos }));
}
function clean_(o) { const c = Object.assign({}, o); delete c._pos; return c; }
/** 배열(appendRow 형식) → 열 이름 객체 */
function obj_(name, arr) {
  const o = {};
  SHEETS[name].forEach((h, i) => { o[h] = arr[i] === undefined ? '' : arr[i]; });
  return o;
}
function append_(name, arrOrObj) {
  const o = Array.isArray(arrOrObj) ? obj_(name, arrOrObj) : arrOrObj;
  return Number(Q.ins.run(name, JSON.stringify(clean_(o))).lastInsertRowid);
}
function save_(row) { Q.upd.run(JSON.stringify(clean_(row)), row._pos); }
function remove_(row) { Q.del.run(row._pos); }
function patch_(row, set) {
  Object.keys(set).forEach((k) => { if (set[k] !== undefined) row[k] = set[k]; });
  save_(row);
}
function nextId_(name) {
  let m = 0;
  rows_(name).forEach((x) => { m = Math.max(m, Number(x.ID) || 0); });
  return m + 1;
}
function tx_(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

function cfgGet_(key) {
  const f = rows_('설정').find((r) => String(r['키']) === key);
  return f ? String(f['값']) : '';
}
function cfgSet_(key, value) {
  const f = rows_('설정').find((r) => String(r['키']) === key);
  if (f) patch_(f, { '값': value });
  else append_('설정', [key, value]);
}

// ══════════════════════════════════════════ 봉투 파일 (암호화된 JSON)
/* 봉투는 브라우저에서 이미 공개키로 잠근 상태로 들어옵니다.
   파일 ID 는 영문·숫자·_·- 만 씁니다 (구글 드라이브 ID 도 그대로 들어감). */
const ID_RE = /^[A-Za-z0-9_-]{6,80}$/;
function fileCreate_(text) {
  const id = 'n' + crypto.randomBytes(12).toString('hex');
  fs.writeFileSync(path.join(DATA, 'files', id + '.json'), text);
  return id;
}
function fileRead_(id) {
  if (!ID_RE.test(String(id))) throw new Error('잘못된 파일 ID 입니다.');
  return fs.readFileSync(path.join(DATA, 'files', id + '.json'), 'utf8');
}
function fileTrash_(id) {
  if (!ID_RE.test(String(id))) return;
  const src = path.join(DATA, 'files', id + '.json');
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(path.join(DATA, 'files', '_삭제됨'), { recursive: true });
  fs.renameSync(src, path.join(DATA, 'files', '_삭제됨', id + '_' + Date.now() + '.json'));
}

// ══════════════════════════════════════════ 개인키 (관리자 전용)
/* 원래는 관리자 비밀번호로만 열리던 개인키입니다.
   이제는 NAS 에 DATA_KEY 로 잠가 두고, 관리자 그룹으로 로그인한 사람에게만 내려줍니다. */
function seal_(text) {
  const key = crypto.createHash('sha256').update(DATA_KEY).digest();
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString('base64')).join('.');
}
function unseal_(s) {
  const [iv, tag, ct] = String(s).split('.').map((x) => Buffer.from(x, 'base64'));
  const key = crypto.createHash('sha256').update(DATA_KEY).digest();
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]).toString('utf8');
}
function keystore_() {
  const sealed = cfgGet_('privSealed');
  return { pub: cfgGet_('pub'), pkcs8: sealed ? unseal_(sealed) : '' };
}

// ══════════════════════════════════════════ 날짜 도우미
function kst_(d) {
  const t = new Date((d ? new Date(d) : new Date()).getTime() + 9 * 3600e3);
  return t.toISOString();   // 끝의 Z 는 무시하고 앞부분만 씀
}
const nowStr_ = () => kst_().slice(0, 16).replace('T', ' ');           // yyyy-MM-dd HH:mm
const stamp_ = () => kst_().slice(0, 19).replace(/[-:]/g, '').replace('T', '_');
function fmt_(v) {
  if (!v) return '';
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return kst_(s).slice(0, 16).replace('T', ' ');
  return s;
}
function ym_(v) {
  if (!v) return '';
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return kst_(s).slice(0, 7);
  const m = s.match(/^(\d{4})[-\/.]?(\d{1,2})/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) : s;
}
function ymd_(v) {
  if (!v) return '';
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return kst_(s).slice(0, 10);
  return s.slice(0, 10);
}
const isTrue_ = (v) => v === true || String(v).toUpperCase() === 'TRUE';
const notFalse_ = (v) => v !== false && String(v).toUpperCase() !== 'FALSE';

// ══════════════════════════════════════════ QNAP 로그인
const fails = new Map();   // 키(아이디·IP) → { n, until }
const LOCK_N = 5, LOCK_MS = 15 * 60e3;

function lockedFor_(k) {
  const f = fails.get(k);
  if (!f) return 0;
  if (f.until && f.until > Date.now()) return f.until - Date.now();
  if (f.until && f.until <= Date.now()) fails.delete(k);
  return 0;
}
function failed_(k) {
  const f = fails.get(k) || { n: 0, until: 0 };
  f.n += 1;
  if (f.n >= LOCK_N) { f.until = Date.now() + LOCK_MS; f.n = 0; }
  fails.set(k, f);
}

/** QNAP 그룹 파일에서 이 계정이 어느 허브 그룹에 들어 있는지 */
function groupsOf_(user) {
  let text = '';
  text = readGroupFile_(); if (!text) return [];
  const u = String(user).toLowerCase();
  return text.split('\n').map((l) => l.split(':')).filter((p) => p.length >= 4)
    .filter((p) => p[3].split(',').map((x) => x.trim().toLowerCase()).includes(u))
    .map((p) => p[0]);
}
function roleOf_(user) {
  const g = groupsOf_(user);
  if (g.includes(ADMIN_GROUP)) return 'admin';
  if (g.includes(STAFF_GROUP)) return 'pd';
  return '';
}
/** 허브 그룹 구성원 목록 (계정 화면 표시용) */
function members_() {
  let text = '';
  text = readGroupFile_(); if (!text) return [];
  const out = [];
  text.split('\n').map((l) => l.split(':')).filter((p) => p.length >= 4).forEach((p) => {
    const role = p[0] === ADMIN_GROUP ? 'admin' : p[0] === STAFF_GROUP ? 'pd' : '';
    if (!role) return;
    p[3].split(',').map((x) => x.trim()).filter(Boolean).forEach((u) => {
      if (!out.some((o) => o.userId === u)) out.push({ userId: u, role });
      else if (role === 'admin') out.find((o) => o.userId === u).role = 'admin';
    });
  });
  return out;
}

/** QNAP authLogin.cgi 로 아이디·비밀번호 확인
    QNAP_URL 에 여러 주소를 쉼표로 적을 수 있고(예: http://ip:8080,https://ip:443),
    앞에서부터 차례로 시도합니다. 거절 사유는 로그에 남깁니다(비밀번호는 안 남김). */
function qnapOnce_(base, user, pw) {
  return new Promise((resolve, reject) => {
    const body = new URLSearchParams({ user, pwd: Buffer.from(pw, 'utf8').toString('base64'),
      serviceKey: '1', remme: '0', client_app: 'mgrm-hub' }).toString();
    const u = new URL(base.replace(/\/+$/, '') + '/cgi-bin/authLogin.cgi');
    const lib = u.protocol === 'https:' ? https : http;
    const req = lib.request(u, { method: 'POST', timeout: 10000, rejectUnauthorized: false,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded',
                 'Content-Length': Buffer.byteLength(body), 'User-Agent': 'mgrm-hub' } }, (res) => {
      let t = '';
      res.on('data', (c) => { t += c; });
      res.on('end', () => {
        const tag = (n) => ((t.match(new RegExp(`<${n}>(?:<!\\[CDATA\\[)?([^<\\]]*)`)) || [])[1] || '');
        const passed = tag('authPassed') === '1';
        const sid = tag('authSid');
        if (passed && sid) {
          try {
            lib.get(new URL(base.replace(/\/+$/, '') + '/cgi-bin/authLogin.cgi?logout=1&sid=' +
              encodeURIComponent(sid)), { rejectUnauthorized: false }, (r) => r.resume()).on('error', () => {});
          } catch {}
        }
        const info = { status: res.statusCode, authPassed: tag('authPassed'), errorValue: tag('errorValue'),
          need_2sv: tag('need_2sv'), pw_status: tag('pw_status'), is_booting: tag('is_booting'),
          head: passed ? '' : t.replace(/\s+/g, ' ').slice(0, 300) };
        resolve({ passed, need2sv: tag('need_2sv') === '1' || /need_2sv>1|2sv/i.test(t) && !passed,
                  name: tag('username') || user, info, base });
      });
    });
    req.on('timeout', () => req.destroy(new Error('NAS 응답 시간 초과')));
    req.on('error', reject);
    req.end(body);
  });
}
async function qnapCheck_(user, pw) {
  const bases = QNAP_URL.split(',').map((s) => s.trim()).filter(Boolean);
  if (!bases.length) throw new Error('NAS 설정(QNAP_URL)이 비어 있습니다.');
  let last = null, lastErr = null;
  for (const base of bases) {
    try {
      const r = await qnapOnce_(base, user, pw);
      console.log(`[auth] ${user} @ ${base} →`, JSON.stringify(r.info));
      if (r.passed || r.need2sv) return r;
      last = r;
    } catch (e) { lastErr = e; console.log(`[auth] ${user} @ ${base} → 연결 실패: ${e.message}`); }
  }
  if (last) return last;
  throw lastErr || new Error('NAS 에 연결하지 못했습니다.');
}

async function auth_(b) {
  const user = String(b.user || '').trim();
  const pw = String(b.pw || '');
  const ip = String(b.ip || '');
  if (!user || !pw) return { ok: false, error: '아이디와 비밀번호를 입력하세요.' };
  const kU = 'u:' + user.toLowerCase(), kI = 'i:' + ip;
  const wait = Math.max(lockedFor_(kU), ip ? lockedFor_(kI) : 0);
  if (wait) return { ok: false, error: `여러 번 틀려 잠시 잠겼습니다. ${Math.ceil(wait / 60e3)}분 뒤에 다시 시도하세요.` };

  const deny = (msg) => { failed_(kU); if (ip) failed_(kI); log_(user, '', 'login', ip, false);
                          return { ok: false, error: msg }; };
  if (BLOCKED_USERS.includes(user.toLowerCase())) {
    return deny('이 계정으로는 허브에 로그인할 수 없습니다. 개인 계정을 쓰세요.');
  }
  let r;
  try { r = await qnapCheck_(user, pw); }
  catch (e) { return { ok: false, error: 'NAS에 확인하지 못했습니다: ' + e.message }; }
  if (r.need2sv) return deny('2단계 인증이 켜진 계정은 아직 허브 로그인을 지원하지 않습니다.');
  if (!r.passed) return deny('아이디 또는 비밀번호가 올바르지 않습니다.');
  const role = roleOf_(user);
  if (!role) return deny(`허브 사용 권한이 없는 계정입니다. QNAP에서 '${ADMIN_GROUP}' 또는 '${STAFF_GROUP}' 그룹에 넣어 주세요.`);
  fails.delete(kU);
  log_(user, role, 'login', ip, true);
  return { ok: true, user, name: r.name || user, role };
}

function log_(user, role, action, ip, ok) {
  try { Q.log.run(nowStr_(), user || '', role || '', action || '', ip || '', ok ? 1 : 0); } catch {}
}

// ══════════════════════════════════════════ 공개 기능 (로그인 없음)
function checkToken_(token) {
  if (!token) return { ok: false, error: '링크에 인증 정보가 없습니다.' };
  const r = rows_('초대').find((x) => String(x['토큰']) === String(token));
  if (!r) return { ok: false, error: '유효하지 않은 링크입니다.' };
  if (r['사용'] || isTrue_(r['차단'])) return { ok: false, error: '이미 제출이 완료된 링크입니다.' };
  const exp = r['만료'] ? new Date(r['만료']) : null;
  if (exp && !isNaN(exp.getTime()) && exp < new Date()) {
    return { ok: false, error: '유효기간이 지난 링크입니다. 담당자에게 새 링크를 요청하세요.' };
  }
  return { ok: true, label: String(r['라벨'] || ''), role: String(r['역할'] || '') };
}

const COMPANY_DEFAULT = {
  '회사명': '주식회사 맹그라미',
  '사업자번호': '652-88-01977',
  '대표자': '박수진, 맹진욱 (공동대표)',
  '사업장주소': '경상북도 안동시 경북대로 427, 202호 (옥동, 대신빌딩)',
  '업태': '정보통신업',
  '종목': '미디어콘텐츠창작업',
  '계산서이메일': 'wlsdnr601@mgrm.kr',
  '계산서안내': '용역 완료 후 7일 이내에 발행 부탁드립니다.',
  // 회사 서류 링크에 보이는 입금 계좌 (값은 허브 '회사 서류' 화면에서 넣음 — 저장소에 계좌를 남기지 않음)
  '은행': '', '계좌번호': '', '예금주': '',
  '대표전화': '054-853-6231',
};
const RATE_DEFAULT = {
  '요율_국민연금': '4.75', '요율_건강보험': '3.595', '요율_장기요양': '13.14',
  '요율_고용보험': '0.9', '요율_절사단위': '10',
};
function companyInfo_() {
  const o = {}; Object.keys(COMPANY_DEFAULT).forEach((k) => { o[k] = cfgGet_(k) || COMPANY_DEFAULT[k]; });
  return o;
}
function rates_() {
  const o = {}; Object.keys(RATE_DEFAULT).forEach((k) => { o[k] = cfgGet_(k) || RATE_DEFAULT[k]; });
  return o;
}

function public_(b) {
  const a = String(b.action || '');
  if (a === 'status') return { ok: true, initialized: !!cfgGet_('pub'), saltAuth: '' };
  if (a === 'pubkey') return { ok: true, pub: cfgGet_('pub') };
  if (a === 'company') {
    const c = companyInfo_();
    return { ok: true, company: { name: c['회사명'], bizNo: c['사업자번호'], ceo: c['대표자'],
      address: c['사업장주소'], bizType: c['업태'], bizItem: c['종목'],
      email: c['계산서이메일'], notice: c['계산서안내'] } };
  }
  if (a === 'check') return checkToken_(b.t);
  if (a === 'paper.open' || a === 'paper.file') return PAPER.pub(a, b);
  if (a === 'upload.open' || a === 'upload.done') return INBOX.pub(a, b);
  if (a.startsWith('proposal.')) return PROP.pub(a, b);
  if (a.startsWith('scripter.') || a.startsWith('keycut.')) return SCRIPTER.pub(b);
  if (a === 'submit' || (!a && b.token && b.envelope)) return tx_(() => submit_(b));
  // 컬러리버브 — 예전 폼은 action 없이 '_폼종류' 로 구분해 보냈습니다
  const kind = String(b['_폼종류'] || '');
  const ra = a || (kind === '리뷰코멘트' ? 'review.comment' : kind === '납품기록' ? 'delivery.record'
                : kind === '작업문의' ? 'inquiry' : (b['담당자'] || b['프로젝트명']) ? 'intake' : '');
  if (ra === 'review.meta') return metaProject_(b.p);
  if (ra === 'review.open') return openProject_(b.p, b.pw);
  if (ra === 'review.gmeta') return groupMeta_(b.g);
  if (ra === 'review.gopen') return groupOpen_(b.g, b.pw);
  if (ra === 'review.comment') return tx_(() => handleReview_(b));
  if (ra === 'delivery.meta') return deliveryMeta_(b.p);
  if (ra === 'delivery.open') return deliveryOpen_(b.p, b.pw);
  if (ra === 'delivery.link') return deliveryLink_(b);
  if (ra === 'delivery.record') return tx_(() => handleDelivery_(b));
  if (ra === 'intake') return tx_(() => handleIntake_(b));
  if (ra === 'inquiry') return tx_(() => handleInquiry_(b));
  return { ok: false, error: 'unknown action' };
}

// ══════════════════════════════════════════ 컬러리버브: 리뷰 · 납품 (공개)
function isOn_(v) {
  if (v === true) return true;
  if (v === false || v == null) return false;
  const t = String(v).trim().toLowerCase();
  if (!t) return false;
  return ['false', '0', 'x', 'no', 'n', 'off', '아니오', '아니요', '꺼짐', '중지'].indexOf(t) < 0;
}
function resolveSrc_(v) {
  const t = String(v || '').trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  return VIDEO_BASE + t.replace(/^\/+/, '');
}
function isExpired_(v) {
  if (!v) return false;
  const d = new Date(String(v).length <= 10 ? String(v) + 'T23:59:59+09:00' : v);
  if (isNaN(d.getTime())) return false;
  return d < new Date();
}
function findProject_(key) {
  const r = rows_('리뷰프로젝트').find((x) => String(x['키']).trim() === String(key || '').trim());
  if (!r) return null;
  return { row: r, key: String(r['키']).trim(), title: String(r['작품명'] || ''), ver: String(r['버전'] || ''),
    src: resolveSrc_(r['영상주소']), pw: String(r['비밀번호'] || '').trim(), until: r['만료일'] || '',
    fps: Number(r['FPS']) || 24, on: isOn_(r['활성']), deliver: isOn_(r['납품허용']),
    dnote: String(r['납품안내'] || '').trim(), duntil: r['납품만료'] || r['만료일'] || '', color: colorLink_(r['컬러링크']) };
}
/** 컬러 다이어리 공유 링크만 (https) */
function colorLink_(v) { const s = String(v || '').trim(); return /^https:\/\/[^\s<>"']{8,300}$/.test(s) ? s : ''; }
function checkProject_(key) {
  const r = findProject_(key);
  if (!r) return { ok: false, error: 'none' };
  if (!r.on) return { ok: false, error: 'off', title: r.title };
  if (isExpired_(r.until)) return { ok: false, error: 'expired', title: r.title };
  return { ok: true, row: r };
}
function metaProject_(key) {
  const c = checkProject_(key);
  if (!c.ok) return c;
  return { ok: true, title: c.row.title, ver: c.row.ver, need: !!c.row.pw };
}
function openProject_(key, pw) {
  const c = checkProject_(key);
  if (!c.ok) return c;
  const r = c.row;
  if (r.pw && String(pw || '').trim() !== r.pw) return { ok: false, error: 'pw' };
  const list = rows_('리뷰코멘트').filter((x) => String(x['프로젝트키']).trim() === r.key)
    .map((x) => ({ id: x['코멘트ID'], tc: x['타임코드'], sec: x['초'], who: x['작성자'], txt: x['내용'] }));
  return { ok: true, title: r.title, ver: r.ver, src: r.src, fps: r.fps, comments: list,
    delivery: r.deliver && !isExpired_(r.duntil), color: r.color };
}
/* 묶음 리뷰 (1.39.0) — 순서는 제목순(1편 < 2편 < 10편) */
const groupItems_ = (key) => rows_('리뷰프로젝트').filter((r) => String(r['묶음'] || '').trim() === key && isOn_(r['활성']))
  .sort((a, b) => String(a['작품명']).localeCompare(String(b['작품명']), 'ko', { numeric: true }));
function versOf_(r) { try { const v = JSON.parse(r['이전버전'] || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
/** 클라이언트가 고치면 '처리' 에 '수정됨 …' 이 적힘 — 처리한 것이 아니라 다시 봐야 하는 것 */
const doneOf_ = (r) => { const t = String(r['처리'] || ''); return t.startsWith('수정됨') ? '' : t; };
function checkGroup_(key) {
  key = String(key || '').trim();
  const r = key && rows_('리뷰묶음').find((x) => String(x['키']).trim() === key);
  if (!r) return { ok: false, error: 'none' };
  const title = String(r['제목'] || '');
  if (!isOn_(r['활성'])) return { ok: false, error: 'off', title };
  if (isExpired_(r['만료일'])) return { ok: false, error: 'expired', title };
  return { ok: true, key, title, pw: String(r['비밀번호'] || '').trim(), until: ymd_(r['만료일']) };
}
function groupMeta_(key) {
  const g = checkGroup_(key);
  return g.ok ? { ok: true, title: g.title, need: !!g.pw } : g;
}
function groupOpen_(key, pw) {
  const g = checkGroup_(key);
  if (!g.ok) return g;
  if (g.pw && String(pw || '').trim() !== g.pw) return { ok: false, error: 'pw' };
  const cms = rows_('리뷰코멘트');
  return { ok: true, title: g.title, until: g.until, items: groupItems_(g.key).map((r) => {
    const k = String(r['키']).trim();
    return { key: k, title: String(r['작품명'] || ''), ver: String(r['버전'] || ''), src: resolveSrc_(r['영상주소']), fps: Number(r['FPS']) || 24,
      vers: versOf_(r).filter((v) => /^https?:\/\//i.test(v.src) || realPath_(REVIEW_DIR, v.src))   // 파일이 있는 옛 버전만 (1.39.1)
        .map((v) => ({ ver: String(v.ver || ''), src: resolveSrc_(v.src) })), color: colorLink_(r['컬러링크']),
      delivery: isOn_(r['납품허용']) && !isExpired_(r['납품만료'] || r['만료일']),
      comments: cms.filter((x) => String(x['프로젝트키']).trim() === k).map((x) => ({ id: x['코멘트ID'], ver: x['버전'], tc: x['타임코드'],
        sec: x['초'], who: x['작성자'], txt: x['내용'], done: !!doneOf_(x) })) };
  }) };
}
function handleReview_(d) {
  const job = d['작업'] || '등록';
  const id = String(d['코멘트ID'] || '').trim();
  if ((job === '수정' || job === '삭제') && id) {
    const r = rows_('리뷰코멘트').find((x) => String(x['코멘트ID']).trim() === id);
    if (!r) return { ok: false, error: 'notfound' };
    if (job === '삭제') remove_(r);
    else patch_(r, { '내용': d['내용'] || '', '처리': '수정됨 ' + nowStr_().slice(5), '읽음': false });
    return { ok: true };
  }
  // 프로젝트가 실제로 있는지만 확인 (아무 키로나 쌓이지 않게)
  if (!findProject_(d['프로젝트키'])) return { ok: false, error: 'none' };
  append_('리뷰코멘트', [nowStr_(), String(d['프로젝트키'] || '').trim(), d['프로젝트'] || '', d['버전'] || '',
    d['타임코드'] || '', d['초'] || '', d['작성자'] || '', d['내용'] || '', '', id, false]);
  return { ok: true };
}
function checkDelivery_(key) {
  const r = findProject_(key);
  if (!r) return { ok: false, error: 'none' };
  if (!r.on) return { ok: false, error: 'off', title: r.title };
  if (!r.deliver) return { ok: false, error: 'notready', title: r.title };
  if (isExpired_(r.duntil)) return { ok: false, error: 'expired', title: r.title };
  return { ok: true, row: r };
}
function deliveryMeta_(key) {
  const c = checkDelivery_(key);
  if (!c.ok) return c;
  return { ok: true, title: c.row.title, ver: c.row.ver, need: !!c.row.pw };
}
const revPid_ = (key) => { const r = rows_('리뷰프로젝트').find((x) => String(x['키']).trim() === String(key).trim()); return r ? Number(r['허브프로젝트']) || 0 : 0; };
/** 납품 링크 → 실제 파일 (nas: Web/delivery/<키>/…, prj: 프로젝트 의뢰 폴더 43_DELIVERY/…) */
function dlvAbs_(key, link) {
  link = String(link || '').trim();
  if (link.startsWith('nas:')) return DLV.abs(key, link.slice(4));
  if (link.startsWith('prj:')) { const pid = revPid_(key); return pid ? PRJF.abs(pid, link.slice(4)) : null; }
  return null;
}
function listFiles_(key) {
  return rows_('납품파일').filter((x) => String(x['프로젝트키']).trim() === key && isOn_(x['활성']) && String(x['링크'] || '').trim())
    .map((x) => {
      const link = String(x['링크'] || '').trim(), nas = link.startsWith('nas:') || link.startsWith('prj:');
      if (nas && !dlvAbs_(key, link)) return null;                        // 폴더에서 빠진 파일은 숨김
      return { id: Number(x['ID']), name: String(x['파일명'] || ''), kind: String(x['구분'] || ''), spec: String(x['규격'] || ''),
        size: String(x['용량'] || ''), hash: String(x['체크섬'] || ''), url: nas ? '' : link, nas };
    }).filter(Boolean);
}
/** 납품 폴더 파일 받기 주소 — 비밀번호를 다시 확인하고 12시간짜리 1회용 주소를 줌 */
function deliveryLink_(b) {
  const key = String(b.p || '').trim();
  const c = checkDelivery_(key);
  if (!c.ok) return c;
  if (c.row.pw && String(b.pw || '').trim() !== c.row.pw) return { ok: false, error: 'pw' };
  const r = rows_('납품파일').find((x) => Number(x['ID']) === Number(b.id) && String(x['프로젝트키']).trim() === c.row.key && isOn_(x['활성']));
  const link = r ? String(r['링크'] || '').trim() : '';
  if (!link.startsWith('nas:') && !link.startsWith('prj:')) return { ok: false, error: 'nofile' };
  const abs = dlvAbs_(c.row.key, link);
  if (!abs) return { ok: false, error: 'nofile' };
  const who = String(b.who || '').trim().slice(0, 40), org = String(b.org || '').trim().slice(0, 60);
  const label = link.startsWith('prj:') ? `1. 의뢰/${PRJF.label(revPid_(c.row.key), 'delivery')}/${link.slice(4)}` : `Web/delivery/${c.row.key}/${link.slice(4)}`;
  const l = NASF.fileLink(abs, { user: 'client', name: `납품 ${who}${org ? ' (' + org + ')' : ''}`.trim() },
    label, String(r['파일명'] || '') || path.basename(abs), { hours: 12, max: 60 });
  return { ok: true, url: `${HUB_ORIGIN}/f/${l.token}`, expires: l.expires };
}
/* 납품 폴더 다루기 */
const DLV = (() => {
  const keyOk = (k) => /^[^\\/:*?"<>|\u0000-\u001f]{1,80}$/.test(k) && k !== '.' && k !== '..' && !k.startsWith('.');
  function guard_() {
    fs.mkdirSync(DELIVERY_DIR, { recursive: true });
    const ht = path.join(DELIVERY_DIR, '.htaccess');
    if (!fs.existsSync(ht)) fs.writeFileSync(ht, '# 납품 파일은 허브(비밀번호 확인)로만 받습니다 — QNAP 웹 서버로 바로 열지 않기\n'
      + '<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\nOptions -Indexes\n');
  }
  function dir(key, make) {
    key = String(key || '').trim().normalize('NFC');
    if (!keyOk(key)) throw new Error('프로젝트 키를 폴더 이름으로 쓸 수 없어요.');
    if (make) guard_();
    const d = path.join(DELIVERY_DIR, key);
    if (make) fs.mkdirSync(d, { recursive: true });
    return d;
  }
  /** 폴더 안 파일의 실제 경로 (폴더 밖·숨김·바로가기는 null) */
  function abs(key, rel) {
    try {
      const d = dir(key, false), parts = String(rel || '').normalize('NFC').split('/').filter(Boolean);
      if (!parts.length || parts.some((x) => x === '..' || x === '.' || x.startsWith('.'))) return null;
      let cur = d;
      for (const seg of parts) {                                          // 맥(NFD) 이름도 찾기
        const ents = fs.readdirSync(cur);
        const hit = ents.find((n) => n.normalize('NFC') === seg);
        if (!hit) return null;
        cur = path.join(cur, hit);
      }
      const rp = fs.realpathSync(cur), base = fs.realpathSync(d);
      if (!rp.startsWith(base + path.sep)) return null;
      return fs.statSync(rp).isFile() ? rp : null;
    } catch { return null; }
  }
  const exists = (key, rel) => !!abs(key, rel);
  const fmtSize = (n) => n >= 1e12 ? (n / 1e12).toFixed(2) + ' TB' : n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
  function list(key) {
    const d = dir(key, true), out = [];
    const walk = (a, rel, depth) => {
      let ents; try { ents = fs.readdirSync(a, { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        if (e.name.startsWith('.') || e.isSymbolicLink()) continue;
        const r = rel ? rel + '/' + e.name.normalize('NFC') : e.name.normalize('NFC'), p = path.join(a, e.name);
        if (e.isDirectory()) { if (depth < 6) walk(p, r, depth + 1); continue; }
        if (!e.isFile()) continue;
        const st = fs.statSync(p);
        out.push({ rel: r, name: e.name.normalize('NFC'), size: st.size, sizeText: fmtSize(st.size), at: kst_(st.mtimeMs).slice(0, 16).replace('T', ' ') });
      }
    };
    walk(d, '', 0);
    out.sort((x, y) => x.rel.localeCompare(y.rel, 'ko', { numeric: true }));
    const linked = new Set(rows_('납품파일').filter((x) => String(x['프로젝트키']).trim() === key).map((x) => String(x['링크'] || '').trim().normalize('NFC')));
    out.forEach((f) => { f.link = 'nas:' + f.rel; f.where = 'web'; f.linked = linked.has(f.link); });
    // 프로젝트 의뢰 폴더 40_OUT/43_DELIVERY (1.31.0) — 리뷰가 허브 프로젝트에 연결돼 있을 때
    const pid = revPid_(key);
    let project = null;
    if (pid) {
      try {
        try { PRJF.link(pid); } catch {}                                   // 리뷰 영상 바로가기도 같이 확인
        const pf = PRJF.files(pid, 'delivery');
        pf.files.forEach((f) => { f.link = 'prj:' + f.rel; f.where = 'project'; f.linked = linked.has(f.link); });
        project = { folder: pf.folder, files: pf.files };
      } catch (e) { project = { folder: '', files: [], error: String(e.message || e) }; }
    }
    return { ok: true, folder: 'Web/delivery/' + key, files: (project ? project.files : []).concat(out), project };
  }
  /* 체크섬(MD5) — 큰 파일은 오래 걸려서 뒤에서 계산하고 끝나면 칸을 채움 */
  const HASHING = new Set();
  function hash(id) {
    const r = byId_('납품파일', id);
    if (!r) return { ok: false, error: '항목을 찾을 수 없어요.' };
    const link = String(r['링크'] || '').trim();
    if (!link.startsWith('nas:') && !link.startsWith('prj:')) return { ok: false, error: '납품 폴더에서 연결한 파일만 계산할 수 있어요.' };
    const a = dlvAbs_(String(r['프로젝트키']).trim(), link);
    if (!a) return { ok: false, error: '폴더에서 파일을 찾을 수 없어요.' };
    if (HASHING.has(Number(id))) return { ok: true, running: true };
    HASHING.add(Number(id));
    const h = crypto.createHash('md5');
    fs.createReadStream(a, { highWaterMark: 4 << 20 }).on('data', (c) => h.update(c))
      .on('error', () => HASHING.delete(Number(id)))
      .on('end', () => {
        HASHING.delete(Number(id));
        try { tx_(() => { const rr = byId_('납품파일', id); if (rr && String(rr['링크']).trim() === link) patch_(rr, { '체크섬': 'MD5 ' + h.digest('hex') }); return { ok: true }; }); } catch (e) { console.error('[납품] 체크섬', e.message); }
      });
    return { ok: true, started: true };
  }
  return { list, abs, exists, hash, dir, hashing: () => [...HASHING] };
})();
/** 납품 폴더에 넣었지만 아직 납품 목록에 연결 안 한 파일 (홈·프로젝트 방 '결정할 일'용, 폴더를 만들지 않음) */
function dlvUnlinked_(key) {
  try {
    const d = DLV.dir(key, false);
    if (!fs.existsSync(d) && !revPid_(key)) return [];
    const linked = new Set(rows_('납품파일').filter((x) => String(x['프로젝트키']).trim() === key).map((x) => String(x['링크'] || '').trim().normalize('NFC')));
    const out = [];
    const walk = (a, rel, depth) => {
      let ents; try { ents = fs.readdirSync(a, { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        if (e.name.startsWith('.') || e.isSymbolicLink()) continue;
        const r = rel ? rel + '/' + e.name.normalize('NFC') : e.name.normalize('NFC');
        if (e.isDirectory()) { if (depth < 2) walk(path.join(a, e.name), r, depth + 1); continue; }
        if (e.isFile() && !linked.has('nas:' + r)) out.push(r);
        if (out.length >= 20) return;
      }
    };
    walk(d, '', 0);
    const pid = revPid_(key);
    if (pid && out.length < 20) {
      try { PRJF.files(pid, 'delivery').files.forEach((f) => { if (out.length < 20 && !linked.has('prj:' + f.rel)) out.push('43_DELIVERY/' + f.rel); }); } catch {}
    }
    return out;
  } catch { return []; }
}
function lastReceipt_(key) {
  const list = rows_('납품기록').filter((x) => String(x['프로젝트키']).trim() === key)
    .sort((a, b) => String(b['최근수령']).localeCompare(String(a['최근수령'])));
  if (!list.length) return null;
  const r = list[0];
  return { who: String(r['이름'] || ''), org: String(r['소속'] || ''), files: String(r['받은파일'] || ''), at: fmt_(r['최근수령']) };
}
function deliveryOpen_(key, pw) {
  const c = checkDelivery_(key);
  if (!c.ok) return c;
  const r = c.row;
  if (r.pw && String(pw || '').trim() !== r.pw) return { ok: false, error: 'pw' };
  return { ok: true, title: r.title, ver: r.ver, expires: ymd_(r.duntil), note: r.dnote,
    files: listFiles_(r.key), received: lastReceipt_(r.key), color: r.color };
}
function handleDelivery_(d) {
  const key = String(d['프로젝트키'] || '').trim(), title = String(d['작품명'] || '').trim();
  const who = String(d['이름'] || '').trim(), org = String(d['소속'] || '').trim(), file = String(d['파일명'] || '').trim();
  if (!key || !who) return { ok: false, error: 'noname' };
  if (!findProject_(key)) return { ok: false, error: 'none' };
  const r = rows_('납품기록').find((x) => String(x['프로젝트키']).trim() === key &&
    String(x['이름']).trim() === who && String(x['소속']).trim() === org);
  if (r) {
    const files = String(r['받은파일'] || '').split(',').map((x) => x.trim()).filter(Boolean);
    const isNew = file && files.indexOf(file) < 0;
    if (isNew) files.push(file);
    patch_(r, { '최근수령': nowStr_(), '받은파일': files.join(', '), '횟수': (Number(r['횟수']) || 0) + 1,
      '최초수령': r['최초수령'] || nowStr_(), '읽음': isNew ? false : r['읽음'] });
  } else {
    append_('납품기록', [nowStr_(), key, title, who, org, file, 1, nowStr_(), false]);
  }
  return { ok: true };
}

// ══════════════════════════════════════════ 컬러리버브: 문진 · 문의 (공개)
function ticket_(sheet, prefix) {
  const pre = prefix + kst_().slice(2, 10).replace(/-/g, '') + '-';
  const n = rows_(sheet).filter((r) => String(r['접수번호']).indexOf(pre) === 0).length;
  return pre + ('0' + (n + 1)).slice(-2);
}
function handleIntake_(d) {
  const o = {};
  SHEETS['문진'].forEach((h) => { o[h] = d[h] === undefined ? '' : String(d[h]).slice(0, 4000); });
  o['접수번호'] = ticket_('문진', 'MGRM-'); o['접수시각'] = nowStr_(); o['진행 상태'] = '접수'; o['읽음'] = false;
  append_('문진', o);
  return { ok: true, no: o['접수번호'] };
}
function handleInquiry_(d) {
  const o = {};
  SHEETS['문의'].forEach((h) => { o[h] = d[h] === undefined ? '' : String(d[h]).slice(0, 4000); });
  if (!o['내용'] && !o['이메일']) return { ok: false, error: '내용이 비어 있습니다.' };
  o['접수번호'] = ticket_('문의', 'MGRM-Q-'); o['접수시각'] = nowStr_(); o['진행 상태'] = '접수'; o['읽음'] = false;
  append_('문의', o);
  return { ok: true, no: o['접수번호'] };
}

function submit_(b) {
  const c = checkToken_(b.token);
  if (!c.ok) return { ok: false, error: c.error };
  const env = b.envelope;
  if (!env || !env.wk || !env.iv || !env.ct) return { ok: false, error: '제출 형식이 올바르지 않습니다.' };
  const text = JSON.stringify(env);
  if (text.length > MAX_BYTES) return { ok: false, error: '첨부 용량이 너무 큽니다. 사진 장수를 줄여주세요.' };
  const kind = env.kind === 'business' ? '사업자' : '프리랜서';
  const fid = fileCreate_(text);
  append_('제출함', [crypto.randomUUID().slice(0, 8), b.receivedAt || nowStr_(), kind,
    b.token, c.label || '', fid, text.length, '대기']);
  const inv = rows_('초대').find((r) => String(r['토큰']) === String(b.token));
  if (inv) {
    const cap = Number(inv['정원']) || 1;
    const used = (Number(inv['제출수']) || 0) + 1;
    patch_(inv, { '제출수': used, '사용': used >= cap ? nowStr_() : inv['사용'] });
  }
  return { ok: true };
}

// ══════════════════════════════════════════ 의뢰 폴더 (NAS '1. 의뢰')
/* 새 프로젝트를 만들 때 '1. 의뢰/연도/' 안에 템플릿(00_REF_업체_사업명)을 복사해 폴더를 만듭니다.
   이름: 월_코드_사업명  (예: 11_KSP_준공기념영상) — 월은 폴더를 만든 달
   컨테이너에 '1. 의뢰' 공유 폴더를 REQUEST_DIR(/request)로 연결해야 합니다. */
const FOLDER = (() => {
  const ROOT = path.resolve(process.env.REQUEST_DIR || '/request');
  const TEMPLATE = process.env.REQUEST_TEMPLATE || '00_REF_업체_사업명';
  const EMPTY_INSIDE = ['00_ADMIN/04_FORM_양식'];             // 폴더만 만들고 안의 파일은 복사하지 않음
  const COLOR_ONLY = ['00_ADMIN', '20_IN', '30_WORK', '40_OUT']; // 색보정 단독 의뢰
  const skip = (n) => n.startsWith('.') || n.startsWith('@') || n.startsWith('~$') ||
    ['Thumbs.db', 'desktop.ini', '#recycle'].includes(n);
  const isTemplate = (n) => /^00_/.test(n);
  const N = (n) => String(n).normalize('NFC');
  /** 맥에서 만든 이름은 한글 자모가 풀려(NFD) 저장되기도 해서, 실제 이름을 찾아 씁니다 */
  function real_(dir, name) {
    if (fs.existsSync(path.join(dir, name))) return path.join(dir, name);
    try {
      const hit = fs.readdirSync(dir).find((n) => N(n) === N(name));
      if (hit) return path.join(dir, hit);
    } catch {}
    return null;
  }

  function ready() { try { fs.accessSync(ROOT, fs.constants.W_OK); return true; } catch { return false; } }
  function need_() {
    if (!ready()) throw new Error(`NAS '1. 의뢰' 폴더에 연결되지 않았어요 (${ROOT}). 컨테이너 설정을 확인해 주세요.`);
  }
  /** 안전한 이름: 금지 문자·공백 제거 */
  function safe(s) {
    return String(s || '').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
      .replace(/\s+/g, '').replace(/^\.+|\.+$/g, '').slice(0, 80);
  }
  function inside_(p) {
    const r = path.resolve(p);
    if (r !== ROOT && !r.startsWith(ROOT + path.sep)) throw new Error('잘못된 폴더 경로예요.');
    return r;
  }
  function template_(year) {
    const years = fs.readdirSync(ROOT).filter((n) => /^\d{4}$/.test(n)).sort().reverse();
    for (const y of [String(year), ...years]) {
      const t = real_(path.join(ROOT, y), TEMPLATE);
      if (t) return t;
    }
    throw new Error(`템플릿 폴더(${TEMPLATE})를 찾지 못했어요.`);
  }
  function mkdir_(p) {
    fs.mkdirSync(p, { recursive: true });
    try { fs.chmodSync(p, 0o777); } catch {}
  }
  function copy_(src, dst, rel, colorOnly) {
    mkdir_(dst);
    if (EMPTY_INSIDE.includes(rel)) return;
    for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
      if (skip(ent.name)) continue;
      const r = rel ? rel + '/' + N(ent.name) : N(ent.name);
      if (!rel && colorOnly && ent.isDirectory() && !COLOR_ONLY.includes(N(ent.name))) continue;
      const s = path.join(src, ent.name), d = path.join(dst, ent.name);
      if (ent.isDirectory()) copy_(s, d, r, colorOnly);
      else if (ent.isFile()) { fs.copyFileSync(s, d); try { fs.chmodSync(d, 0o666); } catch {} }
    }
  }
  /** 폴더 이름 기본값 */
  function nameOf(code, name, month) {
    const mm = month || kst_().slice(5, 7);
    return [mm, safe(code), safe(name)].filter(Boolean).join('_');
  }
  function make({ code, name, folderName, colorOnly }) {
    need_();
    const year = kst_().slice(0, 4);
    const fname = safe(folderName) || nameOf(code, name);
    if (!/^\d{2}_/.test(fname)) throw new Error('폴더 이름은 월 두 자리로 시작해야 해요 (예: 11_KSP_사업명).');
    if (isTemplate(fname)) throw new Error('00_ 으로 시작하는 이름은 템플릿용이라 쓸 수 없어요.');
    const tpl = template_(year);
    const yearDir = path.join(ROOT, year);
    mkdir_(yearDir);
    const dst = inside_(path.join(yearDir, fname));
    if (real_(yearDir, fname)) throw new Error(`같은 이름의 폴더가 이미 있어요: ${year}/${fname}`);
    copy_(tpl, dst, '', colorOnly);
    // 자료 받기 수신함 (템플릿에 없어도 만들어 둠)
    if (fs.existsSync(path.join(dst, '20_IN'))) { try { mkdir_(path.join(dst, '20_IN', '28_INBOX_수신함')); } catch {} }
    return `${year}/${fname}`;
  }
  function list(year) {
    need_();
    const y = /^\d{4}$/.test(String(year || '')) ? String(year) : kst_().slice(0, 4);
    const dir = path.join(ROOT, y);
    const folders = fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !skip(e.name) && !isTemplate(N(e.name)))
      .map((e) => `${y}/${e.name.normalize('NFC')}`).sort() : [];
    const years = fs.readdirSync(ROOT).filter((n) => /^\d{4}$/.test(n)).sort().reverse();
    return { year: y, years, folders };
  }
  function check(rel) {
    need_();
    const r = String(rel || '').normalize('NFC');
    if (!/^\d{4}\/[^/]+$/.test(r)) throw new Error('폴더는 "연도/폴더이름" 형식이어야 해요.');
    const [yy, nm] = r.split('/');
    const p = inside_(real_(path.join(ROOT, yy), nm) || path.join(ROOT, r));
    if (!fs.existsSync(p) || !fs.statSync(p).isDirectory()) throw new Error('그 폴더가 NAS에 없어요: ' + r);
    return r;
  }
  return { ready, make, list, check, nameOf, ROOT };
})();

// ══════════════════════════════════════════ 구글 캘린더 (NAS 에서 직접)
/* 구글 '서비스 계정'(로봇 계정)으로 캘린더 API 를 직접 부릅니다. 추가 설치 없음.
   준비물
     1. HubData/google-sa.json  — 구글 클라우드에서 받은 서비스 계정 열쇠 파일
     2. CAL_IDS                 — 캘린더 이름 → 캘린더 ID (JSON). 환경변수 또는 HubData/calendars.json
     3. MGRM 캘린더 5개를 서비스 계정 이메일과 "일정 변경" 권한으로 공유
   준비가 안 돼 있으면 예전처럼 앱스스크립트(GAS_URL)로 보냅니다. */
const GCAL = (() => {
  const SA_FILE = process.env.GOOGLE_SA_FILE || path.join(DATA, 'google-sa.json');
  const CAL_FILE = path.join(DATA, 'calendars.json');
  const DEFAULT_CAL = 'MGRM스케줄';
  const AUTO_PREFIX = ['proj-', 'task-', 'shoot-'];    // 허브가 스스로 만드는 일정
  const SHOOT_CAL = 'MGRM촬영';
  let sa = null, ids = null, token = null, tokenExp = 0, busy = null, again = false, timer = null;

  function load_() {
    if (sa && ids) return true;
    try {
      const j = JSON.parse(fs.readFileSync(SA_FILE, 'utf8'));
      if (!j.client_email || !j.private_key) return false;
      let m = {};
      if (process.env.CAL_IDS) m = JSON.parse(process.env.CAL_IDS);
      else if (fs.existsSync(CAL_FILE)) m = JSON.parse(fs.readFileSync(CAL_FILE, 'utf8'));
      if (!m[DEFAULT_CAL]) return false;
      sa = j; ids = m; return true;
    } catch (e) { return false; }
  }
  const ready = () => load_();

  async function token_() {
    if (token && Date.now() < tokenExp - 60e3) return token;
    const now = Math.floor(Date.now() / 1000);
    const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
    const head = b64({ alg: 'RS256', typ: 'JWT' });
    const claim = b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/calendar',
      aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
    const sig = crypto.createSign('RSA-SHA256').update(head + '.' + claim).sign(sa.private_key).toString('base64url');
    const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', { method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${head}.${claim}.${sig}` }) });
    const j = await res.json();
    if (!j.access_token) throw new Error('구글 로그인 실패: ' + (j.error_description || j.error || res.status));
    token = j.access_token; tokenExp = Date.now() + (j.expires_in || 3600) * 1000;
    return token;
  }
  async function api_(method, calName, eventId, body) {
    const cal = ids[calName] || ids[DEFAULT_CAL];
    const url = 'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(cal) +
      '/events' + (eventId ? '/' + encodeURIComponent(eventId) : '');
    const res = await fetch(url, { method, headers: { Authorization: 'Bearer ' + await token_(),
      'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (res.status === 204) return { status: 204 };
    const j = await res.json().catch(() => ({}));
    return { status: res.status, body: j };
  }
  const addDay = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10); };
  const evId = (v) => String(v || '').replace(/@google\.com$/, '');
  const sigOf = (e) => crypto.createHash('sha1').update(JSON.stringify(
    [e.title, e.date, e.end || '', e.desc || '', e.remind || 0, e.cal, e.loc || ''])).digest('hex').slice(0, 16);

  function body_(e) {
    const end = e.end && e.end > e.date ? e.end : e.date;
    const b = { summary: e.title, description: (e.desc ? e.desc + '\n\n' : '') + '— 업무 허브에서 넣은 일정',
      start: { date: e.date }, end: { date: addDay(end, 1) },
      location: e.loc || '',
      extendedProperties: { private: { hubKey: e.key } } };
    const r = Number(e.remind) || 0;
    // 하루 일정 알림: r일 전 오전 9시
    b.reminders = r > 0 ? { useDefault: false,
      overrides: [{ method: 'popup', minutes: Math.min(40320, r * 1440 - 540) }] } : { useDefault: false, overrides: [] };
    return b;
  }

  /** 작업 이름으로 캘린더 고르기 */
  function guess(title) {
    const t = String(title || '');
    if (/DIT/i.test(t)) return 'MGRM촬영';
    if (/D\.?I(?![A-Za-z])|색보정|컬러|그레이딩/i.test(t)) return 'MGRM D.I';
    if (/편집|시사|사운드|믹싱|CG|그래픽|마스터|자막/i.test(t)) return 'MGRM편집';
    if (/기획|시나리오|콘티|구성|스토리보드|대본|트리트먼트/.test(t)) return 'MGRM구성';
    if (/촬영|헌팅|로케이션|답사/.test(t)) return 'MGRM촬영';
    return DEFAULT_CAL;
  }

  /** 허브 프로젝트·작업으로 일정 만들기 */
  /** 세금 일정 — 예전에는 원천징수 화면(브라우저)이 계산해 [캘린더로 보내기]로 보냈음.
      이제 NAS 가 직접 계산해서 지급·급여·신고 기록이 바뀌면 자동으로 맞춤 (1.10.3) */
  const TAX_PREFIX = ['wht-', 'stmt-', 'vat-', 'corp-'];
  function taxEvents() {
    const ev = [];
    const Y = Number(kst_().slice(0, 4));
    const day = (t) => new Date(t).toISOString().slice(0, 10);
    const short = (ym) => { const [y, m] = ym.split('-').map(Number); return y === Y ? `${m}월` : `${String(y).slice(2)}년 ${m}월`; };
    const pays = rows_('지급').map(mapPay_);
    const payMonth = (x) => (x.payDate || '').slice(0, 7) || x.ym || '';
    const done = new Set(rows_('원천세').filter((r) => fmt_(r['홈택스신고일'])).map((r) => ym_(r['지급연월'])));
    // 원천세 — 지급월의 다음 달 10일 (급여만 있어도 신고 대상)
    const whtMonths = new Set([...pays.filter((x) => x.status !== '예정').map(payMonth),
      ...rows_('급여').map((r) => ym_(r['지급연월']))].filter(Boolean));
    [...whtMonths].sort().forEach((m) => {
      const [y, mm] = m.split('-').map(Number), ok = done.has(m);
      ev.push({ key: `wht-${m}`, date: day(Date.UTC(y, mm, 10)), remind: ok ? 0 : 3, cal: DEFAULT_CAL,
        title: `${ok ? '✓ ' : ''}원천세 · ${short(m)} 지급분`,
        desc: '홈택스(소득세)와 위택스(지방소득세)를 둘 다 하셔야 합니다.\n' +
              '업무 허브 → 원천징수 → 원천세 탭 → [신고 순서 보기]\n끝나면 [신고 완료로 기록] (일정에 ✓ 표시)' });
    });
    // 간이지급명세서(사업·기타소득) — 지급월의 다음 달 말일. 신고완료 표시하면 일정이 빠짐
    [...new Set(pays.filter((x) => x.status === '지급완료').map(payMonth).filter(Boolean))].sort().forEach((m) => {
      const [y, mm] = m.split('-').map(Number);
      ev.push({ key: `stmt-${m}`, date: day(Date.UTC(y, mm + 1, 0)), remind: 3, cal: DEFAULT_CAL,
        title: `지급명세서 · ${short(m)} 지급분`,
        desc: '업무 허브 → 원천징수 → 월별 신고 탭 → [엑셀 만들기] → 홈택스 제출 → [신고완료 표시]' });
    });
    // 부가세 · 법인세
    [Y - 1, Y, Y + 1].forEach((yy) => [
      [`vat-${yy}-1`, `${yy}-04-25`, '부가세 · 1기 예정 (1~3월)'], [`vat-${yy}-2`, `${yy}-07-25`, '부가세 · 1기 확정 (4~6월)'],
      [`vat-${yy}-3`, `${yy}-10-25`, '부가세 · 2기 예정 (7~9월)'], [`vat-${yy}-4`, `${yy + 1}-01-25`, '부가세 · 2기 확정 (10~12월)'],
    ].forEach(([key, date, title]) => ev.push({ key, date, title, remind: 5, cal: DEFAULT_CAL, desc: '업무 허브 → 세금계산서 → 부가세 탭' })));
    [Y, Y + 1].forEach((yy) => ev.push({ key: `corp-${yy}`, date: `${yy}-03-31`, remind: 14, cal: DEFAULT_CAL,
      title: `법인세 · ${yy - 1}년 귀속`, desc: '결산·세무조정이 필요합니다. 세무사에게 맡기세요.' }));
    const cut = kst_(Date.now() - 365 * 86400e3).slice(0, 10);
    return ev.filter((e) => e.date >= cut);
  }

  function hubEvents() {
    const ev = [];
    const cut = kst_(Date.now() - 365 * 86400e3).slice(0, 10);
    const projs = {};
    rows_('프로젝트').map(mapProject_).forEach((p) => { projs[p.id] = p; });
    Object.values(projs).filter((p) => p.active !== false && p.due && p.stage !== '완료').forEach((p) => {
      ev.push({ key: `proj-${p.id}`, date: p.due, remind: 3, cal: DEFAULT_CAL,
        title: p.code ? `[${p.code}] 마감_${p.name}` : `마감 · ${p.name}`,
        desc: (p.client ? `클라이언트: ${p.client}\n` : '') + `단계: ${p.stage}` +
              (p.folder ? `\n폴더: 1. 의뢰/${p.folder}` : '') });
    });
    rows_('작업').map(mapTask_).filter((t) => t.cal && t.due).forEach((t) => {
      const p = projs[t.projectId];
      if (!p || p.active === false) return;
      const cal = ids && ids[t.calName] ? t.calName : guess(t.title);
      ev.push({ key: `task-${t.id}`, date: t.start && t.start < t.due ? t.start : t.due, end: t.due,
        remind: t.done ? 0 : 2, cal,
        title: (t.done ? '✓ ' : '') + (p.code ? `[${p.code}] ${t.title}` : `${t.title} · ${p.name}`),
        desc: `프로젝트: ${p.name}\n단계: ${t.stage}` + (t.assignee ? `\n담당: ${t.assignee}` : '') +
              (p.folder ? `\n폴더: 1. 의뢰/${p.folder}` : '') });
    });
    // 촬영 회차 — 하루 종일, MGRM촬영, 장소 칸은 주소가 있을 때만 (테슬라 내비)
    rows_('회차').map(mapShoot_).filter((s) => s.date && s.status !== '취소').forEach((s) => {
      const p = projs[s.projectId];
      if (!p || p.active === false) return;
      const head = `촬영_${s.no}회차` + (s.place ? `(${s.place})` : '');
      ev.push({ key: `shoot-${s.id}`, date: s.date, cal: SHOOT_CAL, remind: 1, loc: s.addr,
        title: p.code ? `[${p.code}] ${head}` : `${head} · ${p.name}`,
        desc: [s.call ? `집합: ${s.call}` : '', s.note, p.shootVer ? `${p.shootVer} 기준` : '']
          .filter(Boolean).join('\n') });
    });
    return ev.filter((e) => e.date >= cut);
  }

  /** 캘린더에 이미 있는 '[코드] 촬영_N회차(장소)' 일정을 허브 회차로 가져와 그대로 이어받습니다 */
  async function importShoots(projectId) {
    if (!load_()) return { ok: false, error: '캘린더 직접 연동이 설정되지 않았어요.' };
    const p = byId_('프로젝트', projectId);
    if (!p) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
    const code = String(p['코드'] || '');
    if (!code) return { ok: false, error: '프로젝트에 코드를 먼저 넣어 주세요 (예: YHN).' };
    const items = [];
    let pageToken = '';
    do {
      const q = new URLSearchParams({ q: `[${code}]`, singleEvents: 'true', maxResults: '250',
        timeMin: new Date(Date.now() - 400 * 86400e3).toISOString() });
      if (pageToken) q.set('pageToken', pageToken);
      const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/' +
        encodeURIComponent(ids[SHOOT_CAL]) + '/events?' + q, { headers: { Authorization: 'Bearer ' + await token_() } });
      const j = await res.json();
      if (res.status >= 300) return { ok: false, error: '캘린더를 읽지 못했어요: ' + ((j.error && j.error.message) || res.status) };
      items.push(...(j.items || []));
      pageToken = j.nextPageToken || '';
    } while (pageToken);
    const re = new RegExp('^\\[' + code + '\\]\\s*촬영_\\s*([0-9A-Za-z-]+)\\s*회차\\s*(?:\\((.*)\\))?\\s*$');
    const found = items.filter((ev) => ev.status !== 'cancelled' && ev.start && ev.start.date &&
      !(ev.extendedProperties && ev.extendedProperties.private && ev.extendedProperties.private.hubKey))
      .map((ev) => ({ ev, m: String(ev.summary || '').trim().match(re) })).filter((x) => x.m);
    return tx_(() => {
      const mine = rows_('회차').filter((r) => Number(r['프로젝트ID']) === Number(projectId));
      const have = new Set(mine.map((r) => String(r['회차'])));
      let id = nextId_('회차'), added = 0, skipped = 0, ver = '';
      found.sort((a, b) => a.ev.start.date.localeCompare(b.ev.start.date)).forEach(({ ev, m }) => {
        if (have.has(m[1])) { skipped++; return; }
        const lines = String(ev.description || '').replace(/\r/g, '').split('\n');
        while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
        const last = lines.length ? lines[lines.length - 1].trim() : '';
        if (/기준$/.test(last)) { ver = ver || last.replace(/\s*기준$/, ''); lines.pop(); }
        const sid = id++;
        append_('회차', { 'ID': sid, '프로젝트ID': Number(projectId), '회차': m[1], '날짜': ev.start.date,
          '장소': (m[2] || '').trim(), '주소': String(ev.location || ''), '집합': '',
          '내용': lines.join('\n').trim(), '상태': '', '등록일': nowStr_() });
        // 같은 일정을 허브 것으로 등록 (지우고 다시 만들지 않음) — 다음 반영 때 허브 내용으로 맞춰짐
        append_('캘린더', { '키': `shoot-${sid}`, '제목': ev.summary, '날짜': ev.start.date,
          '캘린더': SHOOT_CAL, '이벤트ID': ev.id, '동기시각': nowStr_(), '지문': '' });
        have.add(m[1]); added++;
      });
      if (ver && !String(p['회차표'] || '')) patch_(p, { '회차표': ver });
      return { ok: true, added, skipped, version: ver };
    });
  }

  /** 원하는 일정 목록(want)과 지금 캘린더(시트 기록)를 맞춥니다. scope 에 맞는 키만 건드림 */
  async function apply_(want, inScope) {
    const rec = rows_('캘린더').filter((r) => inScope(String(r['키'])));
    const byKey = {}; rec.forEach((r) => { byKey[String(r['키'])] = r; });
    const seen = new Set();
    let added = 0, updated = 0, removed = 0, failed = 0;
    for (const e of want) {
      if (!e || !e.key || !e.date || seen.has(e.key)) continue;
      seen.add(e.key);
      e.cal = ids[e.cal] ? e.cal : DEFAULT_CAL;
      const sig = sigOf(e), r = byKey[e.key];
      try {
        if (r && String(r['지문']) === sig && String(r['캘린더']) === e.cal && r['이벤트ID']) continue;
        let id = r ? evId(r['이벤트ID']) : '';
        let res = null;
        if (r && id && String(r['캘린더'] || DEFAULT_CAL) !== e.cal) {   // 캘린더가 바뀌면 옮김
          await api_('DELETE', String(r['캘린더'] || DEFAULT_CAL), id); id = '';
        }
        if (id) res = await api_('PATCH', e.cal, id, body_(e));
        if (!res || res.status === 404 || res.status === 410 || (res.body && res.body.status === 'cancelled')) {
          res = await api_('POST', e.cal, '', body_(e)); if (res.status < 300) { r ? updated++ : added++; }
        } else if (res.status < 300) updated++;
        if (res.status >= 300) throw new Error((res.body.error && res.body.error.message) || res.status);
        const row = { '키': e.key, '제목': e.title, '날짜': e.date, '캘린더': e.cal,
          '이벤트ID': res.body.id, '동기시각': nowStr_(), '지문': sig };
        if (r) patch_(r, row); else append_('캘린더', row);
      } catch (err) { failed++; console.error('캘린더', e.key, err.message); }
    }
    for (const r of rec) {
      if (seen.has(String(r['키']))) continue;
      try {
        if (r['이벤트ID']) {
          const res = await api_('DELETE', String(r['캘린더'] || DEFAULT_CAL), evId(r['이벤트ID']));
          if (res.status >= 300 && ![404, 410].includes(res.status)) throw new Error(String(res.status));
        }
        remove_(r); removed++;
      } catch (err) { failed++; console.error('캘린더 삭제', r['키'], err.message); }
    }
    return { added, updated, removed, failed, total: seen.size };
  }

  async function run_(fn) {            // 한 번에 하나씩
    while (busy) { try { await busy; } catch {} }
    busy = fn(); try { return await busy; } finally { busy = null; }
  }

  /** [캘린더로 보내기] 버튼 — 세금 일정(브라우저가 계산) + 허브 일정 전부 */
  async function syncAll(clientEvents) {
    if (!load_()) return { ok: false, error: '캘린더 연동이 아직 설정되지 않았습니다.' };
    const own = (k) => AUTO_PREFIX.concat(TAX_PREFIX).some((p) => k.startsWith(p));
    const want = (clientEvents || []).filter((e) => e && !own(String(e.key)))
      .map((e) => Object.assign({}, e, { cal: DEFAULT_CAL })).concat(hubEvents(), taxEvents());
    try {
      const r = await run_(() => apply_(want, () => true));
      return Object.assign({ ok: true, calendar: 'MGRM 캘린더' }, r);
    } catch (e) { return { ok: false, error: e.message }; }
  }

  /** 프로젝트·작업이 바뀐 뒤 몇 초 기다렸다가 허브 일정만 맞춤 */
  function later() {
    if (!load_()) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      run_(() => apply_(hubEvents().concat(taxEvents()), (k) => AUTO_PREFIX.concat(TAX_PREFIX).some((p) => k.startsWith(p))))
        .then((r) => { if (r.added || r.updated || r.removed || r.failed) console.log('캘린더 자동 반영', r); })
        .catch((e) => console.error('캘린더 자동 반영 실패', e.message));
    }, 4000);
  }

  async function check() {
    if (!load_()) return { ok: true, found: false, error: '캘린더 연동이 아직 설정되지 않았습니다.', names: [] };
    const names = [], bad = [];
    for (const [name, id] of Object.entries(ids)) {
      try {
        const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(id),
          { headers: { Authorization: 'Bearer ' + await token_() } });
        (res.status < 300 ? names : bad).push(name + (res.status < 300 ? '' : ` (권한 없음 ${res.status})`));
      } catch (e) { bad.push(name + ' (' + e.message + ')'); }
    }
    return { ok: true, found: !bad.length, name: names.join(', '), names: bad.length ? bad : names,
      synced: rows_('캘린더').length, robot: sa.client_email, direct: true };
  }

  /** 홈 '오늘 · 내일' — MGRM 캘린더 전부에서 허브가 넣지 않은 일정만 (허브 일정은 화면이 허브 자료로 직접 그림) */
  let agCache = null;
  async function agenda(b) {
    if (!load_()) return { ok: true, off: true, events: [] };
    const from = /^\d{4}-\d{2}-\d{2}$/.test(String(b.from || '')) ? String(b.from) : kst_().slice(0, 10);
    const days = Math.min(14, Math.max(1, Number(b.days) || 2));
    const key = from + '|' + days;
    if (agCache && agCache.key === key && Date.now() - agCache.at < 5 * 60e3 && !b.fresh) return agCache.out;
    const tMin = from + 'T00:00:00+09:00', tMax = addDay(from, days) + 'T00:00:00+09:00';
    const events = [], bad = [];
    await Promise.all(Object.entries(ids).map(async ([name, id]) => {
      try {
        const q = new URLSearchParams({ timeMin: tMin, timeMax: tMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '50' });
        const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(id) + '/events?' + q,
          { headers: { Authorization: 'Bearer ' + await token_() } });
        const j = await res.json();
        if (res.status >= 300) { bad.push(name); return; }
        (j.items || []).forEach((e) => {
          if (e.status === 'cancelled' || (e.extendedProperties && e.extendedProperties.private && e.extendedProperties.private.hubKey)) return;
          const allDay = !!(e.start && e.start.date);
          const st = allDay ? e.start.date : kst_(Date.parse(e.start.dateTime));
          const en = allDay ? addDay(e.end.date, -1) : kst_(Date.parse(e.end.dateTime));
          events.push({ cal: name, title: String(e.summary || '(제목 없음)'), allDay,
            date: st.slice(0, 10), end: en.slice(0, 10), time: allDay ? '' : st.slice(11, 16), endTime: allDay ? '' : en.slice(11, 16),
            loc: String(e.location || '') });
        });
      } catch (er) { bad.push(name); }
    }));
    events.sort((x, y) => (x.date + (x.allDay ? '0' : '1' + x.time)).localeCompare(y.date + (y.allDay ? '0' : '1' + y.time)));
    const out = { ok: true, events, bad };
    agCache = { key, at: Date.now(), out };
    return out;
  }

  // 켤 때 한 번, 그 뒤 하루 한 번 (해가 바뀌면 부가세·법인세 일정이 새로 생기고, 1년 지난 것은 빠짐)
  setTimeout(later, 30e3); setInterval(later, 24 * 3600e3);
  /** 다른 구글 API 용 열쇠 — sub 를 주면 그 사람 대신 (워크스페이스 '도메인 전체 위임'이 있어야 함) */
  const other = {};
  async function tokenFor(scope, sub) {
    const k = scope + '|' + (sub || '');
    const c = other[k];
    if (c && Date.now() < c.exp - 60e3) return c.t;
    let j0;
    try { j0 = sa || JSON.parse(fs.readFileSync(SA_FILE, 'utf8')); } catch { throw new Error('구글 서비스 계정 열쇠(google-sa.json)가 없어요.'); }
    const now = Math.floor(Date.now() / 1000);
    const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
    const head = b64({ alg: 'RS256', typ: 'JWT' });
    const claim = b64(Object.assign({ iss: j0.client_email, scope, aud: j0.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }, sub ? { sub } : {}));
    const sig = crypto.createSign('RSA-SHA256').update(head + '.' + claim).sign(j0.private_key).toString('base64url');
    const res = await fetch(j0.token_uri || 'https://oauth2.googleapis.com/token', { method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }) });
    const j = await res.json();
    if (!j.access_token) { const e = new Error(j.error_description || j.error || ('HTTP ' + res.status)); e.code = j.error; throw e; }
    other[k] = { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
    return j.access_token;
  }
  const saId = () => { try { return JSON.parse(fs.readFileSync(SA_FILE, 'utf8')).client_id || ''; } catch { return ''; } };

  return { ready, syncAll, later, check, guess, hubEvents, taxEvents, importShoots, agenda, tokenFor, saId };
})();

// ══════════════════════════════════════════ 테이크 체크 (구 스크립터 클립 확인, hub-store 1.5.0~)
/* 회차마다 프리뷰 MP4 를 NAS 'Web/take/<폴더>/<회차폴더>/' 에 넣으면
   스크립터가 링크 하나로 보면서 씬·컷·테이크와 OK/NG/KEEP 을 적고,
   감독·조감독은 보기용 비밀번호로 들어와 코멘트를 남깁니다.

   영상은 리뷰 영상처럼 QNAP 웹 서버(:8081)가 직접 내보냅니다 → SCRIPTER_BASE
   폴더 이름 끝에 무작위 키가 붙어 있어 주소를 짐작할 수 없습니다.

   들어오기: 허브에서 페이지마다 명단(이름·역할·비밀번호 4자리)을 만들고,
   그 이름 + 그 사람 비밀번호가 맞아야 들어옵니다 (1.6.0). 이름은 서버가 정해서 표시·코멘트·워터마크에 씁니다.

   시트
     스크립터       : 페이지 하나 = 작품 하나 (키)
     스크립터명단   : 들어올 수 있는 사람 (이름, 역할 scripter|viewer, 비밀번호)
     스크립터클립   : 클립마다 씬·컷·테이크·상태·메모 (적힌 것만 한 줄)
     스크립터코멘트 : 보기용으로 들어온 사람들의 코멘트 */
const SCRIPTER = (() => {
  const DIR = path.resolve(process.env.SCRIPTER_DIR || path.join(path.dirname(REVIEW_DIR), 'take'));
  const BASE = process.env.SCRIPTER_BASE || VIDEO_BASE.replace(/review\/?$/, 'take/');
  // 이름을 '테이크 체크'로 바꾸면서 영상 폴더도 Web/scripter → Web/take (1.7.0).
  // 예전 폴더가 있고 새 폴더가 없으면 켤 때 한 번 이름만 바꿉니다 (안의 작품·회차 폴더와 영상은 그대로)
  (function moveOld_() {
    if (process.env.SCRIPTER_DIR) return;
    const old = path.join(path.dirname(REVIEW_DIR), 'scripter');
    try {
      if (fs.existsSync(old) && !fs.existsSync(DIR)) { fs.renameSync(old, DIR); console.log(`[take] 영상 폴더 이름 바꿈: ${old} → ${DIR}`); }
      else if (fs.existsSync(old)) console.log(`[take] 예전 폴더 ${old} 가 남아 있어요. 안의 작품 폴더를 ${DIR} 로 옮겨 주세요.`);
    } catch (e) { console.log('[take] 예전 폴더를 옮기지 못했어요:', e.message); }
  })();
  const LINK = process.env.SCRIPTER_LINK || 'https://hub.mgrm.kr/take.html?p=';
  const STATUS = ['ok', 'ng', 'keep'];
  const LABEL = { ok: 'OK', ng: 'NG', keep: 'KEEP' };
  const skip = (n) => n.startsWith('.') || n.startsWith('@') || n.startsWith('#') || n.startsWith('~$');
  const N = (s) => String(s || '').normalize('NFC');
  const pad2 = (n) => ('0' + n).slice(-2);

  function ready() { try { mkdir_(DIR); fs.accessSync(DIR, fs.constants.W_OK); return true; } catch { return false; } }
  /* 권한 (1.9.0): 서버는 컨테이너 안에서 root 로 돌아서, 만든 폴더 주인이 root 가 됩니다.
     File Station 에서도 지우고 고칠 수 있게 Web 공유 폴더와 같은 주인·그룹 + 누구나 쓰기(777, 의뢰 폴더와 같음) */
  function own_(p) {
    try { const o = fs.statSync(path.dirname(DIR)); fs.chownSync(p, o.uid, o.gid); } catch {}
    try { fs.chmodSync(p, 0o777); } catch {}
  }
  function mkdir_(p) {
    const made = !fs.existsSync(p);
    fs.mkdirSync(p, { recursive: true });
    if (made || p === DIR) own_(p);
  }
  function fixOwners_() {            // 예전(1.5~1.8)에 755·root 로 만든 폴더를 한 번 고침
    const walk = (dir, depth) => {
      own_(dir);
      if (depth > 3) return;
      let list = []; try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      list.forEach((x) => { if (x.isDirectory() && !skip(x.name)) walk(path.join(dir, x.name), depth + 1); });
    };
    try { if (fs.existsSync(DIR)) walk(DIR, 0); } catch {}
  }
  setTimeout(fixOwners_, 5e3);

  /* 휴지통: 영상 폴더는 바로 지우지 않고 Web 공유 폴더 휴지통(@Recycle)으로 옮깁니다.
     휴지통이 꺼져 있으면 Web/take/@지운폴더 로 옮겨 둡니다 (File Station 에서 비우면 됨) */
  function trash_(abs) {
    const web = path.dirname(DIR);
    let bin = path.join(web, '@Recycle');
    if (!fs.existsSync(bin)) { bin = path.join(DIR, '@지운폴더'); mkdir_(bin); }
    const stamp = kst_().slice(0, 16).replace(/[-:T ]/g, '').replace(/^(\d{8})(\d{4})$/, '$1-$2');
    let dst = path.join(bin, `take_${path.basename(abs)}_${stamp}`), i = 2;
    while (fs.existsSync(dst)) dst = path.join(bin, `take_${path.basename(abs)}_${stamp}_${i++}`);
    fs.renameSync(abs, dst);
    SCAN.delete(path.basename(abs));
    return (bin.endsWith('@Recycle') ? 'Web 휴지통(@Recycle)/' : 'Web/take/@지운폴더/') + path.basename(dst);
  }
  // 허브 프로젝트가 지워졌는데 남아 있는 테이크 체크 페이지 (1.9.0 전에는 프로젝트를 지워도 페이지가 남았음)
  const lostPages_ = () => rows_('스크립터').filter((r) => !byId_('프로젝트', r['프로젝트ID']));
  function dropPage_(r, withVideo) {
    const key = String(r['키']).trim(), folder = String(r['폴더'] || '');
    remove_(r);
    ['스크립터명단', '스크립터기록', '스크립터클립', '스크립터코멘트', '키컷', '키컷버전', '키컷코멘트'].forEach((n) =>
      rows_(n).filter((x) => String(x['키']) === key).forEach(remove_));
    let moved = '';
    if (withVideo && folder && fs.existsSync(path.join(DIR, folder))) moved = trash_(path.join(DIR, folder));
    return { key, folder, moved };
  }
  function orphans_() {             // 어느 페이지에도 연결되지 않은 작품 폴더 (프로젝트가 지워진 페이지의 폴더 포함)
    const lost = new Set(lostPages_().map((r) => String(r['키']).trim()));
    const used = new Set(rows_('스크립터').filter((r) => !lost.has(String(r['키']).trim())).map((r) => String(r['폴더'] || '')));
    let list = []; try { list = fs.readdirSync(DIR, { withFileTypes: true }); } catch {}
    return list.filter((x) => x.isDirectory() && !skip(x.name) && !used.has(N(x.name)) && !used.has(x.name)).map((x) => {
      let files = 0, bytes = 0;
      const walk = (d, depth) => { let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
        l.forEach((y) => { const q = path.join(d, y.name);
          if (y.isDirectory() && depth < 3) walk(q, depth + 1);
          else if (y.isFile()) { files++; try { bytes += fs.statSync(q).size; } catch {} } }); };
      walk(path.join(DIR, x.name), 0);
      return { name: N(x.name), files, mb: Math.round(bytes / 1048576) };
    });
  }
  function cleanLost_() {           // 프로젝트가 지워진 페이지 → 페이지·명단·기록 지우고 영상 폴더는 휴지통으로
    const out = [];
    lostPages_().forEach((r) => {
      try { const d = tx_(() => dropPage_(r, false)); out.push(d);
        if (d.folder && fs.existsSync(path.join(DIR, d.folder))) d.moved = trash_(path.join(DIR, d.folder));
        console.log(`[take] 프로젝트가 지워진 페이지 정리: ${d.key} (${d.folder}) → ${d.moved || '폴더 없음'}`); }
      catch (e) { console.log('[take] 페이지 정리 실패:', e.message); }
    });
    return out;
  }
  // 1.9.1 로 처음 켤 때 한 번: 프로젝트가 지워진 페이지와 주인 없는 폴더를 휴지통으로
  setTimeout(() => {
    const flag = path.join(DATA, 'take-cleanup-1.9.1.done');
    if (fs.existsSync(flag)) return;
    try {
      cleanLost_();
      const list = orphans_();
      list.forEach((o) => { try { console.log(`[take] 주인 없는 폴더 정리: ${o.name} → ${trash_(path.join(DIR, o.name))}`); }
        catch (e) { console.log(`[take] ${o.name} 정리 실패: ${e.message}`); } });
      fs.writeFileSync(flag, kst_() + ` · ${list.length}개 정리\n`);
    } catch (e) { console.log('[take] 첫 정리 실패:', e.message); }
  }, 8e3);

  /* ── MP4·MOV 안에서 길이·프레임레이트·시작 타임코드 읽기 (ffprobe 없이) */
  function readAt_(fd, pos, len) {
    const b = Buffer.alloc(len);
    const n = fs.readSync(fd, b, 0, len, pos);
    return n === len ? b : b.subarray(0, n);
  }
  function boxes_(buf, s, e) {
    const out = [];
    let p = s;
    while (p + 8 <= e) {
      let l = buf.readUInt32BE(p); const t = buf.toString('latin1', p + 4, p + 8); let hd = 8;
      if (l === 1) { if (p + 16 > e) break; l = Number(buf.readBigUInt64BE(p + 8)); hd = 16; } else if (l === 0) l = e - p;
      if (l < hd || p + l > e) break;
      out.push({ t, s: p + hd, e: p + l });
      p += l;
    }
    return out;
  }
  const find_ = (buf, box, t) => box && boxes_(buf, box.s, box.e).find((x) => x.t === t);
  function tcText_(f, base, drop) {
    if (drop && (base === 30 || base === 60)) {
      const d = base === 30 ? 2 : 4, per10 = base * 600 - d * 9, per1 = base * 60 - d;
      const D = Math.floor(f / per10), M = f % per10;
      f += d * 9 * D + (M > d ? d * Math.floor((M - d) / per1) : 0);
    }
    const fr = f % base, s = Math.floor(f / base) % 60, m = Math.floor(f / (base * 60)) % 60, h = Math.floor(f / (base * 3600)) % 24;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}${drop ? ';' : ':'}${pad2(fr)}`;
  }
  function meta_(file) {
    const out = { dur: 0, fps: 0, tc: '', tcs: null, nf: 0, tcf: null, tcb: 0, df: false, aud: 0 };
    let fd;
    try {
      fd = fs.openSync(file, 'r');
      const size = fs.fstatSync(fd).size;
      let pos = 0, moov = null;
      while (pos + 8 <= size) {
        const h = readAt_(fd, pos, 16);
        if (h.length < 8) break;
        let len = h.readUInt32BE(0); const type = h.toString('latin1', 4, 8); let hdr = 8;
        if (len === 1 && h.length >= 16) { len = Number(h.readBigUInt64BE(8)); hdr = 16; } else if (len === 0) len = size - pos;
        if (len < hdr) break;
        if (type === 'moov') { if (len <= 64 * 1024 * 1024) moov = readAt_(fd, pos + hdr, len - hdr); break; }
        pos += len;
      }
      if (!moov) return out;
      const root = { s: 0, e: moov.length };
      const mvhd = find_(moov, root, 'mvhd');
      if (mvhd) {
        const v1 = moov[mvhd.s] === 1;
        const ts = moov.readUInt32BE(mvhd.s + (v1 ? 20 : 12));
        const du = v1 ? Number(moov.readBigUInt64BE(mvhd.s + 24)) : moov.readUInt32BE(mvhd.s + 16);
        if (ts) out.dur = Math.round((du / ts) * 10) / 10;
      }
      for (const trak of boxes_(moov, 0, moov.length).filter((x) => x.t === 'trak')) {
        const mdia = find_(moov, trak, 'mdia');
        const hdlr = find_(moov, mdia, 'hdlr');
        const stbl = find_(moov, find_(moov, mdia, 'minf'), 'stbl');
        if (!hdlr || !stbl) continue;
        const ht = moov.toString('latin1', hdlr.s + 8, hdlr.s + 12);
        if (ht === 'vide' && !out.fps) {
          const mdhd = find_(moov, mdia, 'mdhd'), stts = find_(moov, stbl, 'stts');
          if (mdhd && stts && moov.readUInt32BE(stts.s + 4) > 0) {
            const ts = moov.readUInt32BE(mdhd.s + (moov[mdhd.s] === 1 ? 20 : 12));
            const delta = moov.readUInt32BE(stts.s + 12);
            if (delta) out.fps = Math.round((ts / delta) * 1000) / 1000;
            // 프레임 수 = stts 항목의 샘플 수 합 (편집 프로그램용 끝 TC 계산에 씀)
            const ne = moov.readUInt32BE(stts.s + 4);
            for (let i = 0; i < ne && stts.s + 16 + i * 8 <= stts.e; i++) out.nf += moov.readUInt32BE(stts.s + 8 + i * 8);
          }
        }
        if (ht === 'soun') out.aud++;
        if (ht === 'tmcd' && !out.tc) {
          const stsd = find_(moov, stbl, 'stsd');
          if (!stsd) continue;
          const ent = stsd.s + 8;
          if (moov.toString('latin1', ent + 4, ent + 8) !== 'tmcd') continue;
          const d = ent + 8;
          const flags = moov.readUInt32BE(d + 12), tsc = moov.readUInt32BE(d + 16), fdur = moov.readUInt32BE(d + 20);
          const nf = moov[d + 24];
          const co = find_(moov, stbl, 'stco') || find_(moov, stbl, 'co64');
          if (!co || moov.readUInt32BE(co.s + 4) < 1) continue;
          const off = co.t === 'co64' ? Number(moov.readBigUInt64BE(co.s + 8)) : moov.readUInt32BE(co.s + 8);
          const fb = readAt_(fd, off, 4);
          if (fb.length < 4) continue;
          const frames = fb.readUInt32BE(0);
          const base = nf || Math.round(tsc / (fdur || 1)) || 24;
          out.tc = tcText_(frames, base, !!(flags & 1));
          out.tcf = frames; out.tcb = base; out.df = !!(flags & 1);
          out.tcs = Math.round((frames / base) * 100) / 100;
        }
      }
    } catch {} finally { if (fd !== undefined) try { fs.closeSync(fd); } catch {} }
    return out;
  }

  /* ── 썸네일 (1.11.0): 회차 폴더/_thumbs/<클립>.jpg — QNAP 웹 서버가 영상과 같은 길로 내보냄
     ffmpeg 가 없으면(알파인 컨테이너) 켤 때 apk 로 한 번 설치. 실패해도 썸네일만 없고 나머지는 그대로 */
  const THUMB_DIR = '_thumbs';
  const GRADE_DIR = '_grade';
  const KC_DIR = '_keycut';     // 키컷 스틸: 작품 폴더/_keycut/<키컷ID>/<슬롯>_v<버전>.jpg (1.13.0)   // 색보정본: 회차 폴더/_grade/<원본과 같은 이름> (1.12.0)
  const { execFile } = require('child_process');
  const TH = { ff: '', state: 'check', q: [], busy: false, seen: new Set() };
  function sh_(cmd, args, ms) {
    return new Promise((res) => execFile(cmd, args, { timeout: ms || 60e3, maxBuffer: 1 << 20 }, (e, out, err) => res({ ok: !e, out: String(out || ''), err: String(err || (e && e.message) || '') })));
  }
  async function ffReady_() {
    if (TH.state === 'ok' || TH.state === 'none') return TH.state === 'ok';
    if (TH.state === 'installing') return false;
    TH.state = 'installing';
    for (const c of ['ffmpeg', '/usr/bin/ffmpeg']) { if ((await sh_(c, ['-version'], 10e3)).ok) { TH.ff = c; TH.state = 'ok'; setTimeout(pump_, 0); return true; } }
    if (fs.existsSync('/sbin/apk')) {
      console.log('[take] 썸네일용 ffmpeg 설치 중 (처음 한 번, 1~2분)');
      const r = await sh_('/sbin/apk', ['add', '--no-cache', 'ffmpeg'], 10 * 60e3);
      if (r.ok && (await sh_('ffmpeg', ['-version'], 10e3)).ok) { TH.ff = 'ffmpeg'; TH.state = 'ok'; console.log('[take] ffmpeg 설치 완료'); pump_(); return true; }
      console.log('[take] ffmpeg 설치 실패 — 썸네일 없이 계속:', r.err.slice(0, 200));
    }
    TH.state = 'none'; return false;
  }
  setTimeout(ffReady_, 5e3);
  const thumbOf_ = (dayAbs, stem) => path.join(dayAbs, THUMB_DIR, stem + '.jpg');
  function wantThumb_(dayAbs, stem, videoAbs, mtime, dur) {
    const out = thumbOf_(dayAbs, stem);
    try { if (fs.statSync(out).mtimeMs >= mtime) return true; } catch {}
    if (!TH.seen.has(out)) { TH.seen.add(out); TH.q.push({ out, src: videoAbs, dur, dayAbs }); pump_(); }
    return false;
  }
  async function pump_() {
    if (TH.busy || !TH.q.length) return;
    if (!(await ffReady_())) return;
    TH.busy = true;
    while (TH.q.length) {
      const j = TH.q.shift();
      try {
        const dir = path.dirname(j.out);
        if (!fs.existsSync(dir)) { fs.mkdirSync(dir, { recursive: true }); own_(dir); }
        // 슬레이트를 피해 클립 40% 지점, 짧으면 처음. 목록에 쓰는 크기(가로 320)
        const t = j.dur > 2 ? (j.dur * 0.4).toFixed(2) : '0';
        const tmp = j.out + '.part.jpg';
        const r = await sh_(TH.ff, ['-hide_banner', '-loglevel', 'error', '-ss', t, '-i', j.src, '-frames:v', '1',
          '-vf', 'scale=320:-2', '-q:v', '6', '-y', tmp], 60e3);
        if (r.ok && fs.existsSync(tmp)) { fs.renameSync(tmp, j.out); own_(j.out); }
        else { try { fs.unlinkSync(tmp); } catch {} console.log('[take] 썸네일 실패', path.basename(j.src), r.err.slice(0, 160)); }
      } catch (e) { console.log('[take] 썸네일 오류', e.message); }
      TH.seen.delete(j.out);
      SCAN.clear();   // 다음 훑기 때 새 썸네일을 알려 줌
    }
    TH.busy = false;
  }

  /* ── 폴더 훑기 (같은 페이지는 15초 동안 결과를 재사용) */
  const META = new Map();   // 파일 경로 → { size, mtime, m }
  const SCAN = new Map();   // 폴더 → { at, r }
  function camOf_(stem) { const m = /^([A-Z])\d{3}[A-Z]\d{3}/i.exec(stem); return m ? m[1].toUpperCase() : ''; }
  function dayNo_(name) { const m = /^(\d{1,3})\s*(?:회차|회)?/.exec(name); return m ? String(Number(m[1])) : ''; }
  function scan_(folder, fresh) {
    const hit = SCAN.get(folder);
    if (!fresh && hit && Date.now() - hit.at < 15000) return hit.r;
    const root = path.join(DIR, folder);
    const days = [], clips = [];
    let names = [];
    try { names = fs.readdirSync(root, { withFileTypes: true }).filter((x) => x.isDirectory() && !skip(x.name) && x.name !== KC_DIR).map((x) => x.name); } catch {}
    names.forEach((dn) => {
      const files = [];
      const walk = (abs, rel, depth) => {
        let list = [];
        try { list = fs.readdirSync(abs, { withFileTypes: true }); } catch { return; }
        list.forEach((x) => {
          if (skip(x.name) || x.name === THUMB_DIR || x.name === GRADE_DIR) return;
          if (x.isDirectory() && depth < 2) return walk(path.join(abs, x.name), rel + x.name + '/', depth + 1);
          if (x.isFile() && VIDEO_EXT.includes(path.extname(x.name).toLowerCase())) files.push(rel + x.name);
        });
      };
      walk(path.join(root, dn), '', 0);
      // 색보정본 — 확장자는 달라도 되고, 이름(확장자 뺀 것)으로 원본과 짝지음
      const grades = {};
      try {
        fs.readdirSync(path.join(root, dn, GRADE_DIR), { withFileTypes: true }).forEach((x) => {
          if (!x.isFile() || skip(x.name) || !VIDEO_EXT.includes(path.extname(x.name).toLowerCase())) return;
          const abs = path.join(root, dn, GRADE_DIR, x.name);
          let st; try { st = fs.statSync(abs); } catch { return; }
          let g = META.get(abs);
          if (!g || g.size !== st.size || g.mtime !== st.mtimeMs) { g = { size: st.size, mtime: st.mtimeMs, m: meta_(abs) }; META.set(abs, g); }
          grades[N(path.basename(x.name, path.extname(x.name))).toLowerCase()] =
            { f: GRADE_DIR + '/' + N(x.name), tcs: g.m.tcs, dur: g.m.dur, at: Math.round(st.mtimeMs) };
        });
      } catch {}
      let latest = 0;
      files.forEach((rel) => {
        const abs = path.join(root, dn, rel);
        let st; try { st = fs.statSync(abs); } catch { return; }
        latest = Math.max(latest, st.mtimeMs);
        let c = META.get(abs);
        if (!c || c.size !== st.size || c.mtime !== st.mtimeMs) { c = { size: st.size, mtime: st.mtimeMs, m: meta_(abs) }; META.set(abs, c); }
        const stem = N(path.basename(rel, path.extname(rel)));
        const th = wantThumb_(path.join(root, dn), path.basename(rel, path.extname(rel)), abs, st.mtimeMs, c.m.dur);
        clips.push({ th, d: N(dn), id: stem, f: N(rel), cam: camOf_(stem), tc: c.m.tc, tcs: c.m.tcs, dur: c.m.dur,
          fps: c.m.fps, nf: c.m.nf, tcf: c.m.tcf, tcb: c.m.tcb, df: c.m.df, aud: c.m.aud, file: path.basename(rel),
          size: st.size, at: Math.round(st.mtimeMs), gr: grades[stem.toLowerCase()] || null });
      });
      Object.values(grades).forEach((g) => { latest = Math.max(latest, g.at); });
      days.push({ d: N(dn), no: dayNo_(N(dn)), count: files.length, latest: Math.round(latest) });
    });
    // 썸네일 수도 넣어서, 썸네일이 새로 생기면 열려 있는 페이지가 10초 안에 받아 감
    const r = { days, clips, sig: clips.length + ':' + days.map((x) => x.latest).reduce((a, b) => Math.max(a, b), 0) + ':' + clips.filter((c) => c.th).length + ':' + clips.filter((c) => c.gr).length };
    SCAN.set(folder, { at: Date.now(), r });
    return r;
  }

  /* ── 시트 */
  const pageRow_ = (key) => rows_('스크립터').find((r) => String(r['키']).trim() === String(key || '').trim());
  function page_(r) {
    const proj = byId_('프로젝트', r['프로젝트ID']);
    return { key: String(r['키']).trim(), projectId: Number(r['프로젝트ID']) || 0, title: String(r['작품명'] || ''),
      code: proj ? String(proj['코드'] || '') : '', folder: String(r['폴더'] || ''),
      active: isOn_(r['활성']),
      until: ymd_(r['만료일']), memo: String(r['메모'] || ''), createdAt: fmt_(r['등록일']), link: LINK + String(r['키']).trim() };
  }
  function shoots_(projectId) {
    return rows_('회차').filter((x) => Number(x['프로젝트ID']) === Number(projectId) && String(x['상태']) !== '취소');
  }
  function dayLabel_(day, shoots) {
    const s = day.no && shoots.find((x) => String(x['회차']) === day.no);
    const date = s ? ymd_(s['날짜']) : '';
    return { date, place: s ? String(s['장소'] || '') : '',
      label: day.no ? `${day.no}회차` + (date ? ` · ${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일` : '') : day.d };
  }
  function marksOf_(key) {
    return rows_('스크립터클립').filter((x) => String(x['키']) === key).map((x) => ({ d: N(x['회차폴더']), id: N(x['클립']),
      s: String(x['씬'] || ''), c: String(x['컷'] || ''), t: String(x['테이크'] || ''), st: String(x['상태'] || ''),
      memo: String(x['메모'] || ''), by: String(x['수정자'] || ''), at: fmt_(x['수정시각']) }));
  }
  function commentsOf_(key, me) {
    const mk = me ? nkey_(me) : '';
    return rows_('스크립터코멘트').filter((x) => String(x['키']) === key).map((x) => ({ id: Number(x['ID']),
      d: N(x['회차폴더']), clip: N(x['클립']), who: String(x['작성자'] || ''), txt: String(x['내용'] || ''),
      at: fmt_(x['작성시각']), mine: !!mk && nkey_(x['작성자']) === mk }));
  }

  /* ── 명단: 이름은 띄어쓰기·대소문자를 빼고 비교 */
  const nkey_ = (v) => N(v).replace(/\s+/g, '').toLowerCase();
  const ROLES = { scripter: '스크립터', viewer: '보기·코멘트' };
  const membersOf_ = (key) => rows_('스크립터명단').filter((x) => String(x['키']) === String(key));
  function member_(r) {
    return { id: Number(r['ID']), name: String(r['이름'] || ''), org: String(r['소속'] || ''), role: r['역할'] === 'scripter' ? 'scripter' : 'viewer',
      pw: String(r['비번'] || ''), active: isOn_(r['활성']), createdAt: fmt_(r['등록일']), lastAt: fmt_(r['마지막접속']),
      kc: KC_ROLES.includes(String(r['키컷'])) ? String(r['키컷']) : '', dl: isOn_(r['다운로드']) };
  }
  function pin_(key) {
    const used = new Set(membersOf_(key).map((x) => String(x['비번'])));
    let p; do { p = String(crypto.randomInt(0, 10000)).padStart(4, '0'); } while (used.has(p) || /^(\d)\1{3}$/.test(p));
    return p;
  }

  /* ── 접속·재생 기록 */
  const KEEP_DAYS = 90;
  const PLAYED = new Map();        // 키|이름|회차|클립 → 마지막 기록 시각 (10분 안 중복은 건너뜀)
  function device_(ua) {
    ua = String(ua || '');
    const os = /iPhone/.test(ua) ? '아이폰' : /iPad/.test(ua) ? '아이패드' : /Android/.test(ua) ? '안드로이드'
      : /Macintosh|Mac OS X/.test(ua) ? '맥' : /Windows/.test(ua) ? '윈도우' : /Linux/.test(ua) ? '리눅스' : '';
    const br = /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /Edg\//.test(ua) ? '엣지' : /Whale/.test(ua) ? '웨일'
      : /KAKAOTALK/i.test(ua) ? '카카오톡' : /NAVER/.test(ua) ? '네이버' : /Firefox|FxiOS/.test(ua) ? '파이어폭스'
      : /CriOS|Chrome/.test(ua) ? '크롬' : /Safari/.test(ua) ? '사파리' : '';
    return [os, br].filter(Boolean).join(' ') || ua.slice(0, 40);
  }
  function log_(pg, me, kind, b, d, clip) {
    try {
      append_('스크립터기록', { '키': pg.key, '이름': me, '종류': kind, '회차폴더': d ? N(d) : '', '클립': clip ? N(clip) : '',
        '시각': nowStr_(), 'IP': String(b._ip || ''), '기기': device_(b._ua) });
    } catch (e) { console.log('[scripter] 기록 실패', e.message); }
  }
  function purge_() {
    const cut = new Date(Date.now() + 9 * 3600e3 - KEEP_DAYS * 864e5).toISOString().slice(0, 16).replace('T', ' ');
    let n = 0;
    try { tx_(() => { rows_('스크립터기록').forEach((r) => { if (String(r['시각']) < cut) { remove_(r); n++; } }); }); } catch {}
    if (n) console.log(`[scripter] ${KEEP_DAYS}일 지난 기록 ${n}줄 지움`);
  }
  setTimeout(purge_, 30e3); setInterval(purge_, 24 * 3600e3);

  /* ── 공개: 이름 + 그 사람 비밀번호로 들어오기 */
  function auth_(b) {
    const r = pageRow_(b.p);
    if (!r) return { err: { ok: false, error: 'none' } };
    const pg = page_(r);
    if (!pg.active) return { err: { ok: false, error: 'off', title: pg.title } };
    if (isExpired_(pg.until)) return { err: { ok: false, error: 'expired', title: pg.title } };
    const nk = nkey_(b.name);
    const lkIp = b._ip ? 'spw:' + pg.key + ':' + b._ip : '';
    const lkNm = nk ? 'spn:' + pg.key + ':' + nk : '';
    const wait = Math.max(lkIp ? lockedFor_(lkIp) : 0, lkNm ? lockedFor_(lkNm) : 0);
    if (wait) return { err: { ok: false, error: 'locked', min: Math.ceil(wait / 60000) } };
    const pw = String(b.pw || '').trim();
    const m = nk && pw ? membersOf_(pg.key).find((x) => nkey_(x['이름']) === nk && String(x['비번']) === pw && isOn_(x['활성'])) : null;
    if (!m) { if (lkIp) failed_(lkIp); if (lkNm) failed_(lkNm); return { err: { ok: false, error: 'pw' } }; }
    if (lkIp) fails.delete(lkIp);
    if (lkNm) fails.delete(lkNm);
    return { pg, role: m['역할'] === 'scripter' ? 'scripter' : 'viewer', me: String(m['이름']), org: String(m['소속'] || ''), row: m };
  }
  const txt_ = (v, n) => String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, n);
  const num_ = (v) => String(v == null ? '' : v).replace(/[^0-9A-Za-z\-]/g, '').slice(0, 8);
  function hasClip_(pg, d, id) { return scan_(pg.folder).clips.some((c) => c.d === N(d) && c.id === N(id)); }

  function pub(b) {
    const a = String(b.action || '');
    if (a.startsWith('keycut.')) return kcPub_(a, b);
    if (a === 'scripter.meta') {
      const r = pageRow_(b.p);
      if (!r) return { ok: false, error: 'none' };
      const pg = page_(r);
      if (!pg.active) return { ok: false, error: 'off', title: pg.title };
      if (isExpired_(pg.until)) return { ok: false, error: 'expired', title: pg.title };
      return { ok: true, title: pg.title, code: pg.code, admin: isAdmin_(b) };
    }
    // 허브에 로그인한 관리자는 명단 없이 들어옴 (스크립터와 같은 권한)
    const x = isAdmin_(b) && !b.name ? (() => { const r = pageRow_(b.p); return r ? { pg: page_(r), role: 'scripter', me: String(b._admin.name || b._admin.user), org: '맹그라미' }
      : { err: { ok: false, error: 'none' } }; })() : auth_(b);
    if (x.err) return x.err;
    const { pg, role, me } = x;
    if (a === 'scripter.open' || a === 'scripter.sync') {
      if (a === 'scripter.open') {
        try { patch_(x.row, { '마지막접속': nowStr_() }); } catch {}
        if (!b.fresh) log_(pg, me, '접속', b);
      }
      const sc = scan_(pg.folder, a === 'scripter.open' && !!b.fresh);
      const out = { ok: true, role, me, org: x.org, sig: sc.sig, marks: marksOf_(pg.key), comments: commentsOf_(pg.key, me),
        admin: isAdmin_(b), kc: kcSet_(pg.key), kcRole: isAdmin_(b) ? '관리' : String((x.row && x.row['키컷']) || ''),
        dl: isAdmin_(b) || !!(x.row && isOn_(x.row['다운로드'])) };
      if (a === 'scripter.sync' && b.sig === sc.sig) return out;
      const sh = shoots_(pg.projectId);
      return Object.assign(out, { title: pg.title, code: pg.code,
        base: BASE + encodeURIComponent(pg.folder) + '/',
        days: sc.days.map((d) => Object.assign({ d: d.d, no: d.no, count: d.count }, dayLabel_(d, sh))),
        clips: sc.clips.map((c) => ({ d: c.d, id: c.id, f: c.f, cam: c.cam, tc: c.tc, tcs: c.tcs, dur: c.dur, fps: c.fps, at: c.at, th: c.th, gr: c.gr })) });
    }
    if (a === 'scripter.play') {
      if (!hasClip_(pg, b.d, b.clip)) return { ok: true };
      const k = [pg.key, nkey_(me), N(b.d), N(b.clip)].join('|');
      if (Date.now() - (PLAYED.get(k) || 0) < 10 * 60e3) return { ok: true };
      PLAYED.set(k, Date.now());
      if (PLAYED.size > 20000) PLAYED.clear();
      log_(pg, me, '재생', b, b.d, b.clip);
      return { ok: true };
    }
    if (a === 'scripter.mark') {
      if (role !== 'scripter') return { ok: false, error: '스크립터 역할만 표시할 수 있어요.' };
      if (!hasClip_(pg, b.d, b.clip)) return { ok: false, error: '클립을 찾지 못했어요. 새로고침해 주세요.' };
      const st = STATUS.includes(String(b.st)) ? String(b.st) : '';
      const set = { '씬': num_(b.s), '컷': num_(b.c), '테이크': num_(b.t), '상태': st, '메모': txt_(b.memo, 1000),
        '수정자': me, '수정시각': nowStr_() };
      return tx_(() => {
        const r = rows_('스크립터클립').find((y) => String(y['키']) === pg.key && N(y['회차폴더']) === N(b.d) && N(y['클립']) === N(b.clip));
        const empty = !set['씬'] && !set['컷'] && !set['테이크'] && !set['상태'] && !set['메모'];
        if (r) { if (empty) remove_(r); else patch_(r, set); }
        else if (!empty) append_('스크립터클립', Object.assign({ '키': pg.key, '회차폴더': N(b.d), '클립': N(b.clip) }, set));
        return { ok: true, at: set['수정시각'] };
      });
    }
    if (a === 'scripter.comment') {
      const t = txt_(b.txt, 1000), who = me;
      if (!t) return { ok: false, error: '내용을 적어 주세요.' };
      if (!hasClip_(pg, b.d, b.clip)) return { ok: false, error: '클립을 찾지 못했어요. 새로고침해 주세요.' };
      return tx_(() => {
        const id = nextId_('스크립터코멘트');
        append_('스크립터코멘트', [id, pg.key, N(b.d), N(b.clip), who, t, nowStr_(), '', role === 'scripter']);
        return { ok: true, id };
      });
    }
    if (a === 'scripter.uncomment') {
      return tx_(() => {
        const r = rows_('스크립터코멘트').find((y) => String(y['키']) === pg.key && Number(y['ID']) === Number(b.id));
        if (!r) return { ok: true };
        if (nkey_(r['작성자']) !== nkey_(me)) return { ok: false, error: '내가 쓴 코멘트만 지울 수 있어요.' };
        remove_(r);
        return { ok: true };
      });
    }
    if (a === 'scripter.csv') return exportOut_(pg, b);
    // 클립 받기 (1.21.0): 허락받은 사람(명단 '다운로드')과 허브 관리자만. 1회용 주소(1시간)로 워터마크 없이 파일 그대로
    if (a === 'scripter.dl') {
      if (!(isAdmin_(b) || (x.row && isOn_(x.row['다운로드'])))) return { ok: false, error: '다운로드 허락을 받은 사람만 받을 수 있어요.' };
      const c = scan_(pg.folder).clips.find((y) => y.d === N(b.d) && y.id === N(b.clip));
      if (!c) return { ok: false, error: '클립을 찾지 못했어요. 새로고침해 주세요.' };
      const grade = b.which === 'grade';
      if (grade && !c.gr) return { ok: false, error: '이 클립은 색보정본이 없어요.' };
      const abs = realIn_(path.join(DIR, pg.folder), c.d + '/' + (grade ? c.gr.f : c.f));
      if (!abs) return { ok: false, error: '파일을 찾지 못했어요.' };
      // 색보정본은 원본과 이름이 같아서 받을 때 _GRADE 를 붙임
      const ext = path.extname(abs), nm = grade ? N(path.basename(abs, ext)) + '_GRADE' + ext : N(path.basename(abs));
      const L = NASF.fileLink(abs, me, `테이크 체크 ${pg.title} · ${c.d}/${nm}`, nm);
      log_(pg, me, grade ? '다운로드(색보정본)' : '다운로드', b, c.d, c.id);
      return { ok: true, url: '/f/' + L.token, name: nm, size: L.size, expires: L.expires };
    }
    return { ok: false, error: 'unknown action' };
  }
  /** root 아래 상대 경로 → 실제 경로 (맥 NFD 이름도 찾음) */
  function realIn_(root, rel) {
    let cur = root;
    for (const sg of String(rel).split('/').filter(Boolean)) {
      if (sg === '..' || sg === '.') return null;
      let nx = path.join(cur, sg);
      if (!fs.existsSync(nx)) { let hit; try { hit = fs.readdirSync(cur).find((n) => N(n) === N(sg)); } catch {} if (!hit) return null; nx = path.join(cur, hit); }
      cur = nx;
    }
    return cur.startsWith(root + path.sep) && fs.existsSync(cur) && fs.statSync(cur).isFile() ? cur : null;
  }

  /* ── 내보내기: 엑셀 CSV · 리졸브 메타데이터 CSV · 프리미어 ALE */
  const FMT = {
    csv: { tag: '테이크체크', ext: 'csv', mime: 'text/csv;charset=utf-8' },
    resolve: { tag: '리졸브', ext: 'csv', mime: 'text/csv;charset=utf-8' },
    ale: { tag: '프리미어', ext: 'ale', mime: 'text/plain;charset=utf-8' },
  };
  function exportOut_(pg, b) {
    const fmt = FMT[b.fmt] ? b.fmt : 'csv';
    const r = rowsFor_(pg, b.d);
    const text = fmt === 'resolve' ? resolve_(r) : fmt === 'ale' ? ale_(r) : csv_(r);
    const name = `${pg.code || 'TAKE'}_${FMT[fmt].tag}_${b.d ? N(b.d) : '전체'}_${kst_().slice(0, 10)}.${FMT[fmt].ext}`;
    return { ok: true, csv: text, name, mime: FMT[fmt].mime, rows: r.list.length, marked: r.list.filter((x) => hasMark_(x.m)).length };
  }
  // 회차 → 촬영 시각 → 클립 이름 순, 표시·코멘트를 붙여서
  function rowsFor_(pg, onlyDay) {
    const sc = scan_(pg.folder, true), sh = shoots_(pg.projectId);
    const dayInfo = {}; sc.days.forEach((d) => { dayInfo[d.d] = Object.assign({ no: d.no }, dayLabel_(d, sh)); });
    const mk = {}; marksOf_(pg.key).forEach((m) => { mk[m.d + '\u0000' + m.id] = m; });
    const cm = {}; commentsOf_(pg.key).forEach((c) => { (cm[c.d + '\u0000' + c.clip] = cm[c.d + '\u0000' + c.clip] || []).push(`${c.who}: ${c.txt}`); });
    const list = sc.clips.filter((c) => !onlyDay || c.d === N(onlyDay)).sort((x, y) => {
      const nx = Number(dayInfo[x.d].no) || 9999, ny = Number(dayInfo[y.d].no) || 9999;
      if (nx !== ny) return nx - ny;
      if (x.d !== y.d) return x.d.localeCompare(y.d);
      if (x.tcs != null && y.tcs != null && x.tcs !== y.tcs) return x.tcs - y.tcs;
      return x.id.localeCompare(y.id);
    }).map((c) => ({ c, m: mk[c.d + '\u0000' + c.id] || {}, di: dayInfo[c.d], cm: cm[c.d + '\u0000' + c.id] || [] }));
    return { list };
  }
  const hasMark_ = (m) => !!(m.s || m.c || m.t || m.st || m.memo);
  const slate_ = (m) => [m.s, m.c, m.t].map((v) => String(v == null ? '' : v).trim()).filter(Boolean).join('-');
  const note_ = (x) => [x.m.memo, ...x.cm].map((v) => String(v || '').trim()).filter(Boolean).join(' / ');
  const qc_ = (v) => { const s = v == null ? '' : String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

  // 엑셀용 (BOM 포함 → 엑셀에서 한글이 안 깨짐)
  function csv_(r) {
    const head = ['회차', '날짜', '클립', '카메라', '시작 TC', '길이(초)', '씬', '컷', '테이크', '상태', '스크립터 메모', '코멘트', '수정자', '수정시각'];
    const lines = r.list.map(({ c, m, di, cm }) => [di.no ? di.no + '회차' : c.d, di.date, c.id, c.cam, c.tc, c.dur, m.s, m.c, m.t,
      LABEL[m.st] || '', m.memo, cm.join(' / '), m.by, m.at].map(qc_).join(','));
    return '\ufeff' + [head.join(','), ...lines].join('\n');
  }

  // 리졸브: File > Import Metadata To > Media Pool. 파일 이름으로 맞춤.
  // BOM을 넣으면 첫 칸 이름(File Name)을 못 알아보므로 넣지 않음. 표시가 있는 클립만 (빈 값으로 덮어쓰지 않게).
  function resolve_(r) {
    const head = ['File Name', 'Scene', 'Shot', 'Take', 'Good Take', 'Camera #', 'Shoot Day', 'Description', 'Comments', 'Keywords'];
    const lines = r.list.filter((x) => hasMark_(x.m)).map((x) => {
      const { c, m, di } = x, st = LABEL[m.st] || '';
      return [c.file || c.id, m.s, m.c, m.t, m.st === 'ok' ? '1' : '', c.cam, di.no || '',
        [slate_(m), st].filter(Boolean).join(' '), note_(x), st].map(qc_).join(',');
    });
    return [head.join(','), ...lines].join('\r\n') + '\r\n';
  }

  // 프리미어: 파일 > 가져오기로 .ale를 열면 오프라인 클립이 생기고, '미디어 연결'로 영상과 이어 붙임.
  // 이름 = 클립 파일 이름(확장자 빼고) → 연결할 때 이름으로 바로 찾음. 모든 클립을 넣음 (빈 표시 클립도 빈 칸으로).
  const FPS_LABEL_ = (f) => { const t = [23.976, 24, 25, 29.97, 30, 47.952, 48, 50, 59.94, 60]; const n = t.find((x) => Math.abs(x - f) < 0.01); return n ? String(n) : String(Math.round(f) || 24); };
  function ale_(r) {
    const clean = (v) => String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ').trim();
    const cnt = {}; r.list.forEach(({ c }) => { if (c.fps) { const k = FPS_LABEL_(c.fps); cnt[k] = (cnt[k] || 0) + 1; } });
    const fps = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || '24';
    const head = ['Name', 'Tracks', 'Start', 'End', 'Tape', 'Source File', 'Scene', 'Shot', 'Take', 'Camera', 'Circled', 'Description', 'Comments'];
    const lines = r.list.map((x) => {
      const { c, m } = x;
      const base = c.tcb || Math.round(c.fps) || Math.round(Number(fps)) || 24, drop = !!c.df;
      const f0 = c.tcf != null ? c.tcf : 0;
      const len = c.nf || Math.round((c.dur || 0) * (c.fps || base));
      const st = LABEL[m.st] || '';
      return [c.id, c.aud ? 'VA1A2' : 'V', tcText_(f0, base, drop), tcText_(f0 + len, base, drop), c.id, c.file || c.id,
        m.s, m.c, m.t, c.cam, m.st === 'ok' ? '1' : '', [slate_(m), st].filter(Boolean).join(' '), note_(x)].map(clean).join('\t');
    });
    return ['Heading', 'FIELD_DELIM\tTABS', 'VIDEO_FORMAT\t1080', 'AUDIO_FORMAT\t48khz', 'FPS\t' + fps, '',
      'Column', head.join('\t'), '', 'Data', ...lines].join('\r\n') + '\r\n';
  }

  /* ── 회차 폴더 만들기: 프로젝트의 촬영 회차마다 '08회차_1118' */
  function makeDays_(pg) {
    const root = path.join(DIR, pg.folder);
    mkdir_(root);
    const have = new Set();
    try { fs.readdirSync(root, { withFileTypes: true }).forEach((x) => { if (x.isDirectory()) { const n = dayNo_(N(x.name)); if (n) have.add(n); } }); } catch {}
    const made = [];
    shoots_(pg.projectId).forEach((s) => {
      const no = String(Number(String(s['회차']).replace(/[^0-9]/g, '')) || '');
      if (!no || have.has(no)) return;
      const date = ymd_(s['날짜']);
      const name = `${pad2(no)}회차` + (date ? '_' + date.slice(5, 7) + date.slice(8, 10) : '');
      mkdir_(path.join(root, name));
      have.add(no); made.push(name);
    });
    SCAN.delete(pg.folder);
    return made;
  }

  /* ── 관리 (허브 로그인) */
  function admin(a, b) {
    if (a.startsWith('keycut.')) return kcAdmin_(a, b);
    if (a === 'scripter.list') {
      const pages = rows_('스크립터').map(page_);
      const marks = rows_('스크립터클립'), cms = rows_('스크립터코멘트');
      // 마지막 활동: 접속·재생·표시·코멘트 가운데 가장 최근 (목록을 '지금 찍는 작품' 순으로 정렬하는 데 씀)
      const last = {};
      const bump = (k, t) => { t = fmt_(t); if (t && (!last[k] || t > last[k])) last[k] = t; };
      marks.forEach((x) => bump(String(x['키']), x['수정시각']));
      cms.forEach((x) => bump(String(x['키']), x['작성시각']));
      rows_('스크립터기록').forEach((x) => bump(String(x['키']), x['시각']));
      return { ok: true, ready: ready(), dir: DIR, pages: pages.map((p) => {
        const sc = scan_(p.folder);
        const my = marks.filter((m) => String(m['키']) === p.key);
        const sh = shoots_(p.projectId);
        const proj = byId_('프로젝트', p.projectId);
        return Object.assign(p, { clips: sc.clips.length, members: membersOf_(p.key).map(member_),
          lastAt: last[p.key] || '', stage: proj ? String(proj['단계'] || '') : '', lost: !proj,
          marked: my.filter((m) => m['상태']).length, ok: my.filter((m) => m['상태'] === 'ok').length,
          ng: my.filter((m) => m['상태'] === 'ng').length,
          comments: cms.filter((c) => String(c['키']) === p.key).length,
          unread: cms.filter((c) => String(c['키']) === p.key && !isTrue_(c['읽음'])).length,
          days: sc.days.map((d) => {
            const dm = my.filter((m) => N(m['회차폴더']) === d.d);
            return Object.assign({ d: d.d, count: d.count, marked: dm.filter((m) => m['상태']).length }, dayLabel_(d, sh));
          }) });
      }) };
    }
    if (a === 'scripter.summary') {
      // 허브 프로젝트 창에 한 줄로 보여 줄 요약 (그 프로젝트의 테이크 체크 페이지)
      const r = rows_('스크립터').find((x) => Number(x['프로젝트ID']) === Number(b.projectId));
      if (!r) return { ok: true, page: null };
      const p = page_(r);
      const my = rows_('스크립터클립').filter((m) => String(m['키']) === p.key);
      return { ok: true, page: { key: p.key, title: p.title, active: p.active, expired: isExpired_(p.until),
        clips: scan_(p.folder).clips.length, marked: my.filter((m) => m['상태']).length,
        unread: rows_('스크립터코멘트').filter((c) => String(c['키']) === p.key && !isTrue_(c['읽음'])).length,
        members: membersOf_(p.key).filter((x) => isOn_(x['활성'])).length, link: LINK + p.key,
        // 프로젝트 방 '외부 접속' 칸 (1.25.0): 명단 — 비밀번호는 빼고
        people: membersOf_(p.key).map(member_).map(({ pw, ...m }) => m) } };
    }
    if (a === 'scripter.save') {
      const set = { '작품명': txt_(b.title, 80), '만료일': b.until || '', '활성': b.active !== false, '메모': txt_(b.memo, 500) };
      const r = b.key ? pageRow_(b.key) : null;
      if (r) { patch_(r, set); return { ok: true, key: String(r['키']).trim(), link: LINK + String(r['키']).trim() }; }
      const proj = byId_('프로젝트', b.projectId);
      if (!proj) return { ok: false, error: '프로젝트를 골라 주세요.' };
      if (!set['작품명']) set['작품명'] = String(proj['이름'] || '');
      let key;
      do { key = crypto.randomBytes(8).toString('base64url').replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase(); }
      while (key.length < 8 || pageRow_(key));
      const code = String(proj['코드'] || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
      const folder = (code || 'SCR') + '_' + key;
      append_('스크립터', Object.assign({ '키': key, '프로젝트ID': Number(b.projectId), '폴더': folder, '등록일': nowStr_() }, set));
      const pg = page_(pageRow_(key));
      let made = [], folderError = '';
      try { made = makeDays_(pg); } catch (e) { folderError = `NAS 폴더를 만들지 못했어요 (${String(e.message || e)}). 컨테이너 설정을 확인해 주세요.`; }
      return { ok: true, key, link: pg.link, folder, made, folderError };
    }
    if (a === 'scripter.folders') {
      const r = pageRow_(b.key);
      if (!r) return { ok: false, error: '페이지를 찾지 못했어요.' };
      try { const pg = page_(r); const made = makeDays_(pg); kcEnsure_(pg); return { ok: true, made }; }
      catch (e) { return { ok: false, error: `NAS 폴더를 만들지 못했어요 (${String(e.message || e)})` }; }
    }
    if (a === 'scripter.delete') {
      const r = pageRow_(b.key);
      if (!r) return { ok: true };
      const key = String(r['키']).trim(), folder = String(r['폴더'] || '');
      remove_(r);
      membersOf_(key).forEach(remove_);
      rows_('스크립터기록').filter((x) => String(x['키']) === key).forEach(remove_);
      if (b.withData) ['스크립터클립', '스크립터코멘트'].forEach((n) => rows_(n).filter((x) => String(x['키']) === key).forEach(remove_));
      let moved = '';
      if (b.withVideo && folder && fs.existsSync(path.join(DIR, folder))) {
        try { moved = trash_(path.join(DIR, folder)); } catch (e) { return { ok: true, folder, moveError: e.message }; }
      }
      return { ok: true, folder, moved };   // withVideo 가 아니면 영상 폴더는 그대로 둡니다
    }
    if (a === 'scripter.orphans') return { ok: true, list: orphans_() };
    if (a === 'scripter.trash') {
      const name = N(b.name || '');
      if (!name || name.includes('/') || name.includes('..') || skip(name)) return { ok: false, error: '폴더 이름이 올바르지 않아요.' };
      if (!orphans_().some((o) => o.name === name)) return { ok: false, error: '페이지에 연결된 폴더는 여기서 지울 수 없어요. 페이지를 지울 때 함께 지워 주세요.' };
      const lost = lostPages_().find((r) => N(r['폴더']) === name);
      try { if (lost) return { ok: true, moved: dropPage_(lost, true).moved }; return { ok: true, moved: trash_(path.join(DIR, name)) }; }
      catch (e) { return { ok: false, error: `옮기지 못했어요: ${e.message}` }; }
    }
    if (a === 'scripter.member.save') {
      const pr = pageRow_(b.key);
      if (!pr) return { ok: false, error: '페이지를 찾지 못했어요.' };
      const key = String(pr['키']).trim();
      const name = txt_(b.name, 40).replace(/\s+/g, ' ');
      if (!name) return { ok: false, error: '이름을 적어 주세요.' };
      const role = b.role === 'scripter' ? 'scripter' : 'viewer';
      const list = membersOf_(key);
      const cur = b.id ? list.find((x) => Number(x['ID']) === Number(b.id)) : null;
      if (list.some((x) => x !== cur && nkey_(x['이름']) === nkey_(name)))
        return { ok: false, error: `'${name}' 은 이미 명단에 있어요. 동명이인이면 '김수연(연출)'처럼 구분해 주세요.` };
      let pw = String(b.pw == null ? '' : b.pw).trim();
      if (pw && !/^\d{4,8}$/.test(pw)) return { ok: false, error: '비밀번호는 숫자 4~8자리로 적어 주세요.' };
      if (pw && list.some((x) => x !== cur && String(x['비번']) === pw)) return { ok: false, error: '다른 사람과 같은 비밀번호예요.' };
      const org = txt_(b.org, 30);
      if (cur) {
        const set = { '이름': name, '역할': role, '활성': b.active !== false, '소속': org };
        if (b.newPw) set['비번'] = pin_(key); else if (pw) set['비번'] = pw;
        patch_(cur, set);
        return { ok: true, id: Number(cur['ID']) };
      }
      const id = nextId_('스크립터명단');
      append_('스크립터명단', [id, key, name, role, pw || pin_(key), true, nowStr_(), '', org]);
      return { ok: true, id };
    }
    if (a === 'scripter.member.import') {
      // 엑셀 한꺼번에: 이미 있는 이름은 건너뜀, 비밀번호 비면 자동
      const pr = pageRow_(b.key);
      if (!pr) return { ok: false, error: '페이지를 찾지 못했어요.' };
      const key = String(pr['키']).trim();
      const rows = Array.isArray(b.rows) ? b.rows.slice(0, 500) : [];
      const added = [], skipped = [], errors = [];
      {   // 관리 요청은 이미 한 묶음(트랜잭션) 안에서 돌아갑니다
        rows.forEach((r, i) => {
          const name = txt_(r.name, 40).replace(/\s+/g, ' ');
          const line = Number(r.line) || i + 2;
          if (!name) return errors.push({ line, name: '', why: '이름이 비어 있어요' });
          const list = membersOf_(key);
          if (list.some((x) => nkey_(x['이름']) === nkey_(name))) return skipped.push({ line, name });
          let pw = String(r.pw == null ? '' : r.pw).trim();
          if (pw && !/^\d{4,8}$/.test(pw)) return errors.push({ line, name, why: '비밀번호는 숫자 4~8자리' });
          if (pw && list.some((x) => String(x['비번']) === pw)) return errors.push({ line, name, why: '다른 사람과 같은 비밀번호' });
          const role = /스크립터|scripter/i.test(String(r.role || '')) ? 'scripter' : 'viewer';
          const id = nextId_('스크립터명단');
          append_('스크립터명단', [id, key, name, role, pw || pin_(key), true, nowStr_(), '', txt_(r.org, 30)]);
          added.push({ line, name });
        });
      }
      return { ok: true, added, skipped, errors };
    }
    if (a === 'scripter.log') {
      const pr = pageRow_(b.key);
      if (!pr) return { ok: false, error: '페이지를 찾지 못했어요.' };
      const key = String(pr['키']).trim();
      const nk = b.name ? nkey_(b.name) : '', ck = b.clip ? N(b.clip).toLowerCase() : '';
      const list = rows_('스크립터기록').filter((x) => String(x['키']) === key
        && (!nk || nkey_(x['이름']) === nk) && (!ck || N(x['클립']).toLowerCase().includes(ck)))
        .map((x) => ({ who: String(x['이름']), kind: String(x['종류']), d: N(x['회차폴더']), clip: N(x['클립']),
          at: String(x['시각']), ip: String(x['IP']), dev: String(x['기기']) }))
        .sort((p, q) => (p.at < q.at ? 1 : p.at > q.at ? -1 : 0));
      return { ok: true, total: list.length, rows: list.slice(0, 500), keepDays: KEEP_DAYS };
    }
    if (a === 'scripter.member.dl') {
      // 명단 한 사람에게 클립 다운로드 허락 켜기/끄기
      const r = rows_('스크립터명단').find((x) => String(x['키']) === String(b.key) && Number(x['ID']) === Number(b.mid));
      if (!r) return { ok: false, error: '명단에서 찾지 못했어요.' };
      patch_(r, { '다운로드': !!b.on });
      return { ok: true };
    }
    if (a === 'scripter.member.delete') {
      const r = rows_('스크립터명단').find((x) => String(x['키']) === String(b.key) && Number(x['ID']) === Number(b.id));
      if (r) remove_(r);
      return { ok: true };
    }
    if (a === 'scripter.markRead') {
      rows_('스크립터코멘트').filter((c) => String(c['키']) === String(b.key) && !isTrue_(c['읽음'])).forEach((c) => patch_(c, { '읽음': true }));
      return { ok: true };
    }
    if (a === 'scripter.csv') {
      const r = pageRow_(b.key);
      if (!r) return { ok: false, error: '페이지를 찾지 못했어요.' };
      return exportOut_(page_(r), b);
    }
    return { ok: false, error: 'unknown action' };
  }

  /* 허브 첫 화면 배지용 (폴더는 훑지 않음) */
  function bundle() {
    const cms = rows_('스크립터코멘트');
    const pages = rows_('스크립터');
    return { pages: pages.filter((r) => isOn_(r['활성'])).length,
      unread: cms.filter((c) => !isTrue_(c['읽음'])).length,
      // 1.26.0: 프로젝트 방·홈 '결정할 일' 에서 프로젝트별로 씀
      byProject: pages.filter((r) => Number(r['프로젝트ID']) > 0).map((r) => { const k = String(r['키']).trim();
        return { projectId: Number(r['프로젝트ID']), key: k, title: String(r['작품명'] || ''), active: isOn_(r['활성']),
          unread: cms.filter((c) => String(c['키']).trim() === k && !isTrue_(c['읽음'])).length,
          // 1.27.0: 프로젝트 방 '사람' 탭의 테이크 체크 칸 — 관리자 첫 화면에만 실리므로 비밀번호도 (안내 복사용)
          members: rows_('스크립터명단').filter((m) => String(m['키']).trim() === k).map((m) => ({ id: Number(m['ID']), personId: Number(m['사람ID']) || 0, pw: String(m['비번'] || ''),
            name: String(m['이름'] || ''), org: String(m['소속'] || ''), role: String(m['역할'] || 'viewer'), active: isOn_(m['활성']),
            kc: String(m['키컷'] || ''), dl: isTrue_(m['다운로드']) })) }; }) };
  }


  /* ═══════════ 키컷 리뷰 (1.13.0 → 1.14.0 폴더 방식) ═══════════
     테이크 체크 페이지(키)와 같은 작품·같은 명단. 명단의 '키컷' 칸이 승인/보기 인 사람과 허브 관리자만 들어옴.
     스틸은 작품 폴더/_keycut/ 아래 칸마다 폴더 하나 — 파일 이름은 클립 이름 (같은 클립을 다시 넣으면 _v2, _v3 …)
       _keycut/1_LOG/  2_REC709/  3_LUT/  4_STILL/  5_GRADE/  6_SELECT/      (1.20.0: 6칸, 화면에는 고른 4칸)
     4_STILL  = 현장 스틸 (현장 라이브 그레이딩 등에서 따로 올림)
     6_SELECT = 키컷 셀렉: 테이크 체크에서 감독·관리자가 멈춘 장면을 NAS 가 영상에서 바로 뽑은 그림.
                색보정본(_grade)이 있으면 같은 장면을 5_GRADE 에도 뽑아 넣음.
     예전 폴더는 처음 열 때 새 이름으로 바꿈 (1.18: 4_GRADE → 5_GRADE / 1.19: 1_REC709 → 2_REC709, 2_LUT → 3_LUT, 3_STILL → 6_SELECT)
     파일이 들어오면 그 클립의 키컷이 저절로 생김 (씬·컷·테이크는 스크립터 표시에서) */
  const KC_ROLES = ['승인', '보기'];
  const KC_SLOTS = ['log', '709', 'lut', 'st', 'gr', 'sel'];
  const KC_DIRS = { log: '1_LOG', '709': '2_REC709', lut: '3_LUT', st: '4_STILL', gr: '5_GRADE', sel: '6_SELECT' };
  // 예전 폴더 이름 → 새 이름 (순서대로, 새 이름이 이미 있으면 건너뜀)
  const KC_OLD = [['4_GRADE', '5_GRADE'], ['3_STILL', '6_SELECT'], ['2_LUT', '3_LUT'], ['1_REC709', '2_REC709']];
  const KCMIG = new Set();
  function kcMigrate_(root) {
    if (KCMIG.has(root)) return;
    KCMIG.add(root);
    KC_OLD.forEach(([o, n]) => {
      const a = path.join(root, o), b = path.join(root, n);
      try { if (fs.existsSync(a) && !fs.existsSync(b)) { fs.renameSync(a, b); console.log(`[keycut] 폴더 이름 바꿈: ${a} → ${n}`); } }
      catch (e) { console.log('[keycut] 폴더 이름 바꾸기 실패', a, e.message); }
    });
  }
  const KC_ST = ['ok', 'fix'];
  const KC_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
  const KC_IMG = ['.jpg', '.jpeg', '.png', '.webp'];
  // 워커가 허브 로그인 쿠키를 확인하고 _admin 을 붙여 보냄 → 여기서 다시 QNAP 그룹으로 관리자 확인
  const isAdmin_ = (b) => !!(b && b._admin && b._admin.user && roleOf_(String(b._admin.user)) === 'admin');
  const kcSet_ = (key) => rows_('키컷').filter((x) => String(x['키']) === key).map((x) => N(x['회차폴더']) + '|' + N(x['클립']));
  function kcAuth_(b) {
    if (isAdmin_(b)) {
      const r = pageRow_(b.p);
      if (!r) return { err: { ok: false, error: 'none' } };
      return { pg: page_(r), role: 'admin', me: String(b._admin.name || b._admin.user), org: '맹그라미' };
    }
    if (!b.name && !b.pw) {
      const r = pageRow_(b.p);
      return { err: { ok: false, error: r ? 'login' : 'none', title: r ? page_(r).title : '' } };
    }
    const x = auth_(b);
    if (x.err) return x;
    const kc = String(x.row['키컷'] || '');
    if (!KC_ROLES.includes(kc)) return { err: { ok: false, error: 'nokc', title: x.pg.title } };
    return { pg: x.pg, role: kc === '승인' ? 'approve' : 'view', me: x.me, org: x.org, row: x.row };
  }
  const kcRoot_ = (pg) => path.join(DIR, pg.folder, KC_DIR);
  function kcEnsure_(pg) {
    if (!pg.folder || !fs.existsSync(path.join(DIR, pg.folder))) return;
    const root = kcRoot_(pg);
    if (!fs.existsSync(root)) { fs.mkdirSync(root, { recursive: true }); own_(root); }
    kcMigrate_(root);
    Object.values(KC_DIRS).forEach((d) => { const a = path.join(root, d); if (!fs.existsSync(a)) { fs.mkdirSync(a); own_(a); } });
  }
  // 파일 이름 → 클립: ① 클립 이름으로 시작 (가장 긴 것) ② 롤·클립 번호(A002C003)가 같은 것
  function kcMatch_(stem, clips) {
    const F = stem.toUpperCase();
    let best = null;
    clips.forEach((c) => { const id = c.id.toUpperCase(); if ((F === id || F.startsWith(id + '_') || F.startsWith(id + '.') || F.startsWith(id + ' ')) && (!best || id.length > best.id.length)) best = c; });
    if (best) return best;
    const m = F.match(/^([A-Z]\d{3}[A-Z]\d{3})/);
    return m ? clips.find((c) => c.id.toUpperCase().startsWith(m[1])) || null : null;
  }
  const KCSCAN = new Map();
  function kcScan_(pg, fresh) {
    const hit = KCSCAN.get(pg.folder);
    if (!fresh && hit && Date.now() - hit.at < 15000) return hit.r;
    const clips = scan_(pg.folder).clips;
    kcMigrate_(kcRoot_(pg));
    const by = {}, loose = [];
    let latest = 0, n = 0;
    KC_SLOTS.forEach((sl) => {
      const dir = path.join(kcRoot_(pg), KC_DIRS[sl]);
      let list = [];
      try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      list.forEach((x) => {
        if (!x.isFile() || x.name.startsWith('.') || x.name.startsWith('@') || !KC_IMG.includes(path.extname(x.name).toLowerCase())) return;
        const abs = path.join(dir, x.name);
        let st; try { st = fs.statSync(abs); } catch { return; }
        const stem = N(path.basename(x.name, path.extname(x.name)));
        const c = kcMatch_(stem, clips);
        if (!c) { loose.push(KC_DIRS[sl] + '/' + N(x.name)); return; }
        const vm = stem.match(/_v(\d+)$/i);
        const th = wantThumb_(dir, path.basename(x.name, path.extname(x.name)), abs, st.mtimeMs, 0);
        const k = c.d + '|' + c.id;
        (by[k] = by[k] || { d: c.d, id: c.id, v: {} });
        (by[k].v[sl] = by[k].v[sl] || []).push({ vn: vm ? Number(vm[1]) : 1, mt: st.mtimeMs, name: N(x.name),
          f: KC_DIRS[sl] + '/' + N(x.name), th: th ? KC_DIRS[sl] + '/' + THUMB_DIR + '/' + N(path.basename(x.name, path.extname(x.name))) + '.jpg' : '',
          at: kst_(st.mtimeMs).slice(0, 16).replace('T', ' ') });
        latest = Math.max(latest, st.mtimeMs); n++;
      });
    });
    // 버전 번호: _v 숫자 순, 같으면 넣은 시각 순 → 1, 2, 3 … 로 다시 매김
    Object.values(by).forEach((o) => Object.keys(o.v).forEach((sl) => {
      o.v[sl].sort((a, b) => a.vn - b.vn || a.mt - b.mt).forEach((v, i) => { v.n = i + 1; });
    }));
    const r = { by, loose, sig: n + ':' + Math.round(latest) + ':' + loose.length };
    KCSCAN.set(pg.folder, { at: Date.now(), r });
    return r;
  }
  // 파일은 있는데 키컷 줄이 없으면 만들어 줌 (씬·컷·테이크는 스크립터 표시에서)
  function kcSyncRows_(pg, sc) {
    const have = new Set(kcSet_(pg.key));
    const miss = Object.values(sc.by).filter((o) => !have.has(o.d + '|' + o.id));
    if (!miss.length) return;
    const marks = {}; marksOf_(pg.key).forEach((m) => { marks[m.d + '|' + m.id] = m; });
    tx_(() => miss.forEach((o) => { const m = marks[o.d + '|' + o.id] || {};
      append_('키컷', [nextId_('키컷'), pg.key, o.d, o.id, m.s || '', m.c || '', m.t || '', '', '', '', '', nowStr_()]); }));
  }
  function kcCuts_(pg, fresh) {
    const sc = kcScan_(pg, fresh);
    kcSyncRows_(pg, sc);
    return rows_('키컷').filter((x) => String(x['키']) === pg.key).map((x) => {
      const id = Number(x['ID']), d = N(x['회차폴더']), clip = N(x['클립']);
      const o = sc.by[d + '|' + clip] || { v: {} };
      const v = {}; KC_SLOTS.forEach((sl) => { v[sl] = (o.v[sl] || []).map((y) => ({ n: y.n, f: y.f, th: y.th || y.f, at: y.at })); });
      return { id, d, clip, s: String(x['씬'] || ''), c: String(x['컷'] || ''), t: String(x['테이크'] || ''),
        st: String(x['상태'] || ''), stBy: String(x['상태자'] || ''), stAt: fmt_(x['상태시각']), memo: String(x['메모'] || ''),
        at: fmt_(x['등록일']), gtc: String(x['타임코드'] || ''), gby: String(x['보낸이'] || ''), v };
    });
  }
  const kcComments_ = (key) => rows_('키컷코멘트').filter((x) => String(x['키']) === key).map((x) => ({ id: Number(x['ID']),
    kc: Number(x['키컷ID']), who: String(x['작성자'] || ''), txt: String(x['내용'] || ''), at: fmt_(x['작성시각']) }));
  function kcSig_(pg) {
    const h = require('crypto').createHash('md5');
    h.update(JSON.stringify([kcScan_(pg).sig, rows_('키컷').filter((x) => String(x['키']) === pg.key).map(clean_), kcComments_(pg.key)]));
    return h.digest('hex').slice(0, 12);
  }
  // 관리자에게만: 테이크 체크에서 OK 로 표시했고 아직 키컷이 아닌 클립
  function kcCands_(pg) {
    const have = new Set(kcSet_(pg.key));
    const clips = {}; scan_(pg.folder).clips.forEach((c) => { clips[c.d + '|' + c.id] = c; });
    return marksOf_(pg.key).filter((m) => m.st === 'ok' && !have.has(m.d + '|' + m.id) && clips[m.d + '|' + m.id]).map((m) => {
      const c = clips[m.d + '|' + m.id];
      return { d: m.d, clip: m.id, s: m.s, c: m.c, t: m.t, tc: c.tc,
        th: c.th ? encodeURIComponent(c.d) + '/' + THUMB_DIR + '/' + encodeURIComponent(path.basename(c.f, path.extname(c.f))) + '.jpg' : '' };
    });
  }
  function kcPub_(a, b) {
    if (a === 'keycut.meta') {
      const r = pageRow_(b.p);
      if (!r) return { ok: false, error: 'none' };
      return { ok: true, title: page_(r).title, admin: isAdmin_(b) };
    }
    const x = kcAuth_(b);
    if (x.err) return x.err;
    const { pg, role, me } = x;
    const can = { approve: role === 'approve' || role === 'admin', admin: role === 'admin' };
    if (a === 'keycut.open' || a === 'keycut.sync') {
      if (a === 'keycut.open') { kcEnsure_(pg); if (x.row) { try { patch_(x.row, { '마지막접속': nowStr_() }); } catch {} log_(pg, me, '키컷 접속', b); } }
      if (a === 'keycut.open' && b.fresh) kcScan_(pg, true);
      const cuts = kcCuts_(pg);
      const sig = kcSig_(pg);
      const out = { ok: true, role, me, org: x.org, sig };
      if (a === 'keycut.sync' && b.sig === sig) return out;
      const clips = {}; scan_(pg.folder).clips.forEach((c) => { clips[c.d + '|' + c.id] = c; });
      const sh = shoots_(pg.projectId);
      const days = {}; scan_(pg.folder).days.forEach((d) => { days[d.d] = Object.assign({ no: d.no }, dayLabel_(d, sh)); });
      return Object.assign(out, { title: pg.title, code: pg.code,
        base: BASE + encodeURIComponent(pg.folder) + '/' + KC_DIR + '/',
        takeBase: BASE + encodeURIComponent(pg.folder) + '/',
        dirs: KC_DIRS, share: pg.folder + '/' + KC_DIR,
        cuts: cuts.map((k) => Object.assign(k, { tc: (clips[k.d + '|' + k.clip] || {}).tc || '', day: days[k.d] || null })),
        comments: kcComments_(pg.key),
        cands: can.admin ? kcCands_(pg) : undefined,
        loose: can.admin ? kcScan_(pg).loose : undefined });
    }
    if (a === 'keycut.grab') {
      if (!can.approve) return { ok: false, error: '키컷 승인 권한이 있는 사람만 보낼 수 있어요.' };
      return kcGrab_(pg, me, b);
    }
    const cut = rows_('키컷').find((r) => String(r['키']) === pg.key && Number(r['ID']) === Number(b.id));
    if (a === 'keycut.status') {
      if (!can.approve) return { ok: false, error: '승인 권한이 있는 사람만 할 수 있어요.' };
      if (!cut) return { ok: false, error: '키컷을 찾지 못했어요. 새로고침해 주세요.' };
      const st = KC_ST.includes(String(b.st)) ? String(b.st) : '';
      patch_(cut, { '상태': st, '상태자': st ? me : '', '상태시각': st ? nowStr_() : '' });
      log_(pg, me, st === 'ok' ? '키컷 승인' : st === 'fix' ? '키컷 수정 요청' : '키컷 표시 지움', b, cut['회차폴더'], cut['클립']);
      return { ok: true };
    }
    if (a === 'keycut.comment') {
      if (!cut) return { ok: false, error: '키컷을 찾지 못했어요. 새로고침해 주세요.' };
      const t = txt_(b.txt, 1000);
      if (!t) return { ok: false, error: '내용을 적어 주세요.' };
      const id = nextId_('키컷코멘트');
      append_('키컷코멘트', [id, pg.key, Number(cut['ID']), me, t, nowStr_()]);
      return { ok: true, id };
    }
    if (a === 'keycut.uncomment') {
      const r = rows_('키컷코멘트').find((y) => String(y['키']) === pg.key && Number(y['ID']) === Number(b.cid));
      if (!r) return { ok: true };
      if (!can.admin && nkey_(r['작성자']) !== nkey_(me)) return { ok: false, error: '내가 쓴 코멘트만 지울 수 있어요.' };
      remove_(r);
      return { ok: true };
    }
    return { ok: false, error: 'unknown action' };
  }
  /* 테이크 체크에서 멈춘 장면 → 키컷 셀렉 (1.19.0~)
     영상(테이크 체크 저용량본)에서 t 초 프레임을 뽑아 6_SELECT 에, 색보정본이 있으면 같은 장면을 5_GRADE 에.
     키컷 줄이 없으면 만들고, 그 장면의 타임코드·보낸 사람을 남김. 같은 클립을 다시 보내면 _v2, _v3 … */
  const TC_RE = /^\d{2}:\d{2}:\d{2}[:;]\d{2}$/;
  async function kcGrab_(pg, me, b) {
    const d = N(b.d), clip = N(b.clip);
    const c = scan_(pg.folder, true).clips.find((x) => x.d === d && x.id === clip);
    if (!c) return { ok: false, error: '클립을 찾지 못했어요. 새로고침해 주세요.' };
    const ff = await ffPath();
    if (!ff) return { ok: false, error: 'NAS에서 영상 그림을 뽑는 도구(ffmpeg)를 준비 중이에요. 1~2분 뒤 다시 해 주세요.' };
    const t = Math.max(0, Math.min(Number(b.t) || 0, (c.dur || 1e6)));
    const root = path.join(DIR, pg.folder);
    const dayAbs = path.join(root, (fs.readdirSync(root).find((n) => N(n) === d)) || d);
    const real = (rel) => { const segs = rel.split('/'); let cur = dayAbs;
      for (const sg of segs) { let nx = path.join(cur, sg); if (!fs.existsSync(nx)) { const hit = (fs.readdirSync(cur) || []).find((n) => N(n) === N(sg)); if (!hit) return null; nx = path.join(cur, hit); } cur = nx; }
      return cur; };
    const src = real(c.f);
    if (!src) return { ok: false, error: '영상 파일을 찾지 못했어요.' };
    kcEnsure_(pg);
    const grab = async (video, sec, slot) => {
      const dir = path.join(kcRoot_(pg), KC_DIRS[slot]);
      if (!fs.existsSync(dir)) { fs.mkdirSync(dir, { recursive: true }); own_(dir); }
      let n = 1, fn = clip + '.jpg';
      while (fs.existsSync(path.join(dir, fn))) fn = `${clip}_v${++n}.jpg`;
      const tmp = path.join(dir, '.' + fn + '.part.jpg');
      const r = await sh_(ff, ['-hide_banner', '-loglevel', 'error', '-ss', sec.toFixed(3), '-i', video, '-frames:v', '1', '-q:v', '2', '-y', tmp], 60e3);
      if (!r.ok || !fs.existsSync(tmp)) { try { fs.unlinkSync(tmp); } catch {} console.log('[keycut] 장면 뽑기 실패', path.basename(video), r.err.slice(0, 160)); return ''; }
      fs.renameSync(tmp, path.join(dir, fn)); own_(path.join(dir, fn));
      return KC_DIRS[slot] + '/' + fn;
    };
    const got = { sel: await grab(src, t, 'sel') };
    if (!got.sel) return { ok: false, error: '영상에서 그 장면을 뽑지 못했어요.' };
    if (c.gr) {
      const g = real(c.gr.f);
      const off = c.gr.tcs != null && c.tcs != null ? c.gr.tcs - c.tcs : 0;   // 색보정본 타임코드가 다르면 그만큼 밀어서 같은 장면
      if (g) got.gr = await grab(g, Math.max(0, t - off), 'gr');
    }
    const tc = TC_RE.test(String(b.tc || '')) ? String(b.tc) : '';
    let row = rows_('키컷').find((r) => String(r['키']) === pg.key && N(r['회차폴더']) === d && N(r['클립']) === clip);
    const made = !row;
    if (!row) {
      const m = marksOf_(pg.key).find((x) => x.d === d && x.id === clip) || {};
      append_('키컷', { 'ID': nextId_('키컷'), '키': pg.key, '회차폴더': d, '클립': clip, '씬': m.s || '', '컷': m.c || '', '테이크': m.t || '',
        '상태': '', '상태자': '', '상태시각': '', '메모': '', '등록일': nowStr_(), '타임코드': tc, '보낸이': me });
      row = rows_('키컷').find((r) => String(r['키']) === pg.key && N(r['회차폴더']) === d && N(r['클립']) === clip);
    } else patch_(row, { '타임코드': tc, '보낸이': me });
    KCSCAN.delete(pg.folder);
    log_(pg, me, '키컷 장면 보냄' + (tc ? ' ' + tc : ''), b, d, clip);
    return { ok: true, id: Number(row['ID']), made, tc, sel: got.sel, gr: got.gr || '' };
  }
  function kcPage_(b) {
    const r = pageRow_(b.key || b.p);
    return r ? page_(r) : null;
  }
  // 파일 하나를 휴지통으로 (NAS @Recycle, 없으면 Web/take/@지운폴더)
  function kcTrash_(abs) {
    const th = path.join(path.dirname(abs), THUMB_DIR, path.basename(abs, path.extname(abs)) + '.jpg');
    try { fs.unlinkSync(th); } catch {}
    return trash_(abs);
  }
  function kcAdmin_(a, b) {
    const pg = kcPage_(b);
    if (!pg) return { ok: false, error: '테이크 체크 페이지를 찾지 못했어요.' };
    kcEnsure_(pg);
    if (a === 'keycut.add') {
      // 테이크 체크 클립 하나를 키컷으로 (씬·컷·테이크는 스크립터 표시에서 가져옴)
      const d = N(b.d), clip = N(b.clip);
      if (!hasClip_(pg, d, clip)) return { ok: false, error: '클립을 찾지 못했어요.' };
      const dup = rows_('키컷').find((r) => String(r['키']) === pg.key && N(r['회차폴더']) === d && N(r['클립']) === clip);
      if (dup) return { ok: true, id: Number(dup['ID']), dup: true };
      const m = marksOf_(pg.key).find((x) => x.d === d && x.id === clip) || {};
      const id = nextId_('키컷');
      append_('키컷', [id, pg.key, d, clip, m.s || '', m.c || '', m.t || '', '', '', '', '', nowStr_()]);
      return { ok: true, id };
    }
    if (a === 'keycut.member') {
      // 명단 한 사람의 키컷 권한: 승인 · 보기 · '' (없음)
      const m = membersOf_(pg.key).find((x) => Number(x['ID']) === Number(b.mid));
      if (!m) return { ok: false, error: '명단에서 찾지 못했어요.' };
      patch_(m, { '키컷': KC_ROLES.includes(String(b.kc)) ? String(b.kc) : '' });
      return { ok: true };
    }
    const cut = rows_('키컷').find((r) => String(r['키']) === pg.key && Number(r['ID']) === Number(b.id));
    if (!cut) return { ok: false, error: '키컷을 찾지 못했어요.' };
    const id = Number(cut['ID']), d = N(cut['회차폴더']), clip = N(cut['클립']);
    const files = (kcScan_(pg, true).by[d + '|' + clip] || { v: {} }).v;
    if (a === 'keycut.memo') { patch_(cut, { '메모': txt_(b.memo, 500), '씬': num_(b.s ?? cut['씬']), '컷': num_(b.c ?? cut['컷']), '테이크': num_(b.t ?? cut['테이크']) }); return { ok: true }; }
    if (a === 'keycut.upload') {
      // 페이지에서 올려도 같은 폴더에 클립 이름으로 저장 (두 번째부터 _v2, _v3 …)
      const slot = String(b.slot);
      if (!KC_SLOTS.includes(slot)) return { ok: false, error: '칸이 잘못됐어요.' };
      const ext = KC_EXT[String(b.type)];
      if (!ext) return { ok: false, error: 'JPG · PNG · WEBP 만 올릴 수 있어요.' };
      const buf = Buffer.from(String(b.data || ''), 'base64');
      if (!buf.length || buf.length > 9 * 1024 * 1024) return { ok: false, error: '파일이 비었거나 너무 커요 (9MB까지).' };
      const have = files[slot] || [];
      const dir = path.join(kcRoot_(pg), KC_DIRS[slot]);
      let n = have.length + 1, fn = n === 1 ? clip + ext : `${clip}_v${n}${ext}`;
      while (fs.existsSync(path.join(dir, fn))) fn = `${clip}_v${++n}${ext}`;
      const abs = path.join(dir, fn);
      fs.writeFileSync(abs, buf); own_(abs);
      KCSCAN.delete(pg.folder);
      return { ok: true, f: KC_DIRS[slot] + '/' + fn };
    }
    if (a === 'keycut.delver') {
      const v = (files[String(b.slot)] || []).find((y) => y.n === Number(b.n));
      if (!v) return { ok: true };
      const moved = kcTrash_(path.join(kcRoot_(pg), v.f));
      KCSCAN.delete(pg.folder);
      return { ok: true, moved };
    }
    if (a === 'keycut.remove') {
      // 키컷 빼기 = 그 클립 스틸을 모두 휴지통으로 + 키컷 줄·코멘트 지우기 (파일이 남으면 다시 생기므로)
      const moved = [];
      KC_SLOTS.forEach((sl) => (files[sl] || []).forEach((v) => { try { moved.push(kcTrash_(path.join(kcRoot_(pg), v.f))); } catch {} }));
      rows_('키컷코멘트').filter((y) => String(y['키']) === pg.key && Number(y['키컷ID']) === id).forEach(remove_);
      remove_(cut);
      KCSCAN.delete(pg.folder);
      return { ok: true, moved: moved.length };
    }
    return { ok: false, error: 'unknown action' };
  }

  /* 컬러 다이어리 연동 (1.18.0): 프로젝트에 묶인 테이크 체크 페이지의 키컷 스틸 */
  function kcOfProject(pid) {
    return rows_('스크립터').filter((r) => Number(r['프로젝트ID']) === Number(pid)).map(page_)
      .filter((pg) => pg.folder && fs.existsSync(path.join(DIR, pg.folder)))
      .map((pg) => ({ key: pg.key, title: pg.title, cuts: kcCuts_(pg) }));
  }
  function kcFile(key, rel) {
    const r = pageRow_(key);
    if (!r) return null;
    const root = kcRoot_(page_(r));
    const abs = path.resolve(root, String(rel || ''));
    return abs.startsWith(root + path.sep) ? abs : null;
  }
  const ffPath = async () => ((await ffReady_()) ? TH.ff : '');

  return { ready, pub, admin, bundle, meta_, DIR, BASE, kcOfProject, kcFile, ffPath, sh: sh_ };
})();

// ══════════════════════════════════════════ 컬러 다이어리 연동 (1.18.0)
/* diary.mgrm.kr Worker 가 허브 저장 열쇠(STORE_TOKEN)로 부릅니다. 로그인 확인은 다이어리가 이미 함.
     GET  /diary/projects            허브 프로젝트 목록 (코드·이름·의뢰 폴더 있는지)
     GET  /diary/sources?id=         그 프로젝트의 스틸: 의뢰 폴더 11_REFERENCE · 24_LOOK_RF · 34_STILL_PWG + 키컷 5_GRADE · 6_SELECT · 4_STILL · 2_REC709
     GET  /diary/file?src=[&th=1]    스틸 한 장 (th=1 이면 작은 그림). TIF·DPX 는 ffmpeg 로 JPG 로 바꿔서
     POST /diary/pdf                 룩 정리 PDF → 의뢰 폴더 30_WORK/34_STILL_PWG/코드_룩이름_look_v01_YYMMDD.pdf
   원본은 복사하지 않습니다. 다이어리에는 'hub:<src>' 로 가리키기만 함.
     src = p/<'1. 의뢰' 안의 경로>  또는  k/<테이크 체크 키>/<_keycut 안의 경로> */
const DIARY = (() => {
  const N = (s) => String(s || '').normalize('NFC');
  const WEB_IMG = ['.jpg', '.jpeg', '.png', '.webp'];
  const CONV_IMG = ['.tif', '.tiff', '.dpx'];          // 브라우저가 못 여는 것 — ffmpeg 가 있으면 JPG 로
  const TYPE = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
  const CACHE = path.join(DATA, 'diary-cache');
  const GROUPS = [
    { k: 'ref', label: '레퍼런스', where: '10_PRE/11_REFERENCE', role: 'ref' },
    { k: 'look', label: '룩북·컬러 레퍼런스', where: '20_IN/24_LOOK_RF', role: 'ref' },
    { k: 'still', label: '작업 스틸', where: '30_WORK/34_STILL_PWG', role: 'grade' },
  ];
  const skip = (n) => n.startsWith('.') || n.startsWith('@') || n.startsWith('#') || n.startsWith('~$') || n === '_thumbs' || n === 'Thumbs.db';

  /** 맥에서 만든 이름(NFD)도 찾아가며 상대 경로를 실제 경로로 */
  function real_(root, rel) {
    let cur = root;
    for (const seg of String(rel || '').split('/').filter(Boolean)) {
      if (seg === '.' || seg === '..') return null;
      let next = path.join(cur, seg);
      if (!fs.existsSync(next)) {
        let hit = null;
        try { hit = fs.readdirSync(cur).find((n) => N(n) === N(seg)); } catch {}
        if (!hit) return null;
        next = path.join(cur, hit);
      }
      cur = next;
    }
    const r = path.resolve(cur);
    return r === root || r.startsWith(root + path.sep) ? r : null;
  }
  const proj_ = (id) => rows_('프로젝트').find((r) => Number(r.ID) === Number(id));

  function projects() {
    const takes = {};
    rows_('스크립터').forEach((r) => { const k = Number(r['프로젝트ID']) || 0; takes[k] = (takes[k] || 0) + 1; });
    return { ok: true, projects: rows_('프로젝트').map((r) => ({ id: Number(r.ID), code: String(r['코드'] || ''),
      name: String(r['이름'] || ''), client: String(r['클라이언트'] || ''), stage: String(r['단계'] || ''),
      active: isOn_(r['활성']) && String(r['단계'] || '') !== '완료', folder: !!String(r['폴더'] || ''), takes: takes[Number(r.ID)] || 0 })) };
  }

  function walk_(abs, rel, out, depth, conv) {
    let list = [];
    try { list = fs.readdirSync(abs, { withFileTypes: true }); } catch { return; }
    for (const x of list) {
      if (out.length >= 400 || skip(x.name)) continue;
      const a = path.join(abs, x.name), r = rel + '/' + N(x.name);
      if (x.isDirectory()) { if (depth < 4) walk_(a, r, out, depth + 1, conv); continue; }
      const ext = path.extname(x.name).toLowerCase();
      if (!x.isFile() || !(WEB_IMG.includes(ext) || (conv && CONV_IMG.includes(ext)))) continue;
      let st; try { st = fs.statSync(a); } catch { continue; }
      out.push({ rel: r, name: N(x.name), size: st.size, mt: Math.round(st.mtimeMs) });
    }
  }

  async function sources(id) {
    const p = proj_(id);
    if (!p) return { ok: false, error: '허브에서 그 프로젝트를 찾지 못했어요.' };
    const conv = !!(await SCRIPTER.ffPath().catch(() => ''));
    const folder = N(p['폴더'] || '');
    const groups = [];
    for (const g of GROUPS) {
      const items = [];
      const abs = folder && FOLDER.ready() ? real_(FOLDER.ROOT, folder + '/' + g.where) : null;
      if (abs) {
        const out = [];
        walk_(abs, folder + '/' + g.where, out, 1, conv);
        out.sort((a, b) => a.rel.localeCompare(b.rel, 'ko', { numeric: true }));
        out.forEach((f) => items.push({ src: 'p/' + f.rel, name: f.name,
          sub: path.dirname(f.rel.slice(folder.length + 1 + g.where.length + 1)).replace(/^\.$/, ''), size: f.size, mt: f.mt }));
      }
      groups.push(Object.assign({}, g, { items, missing: !abs }));
    }
    // 키컷: 칸마다 가장 최근 버전
    const kc = { gr: [], sel: [], st: [], '709': [] };
    let kcPages = [];
    try { kcPages = SCRIPTER.kcOfProject(id); } catch (e) { console.log('[diary] 키컷 읽기 실패', e.message); }
    kcPages.forEach((pg) => pg.cuts.forEach((c) => ['gr', 'sel', 'st', '709'].forEach((sl) => {
      const vs = (c.v && c.v[sl]) || [];
      if (!vs.length) return;
      const v = vs.reduce((a, b) => (b.n > a.n ? b : a));
      const label = [c.s ? 'S' + c.s + (c.c ? '-' + c.c : '') : '', c.t ? 'T' + c.t : ''].filter(Boolean).join(' ') || c.clip;
      kc[sl].push({ src: 'k/' + pg.key + '/' + v.f, th: v.th && v.th !== v.f ? 'k/' + pg.key + '/' + v.th : '',
        name: label, sub: c.d + ' · ' + c.clip + (vs.length > 1 ? ` · v${v.n}` : ''), st: c.st || '', at: v.at || '', clip: c.clip });
    })));
    groups.push({ k: 'kcgr', label: '키컷 — 그레이딩', where: '키컷 5_GRADE', role: 'grade', items: kc.gr, missing: !kcPages.length });
    groups.push({ k: 'kcsel', label: '키컷 — 셀렉 (테이크 체크 장면)', where: '키컷 6_SELECT', role: 'base', items: kc.sel, missing: !kcPages.length });
    groups.push({ k: 'kcst', label: '키컷 — 현장 스틸', where: '키컷 4_STILL', role: 'base', items: kc.st, missing: !kcPages.length });
    groups.push({ k: 'kc709', label: '키컷 — Rec.709', where: '키컷 2_REC709', role: 'base', items: kc['709'], missing: !kcPages.length });
    return { ok: true, project: { id: Number(p.ID), code: String(p['코드'] || ''), name: String(p['이름'] || ''), folder },
      conv, groups };
  }

  /** src → 실제 파일 */
  function resolve_(src) {
    src = N(src);
    if (src.startsWith('p/')) {
      if (!FOLDER.ready()) return null;
      const rel = src.slice(2);
      if (!/^\d{4}\/[^/]+\//.test(rel)) return null;
      return real_(FOLDER.ROOT, rel);
    }
    const m = src.match(/^k\/([A-Za-z0-9_-]{4,40})\/(.+)$/);
    return m ? SCRIPTER.kcFile(m[1], m[2]) : null;
  }

  let busy = Promise.resolve();
  async function cached_(abs, mode) {
    const ff = await SCRIPTER.ffPath().catch(() => '');
    if (!ff) return null;
    const st = fs.statSync(abs);
    const out = path.join(CACHE, crypto.createHash('sha1').update(abs + '|' + st.mtimeMs + '|' + mode).digest('hex') + '.jpg');
    if (fs.existsSync(out)) return out;
    if (!fs.existsSync(CACHE)) fs.mkdirSync(CACHE, { recursive: true });
    const job = busy.then(async () => {
      if (fs.existsSync(out)) return;
      const tmp = out + '.part.jpg';
      const vf = mode === 'th' ? "scale='min(480,iw)':-2" : "scale='min(3840,iw)':-2";
      const r = await SCRIPTER.sh(ff, ['-hide_banner', '-loglevel', 'error', '-i', abs, '-frames:v', '1', '-vf', vf,
        '-q:v', mode === 'th' ? '5' : '2', '-y', tmp], 60e3);
      if (r.ok && fs.existsSync(tmp)) fs.renameSync(tmp, out);
      else { try { fs.unlinkSync(tmp); } catch {} console.log('[diary] 그림 바꾸기 실패', path.basename(abs), r.err.slice(0, 160)); }
    });
    busy = job.catch(() => {});
    await job;
    return fs.existsSync(out) ? out : null;
  }

  async function file(req, res, url) {
    const src = String(url.searchParams.get('src') || '');
    const th = url.searchParams.get('th') === '1';
    let abs = resolve_(src);
    if (!abs || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) return send(res, 404, { ok: false, error: 'none' });
    const ext = path.extname(abs).toLowerCase();
    if (!WEB_IMG.includes(ext) && !CONV_IMG.includes(ext)) return send(res, 404, { ok: false, error: 'type' });
    // 키컷 썸네일이 따로 있으면 그것
    const thSrc = th ? String(url.searchParams.get('t') || '') : '';
    if (thSrc) { const t = resolve_(thSrc); if (t && fs.existsSync(t)) abs = t; }
    let type = TYPE[path.extname(abs).toLowerCase()];
    if (!type || (th && !thSrc && fs.statSync(abs).size > 400 * 1024)) {
      const c = await cached_(abs, th ? 'th' : 'full');
      if (c) { abs = c; type = 'image/jpeg'; }
      else if (!type) return send(res, 415, { ok: false, error: 'conv' });
    }
    const st = fs.statSync(abs);
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': 'private, max-age=3600' });
    fs.createReadStream(abs).pipe(res);
  }

  function pdf(b) {
    const p = proj_(b.id);
    if (!p) return { ok: false, error: '허브에서 그 프로젝트를 찾지 못했어요.' };
    const folder = N(p['폴더'] || '');
    if (!folder) return { ok: false, error: '이 프로젝트에 연결된 NAS 의뢰 폴더가 없어요. 허브 프로젝트에서 폴더를 먼저 연결해 주세요.' };
    if (!FOLDER.ready()) return { ok: false, error: "NAS '1. 의뢰' 폴더에 연결되지 않았어요." };
    const base = real_(FOLDER.ROOT, folder);
    if (!base) return { ok: false, error: 'NAS에서 의뢰 폴더를 찾지 못했어요: ' + folder };
    const buf = Buffer.from(String(b.data || ''), 'base64');
    if (buf.length < 100 || buf.slice(0, 4).toString() !== '%PDF') return { ok: false, error: 'PDF 가 아니에요.' };
    let dir = real_(FOLDER.ROOT, folder + '/30_WORK/34_STILL_PWG');
    if (!dir) {
      dir = path.join(real_(FOLDER.ROOT, folder + '/30_WORK') || path.join(base, '30_WORK'), '34_STILL_PWG');
      fs.mkdirSync(dir, { recursive: true });
      try { fs.chmodSync(dir, 0o777); } catch {}
    }
    const code = String(p['코드'] || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'MGRM';
    const name = N(b.name || '룩').replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 40) || '룩';   // 파일 이름 규칙: 코드_내용_종류_v01_YYMMDD
    const head = `${code}_${name}_look_v`;
    let v = 0;
    try { fs.readdirSync(dir).forEach((n) => { n = N(n); if (n.startsWith(head)) { const m = n.slice(head.length).match(/^(\d+)/); if (m) v = Math.max(v, +m[1]); } }); } catch {}
    const d = kst_().slice(2, 10).replace(/-/g, '');
    const fname = `${head}${String(v + 1).padStart(2, '0')}_${d}.pdf`;
    const abs = path.join(dir, fname);
    fs.writeFileSync(abs, buf);
    try { fs.chmodSync(abs, 0o666); } catch {}
    const rel = path.relative(FOLDER.ROOT, abs).split(path.sep).map(N).join('/');
    log_(String(b.by || 'diary'), 'diary', 'diary.pdf ' + rel, '', true);
    return { ok: true, path: '1. 의뢰/' + rel, name: fname };
  }

  return { projects, sources, file, pdf };
})();

/* ══════════════════════════════════════════ 견적서 저장 (1.24.0)
   허브 프로젝트 화면이 PDF 를 만들어 보냅니다 → 의뢰 폴더 00_ADMIN/01_CONTRACT_견적계약/코드_견적서_v01_YYMMDD.pdf
   항목은 '견적서' 시트에 남겨 두고, 다시 열어 고치면 버전만 올려 새 파일로 저장 (예전 파일은 그대로) */
function realPath_(root, rel) {
  const N = (x) => String(x || '').normalize('NFC');
  let cur = root;
  for (const seg of String(rel || '').split('/').filter(Boolean)) {
    if (seg === '.' || seg === '..') return null;
    let next = path.join(cur, seg);
    if (!fs.existsSync(next)) {
      let hit = null;
      try { hit = fs.readdirSync(cur).find((n) => N(n) === N(seg)); } catch {}
      if (!hit) return null;
      next = path.join(cur, hit);
    }
    cur = next;
  }
  const r = path.resolve(cur);
  return r === path.resolve(root) || r.startsWith(path.resolve(root) + path.sep) ? r : null;
}
/* ══════════════════════════════════════════ 세금계산서 자동 등록 (1.28.0)
   ① 홈택스 목록 엑셀 → tax.import   ② 메일 알림 → TAXMAIL (Gmail 읽기 전용, 워크스페이스 도메인 전체 위임) */
const bizDigits_ = (v) => String(v || '').replace(/[^0-9]/g, '');
const nameKey_ = (v) => String(v || '').normalize('NFC').replace(/\(주\)|㈜|주식회사|\(유\)|유한회사|\(사\)|사단법인|\s+/g, '').toLowerCase();
const OUR_BIZ_ = () => bizDigits_(cfgGet_('사업자번호') || COMPANY_DEFAULT['사업자번호']);
const ymdIn_ = (v) => String(v || '').replace(/^(\d{4})[-.]?(\d{2})[-.]?(\d{2}).*$/, '$1-$2-$3');
function vendorUpsert_(x, kind) {
  const biz = bizDigits_(x.bizNo), key = nameKey_(x.name);
  if (!key && !biz) return 0;
  const rows = rows_('거래처');
  const hit = rows.find((r) => biz && bizDigits_(r['사업자번호']) === biz) || rows.find((r) => key && nameKey_(r['상호']) === key);
  const fmtBiz = biz.length === 10 ? `${biz.slice(0, 3)}-${biz.slice(3, 5)}-${biz.slice(5)}` : String(x.bizNo || '');
  if (hit) {
    const set = {};
    if (!hit['사업자번호'] && fmtBiz) set['사업자번호'] = fmtBiz;
    if (!hit['대표자'] && x.ceo) set['대표자'] = x.ceo;
    if (!hit['주소'] && x.addr) set['주소'] = x.addr;
    if (!hit['이메일'] && x.email) set['이메일'] = x.email;
    if (Object.keys(set).length) patch_(hit, set);
    return 0;
  }
  append_('거래처', { 'ID': nextId_('거래처'), '상호': x.name || fmtBiz, '사업자번호': fmtBiz, '대표자': x.ceo || '',
    '주소': x.addr || '', '이메일': x.email || '', '구분': kind, '봉투ID': '', '등록일': nowStr_(), '메모': '홈택스 엑셀에서 자동 등록' });
  return 1;
}
function taxImport_(b) {
  const list = Array.isArray(b.rows) ? b.rows.slice(0, 3000) : [];
  const out = { ok: true, added: 0, matched: 0, skipped: 0, vendors: 0, mails: 0 };
  const has = { '매출': new Set(rows_('매출').map((r) => String(r['승인번호'] || '')).filter(Boolean)),
    '매입': new Set(rows_('매입').map((r) => String(r['승인번호'] || '')).filter(Boolean)) };
  for (const x of list) {
    const dir = x.dir === '매출' ? '매출' : x.dir === '매입' ? '매입' : '';
    const nts = String(x.nts || '').trim();
    if (!dir || !/^\d{4}-?\d{2}-?\d{2}/.test(String(x.date || ''))) { out.skipped++; continue; }
    if (nts && has[dir].has(nts)) { out.skipped++; continue; }
    const date = ymdIn_(x.date), issued = ymdIn_(x.issued || x.date);
    const supply = Math.round(Number(x.supply) || 0), vat = Math.round(Number(x.vat) || 0);
    const total = Math.round(Number(x.total) || (supply + vat));
    const biz = bizDigits_(x.bizNo);
    const proof = x.free ? '계산서(면세)' : '세금계산서';
    const pid = Number(x.projectId) > 0 ? Number(x.projectId) : '';
    const pname = pid ? String((byId_('프로젝트', pid) || {})['이름'] || '') : '';
    const m = x.matchId ? byId_(dir, x.matchId) : null;
    if (m && !m['승인번호']) {
      const set = { '승인번호': nts, '사업자번호': biz, '공급가액': supply, '부가세': vat, '합계': total, '증빙': proof };
      if (dir === '매출') { if (m['발행상태'] !== '입금완료') set['발행상태'] = '발행완료'; set['발행일'] = issued; }
      if (pid && !m['프로젝트ID']) { set['프로젝트ID'] = pid; set['프로젝트'] = pname; }
      patch_(m, set); out.matched++;
    } else if (dir === '매출') {
      append_('매출', { 'ID': nextId_('매출'), '일자': date, '프로젝트': pname, '거래처': String(x.name || ''), '항목': String(x.item || '').slice(0, 200),
        '공급가액': supply, '부가세': vat, '합계': total, '발행상태': '발행완료', '발행일': issued, '입금일': '', '증빙': proof,
        '메모': String(x.memo || '').slice(0, 300), '등록일': nowStr_(), '프로젝트ID': pid, '승인번호': nts, '사업자번호': biz });
      out.added++;
    } else {
      append_('매입', { 'ID': nextId_('매입'), '일자': date, '프로젝트': pname, '거래처': String(x.name || ''), '분류': String(x.cat || '기타'),
        '항목': String(x.item || '').slice(0, 200), '공급가액': supply, '부가세': vat, '합계': total, '증빙': proof,
        '공제여부': x.deduct || '공제', '메모': String(x.memo || '').slice(0, 300), '등록일': nowStr_(), '프로젝트ID': pid, '승인번호': nts, '사업자번호': biz });
      out.added++;
    }
    if (nts) has[dir].add(nts);
    if (b.addVendors !== false) out.vendors += vendorUpsert_({ name: x.name, bizNo: x.bizNo, ceo: x.ceo, addr: x.addr, email: x.email }, dir === '매출' ? '클라이언트' : '매입처');
    out.mails += TAXMAIL.settle(dir, biz, date);
  }
  return out;
}

const TAXMAIL = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
  const st = { on: false, user: '', last: '', error: '', code: '', busy: null };
  const user_ = () => String(cfgGet_('계산서이메일') || COMPANY_DEFAULT['계산서이메일'] || '').trim();
  const list = () => {
    const lim = kst_(Date.now() - 120 * 86400e3).slice(0, 10);
    return rows_('계산서메일').filter((r) => r['상태'] === '새로' || String(r['받은때']).slice(0, 10) >= lim)
      .map((r) => ({ id: Number(r['ID']), at: String(r['받은때'] || ''), subject: String(r['제목'] || ''), from: String(r['보낸곳'] || ''),
        dir: String(r['방향'] || '매입'), name: String(r['거래처'] || ''), bizNo: String(r['사업자번호'] || ''), date: String(r['작성일'] || ''),
        supply: Number(r['공급가액']) || 0, vat: Number(r['세액']) || 0, total: Number(r['합계']) || 0, link: String(r['링크'] || ''),
        status: String(r['상태'] || '새로'), linkId: String(r['연결ID'] || '') }))
      .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200);
  };
  const status = () => ({ on: st.on, user: st.user || user_(), last: st.last, error: st.error, code: st.code, saId: GCAL.saId() });
  function link(mailId, dir, id) {
    const r = byId_('계산서메일', mailId);
    if (r) patch_(r, { '상태': '등록됨', '연결ID': `${dir}#${id}` });
  }
  /** 엑셀로 들어온 계산서와 같은 거래처(사업자번호)·작성일 알림은 '등록됨' 으로 */
  function settle(dir, biz, date) {
    if (!biz) return 0;
    let n = 0;
    rows_('계산서메일').forEach((r) => {
      if (r['상태'] !== '새로' || bizDigits_(r['사업자번호']) !== biz) return;
      const d = String(r['작성일'] || '');
      if (d && d !== date) return;
      patch_(r, { '상태': '등록됨', '연결ID': `${dir}#엑셀` }); n++;
    });
    return n;
  }
  const dec = (d) => Buffer.from(String(d || '').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  function parts(p, acc) {
    if (!p) return acc;
    if (p.mimeType === 'text/plain' && p.body && p.body.data) acc.text += dec(p.body.data) + '\n';
    else if (p.mimeType === 'text/html' && p.body && p.body.data) acc.html += dec(p.body.data) + '\n';
    (p.parts || []).forEach((q) => parts(q, acc));
    return acc;
  }
  const strip = (h) => h.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(td|th)>/gi, ' | ').replace(/<\/(tr|p|div|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (m, c) => String.fromCharCode(+c))
    .replace(/[ \t]+/g, ' ');
  const num = (v) => Number(String(v || '').replace(/[^0-9-]/g, '')) || 0;
  /** 메일 한 통 → 계산서 알림 (계산서 메일이 아니면 null) */
  function parse(msg) {
    const H = {}; ((msg.payload && msg.payload.headers) || []).forEach((h) => { H[h.name.toLowerCase()] = h.value; });
    const subject = String(H.subject || ''), from = String(H.from || '');
    if (!/계산서/.test(subject) || !/(발행|발급|도착|수신|전송|보내|확인|취소)/.test(subject)) return null;
    const acc = parts(msg.payload, { text: '', html: '' });
    const body = (acc.text.trim() ? acc.text : strip(acc.html)).replace(/\r/g, '');
    const all = subject + '\n' + body;
    const ours = OUR_BIZ_();
    const bizs = [...all.matchAll(/(?<![0-9])(\d{3})-?(\d{2})-?(\d{5})(?![0-9])/g)].map((m) => m[1] + m[2] + m[3]).filter((x) => x !== ours);
    const ymd = (re) => { const m = all.match(re); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };
    const date = ymd(/작성\s*일자?[^0-9]{0,20}(20\d{2})[-.\s/]?(\d{2})[-.\s/]?(\d{2})/)
      || ymd(/(?:발급|발행)\s*일자?[^0-9]{0,20}(20\d{2})[-.\s/]?(\d{2})[-.\s/]?(\d{2})/);
    let name = '';
    const sm = subject.replace(/^(\s*\[[^\]]*\]\s*)+/, '');
    const m1 = sm.match(/^(.+?)\s*(?:\(으\)로\s*부터|으로\s*부터|로\s*부터|에서\s+발)/);
    if (m1) name = m1[1].replace(/^.*님\s+/, '');
    if (!name) { const m2 = body.match(/(?:발급업체[^|\n]*|공급자\s*\|\s*회사명)\s*\|\s*([^|\n(]+)/); if (m2) name = m2[1]; }
    if (!name) { const m3 = from.match(/^"?([^"<]+?)"?\s*</); if (m3) name = m3[1].replace(/\(전자세금계산서\)|전자세금계산서|세금계산서/g, ''); }
    name = name.replace(/\s+/g, ' ').trim().slice(0, 60);
    const ourName = nameKey_(cfgGet_('회사명') || COMPANY_DEFAULT['회사명']);
    let dir = /\[?매출\]?/.test(subject) && !/매입/.test(subject) ? '매출' : '매입';
    if (nameKey_(name) === ourName) { dir = '매출'; name = ''; }
    const amt = (re) => { const m = body.match(re); return m ? num(m[1]) : 0; };
    const total = amt(/합계\s*금액[^0-9\n]{0,15}([0-9][0-9,]{2,})/);
    const supply = amt(/공급\s*가액[^0-9\n]{0,15}([0-9][0-9,]{2,})/);
    const vat = amt(/(?:^|[^가])세\s*액[^0-9\n]{0,15}([0-9][0-9,]*)/m);
    const hrefs = [...String(acc.html).matchAll(/href=["']([^"']+)["']/gi)].map((m) => m[1].replace(/&amp;/g, '&'))
      .concat([...body.matchAll(/https?:\/\/[^\s)|\]]+/g)].map((m) => m[0]));
    const link = hrefs.find((u) => /^https?:/.test(u) && /(tax|view|pass|bill|doc|inv|recv|receive|confirm|nts|hometax)/i.test(u)
      && !/(utm_|banner|portal\/mkt|unsubscribe|question|customer|mailto)/i.test(u)) || '';
    return { subject: subject.slice(0, 200), from: from.slice(0, 120), dir, name, bizNo: bizs[0] || '', date, supply, vat, total,
      link: link.slice(0, 1000), at: kst_(Number(msg.internalDate) || Date.now()) };
  }
  async function gmail(p, user) {
    const t = await GCAL.tokenFor(SCOPE, user);
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/' + encodeURIComponent(user) + p, { headers: { Authorization: 'Bearer ' + t } });
    const j = await res.json().catch(() => ({}));
    if (res.status >= 300) { const e = new Error((j.error && j.error.message) || ('HTTP ' + res.status)); e.code = (j.error && j.error.status) || res.status; throw e; }
    return j;
  }
  async function run(force) {
    const user = user_();
    st.user = user;
    if (!user || !GCAL.ready()) { st.on = false; st.error = '구글 연동(서비스 계정)이 없어요.'; return { ok: false, error: st.error }; }
    try {
      const seen = new Set(rows_('계산서메일').map((r) => String(r['메일ID'])));
      const first = !seen.size;
      const q = `(세금계산서 OR 계산서) newer_than:${first ? 60 : force ? 30 : 7}d -in:sent -in:chats`;
      let added = 0, page = '', n = 0;
      do {
        const j = await gmail(`/messages?maxResults=100&q=${encodeURIComponent(q)}${page ? '&pageToken=' + page : ''}`, user);
        for (const m of (j.messages || [])) {
          if (seen.has(m.id)) continue;
          seen.add(m.id);
          const x = parse(await gmail(`/messages/${m.id}?format=full`, user));
          if (!x) { tx_(() => { append_('계산서메일', { 'ID': nextId_('계산서메일'), '메일ID': m.id, '받은때': '', '상태': '아님', '등록일': nowStr_() }); return { ok: true }; }); continue; }
          tx_(() => {
            const biz = bizDigits_(x.bizNo);
            const done = biz && x.date && rows_(x.dir).some((r) => bizDigits_(r['사업자번호']) === biz && ymd_(r['일자']) === x.date && r['승인번호']);
            append_('계산서메일', { 'ID': nextId_('계산서메일'), '메일ID': m.id, '받은때': x.at, '제목': x.subject, '보낸곳': x.from, '방향': x.dir,
              '거래처': x.name, '사업자번호': x.bizNo, '작성일': x.date, '공급가액': x.supply || '', '세액': x.vat || '', '합계': x.total || '',
              '링크': x.link, '상태': done ? '등록됨' : '새로', '연결ID': done ? `${x.dir}#엑셀` : '', '등록일': nowStr_() });
            return { ok: true };
          });
          added++;
        }
        page = j.nextPageToken || ''; n++;
      } while (page && n < 5);
      st.on = true; st.error = ''; st.code = ''; st.last = nowStr_();
      return { ok: true, added };
    } catch (e) {
      st.on = false; st.code = String(e.code || ''); st.last = nowStr_();
      const t = String(e.code) + ' ' + e.message;
      st.error = /unauthorized_client|access_denied|invalid_grant/i.test(t)
        ? '구글 워크스페이스 관리 콘솔에서 이 서비스 계정에 Gmail 읽기 권한(도메인 전체 위임)을 아직 주지 않았어요.'
        : /has not been used|is disabled|SERVICE_DISABLED|accessNotConfigured/i.test(t)
          ? '구글 클라우드에서 Gmail API 를 아직 켜지 않았어요.' : String(e.message || e);
      return { ok: false, error: st.error, code: st.code };
    }
  }
  function tick(force) {
    if (st.busy) return st.busy;
    st.busy = run(force).finally(() => { st.busy = null; });
    return st.busy;
  }
  setTimeout(() => tick(false).catch(() => {}), 60e3);
  setInterval(() => tick(false).catch(() => {}), 30 * 60e3);
  return { list, status, link, settle, tick, parse };
})();

/* 견적서 다음 버전·저장 폴더 — 화면 저장·Claude 커넥터(hub_quote) 모두 이 규칙 하나로 */
function QUOTE_where_(p) {
  const N = (x) => String(x || '').normalize('NFC');
  const code = String(p['코드'] || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'MGRM';
  const mine = rows_('견적서').filter((r) => Number(r['프로젝트ID']) === Number(p.ID));
  let ver = mine.reduce((m, r) => Math.max(m, Number(r['버전']) || 0), 0);
  const folder = N(p['폴더'] || '');
  let base = null, dir = null, warn = '';
  if (folder && FOLDER.ready()) {
    base = realPath_(FOLDER.ROOT, folder);
    if (base) {
      dir = realPath_(FOLDER.ROOT, folder + '/00_ADMIN/01_CONTRACT_견적계약');
      if (dir) {
        const head = `${code}_견적서_v`;
        try { fs.readdirSync(dir).forEach((n) => { n = N(n); if (n.startsWith(head)) { const m = n.slice(head.length).match(/^(\d+)/); if (m) ver = Math.max(ver, +m[1]); } }); } catch {}
      }
    } else warn = 'NAS에서 의뢰 폴더를 찾지 못해 PDF 는 저장하지 않았어요: ' + folder;
  } else warn = folder ? "NAS '1. 의뢰' 폴더에 연결되지 않아 PDF 는 저장하지 않았어요." : '연결된 의뢰 폴더가 없어 PDF 는 저장하지 않았어요. (기록은 남김)';
  return { code, ver: ver + 1, folder, base, dir, warn };
}
const QUOTE_LAYOUTS = ['mgrm', 'form', 'brand'];
const QUOTE_layout_ = (v) => (QUOTE_LAYOUTS.includes(v) ? v : 'mgrm');
const QUOTE_conds_ = (q) => (Array.isArray(q.conditions) ? q.conditions : []).slice(0, 12)
  .map((c) => ({ k: String((c && (c.k != null ? c.k : c[0])) || '').slice(0, 30), v: String((c && (c.v != null ? c.v : c[1])) || '').slice(0, 300) }))
  .filter((c) => c.k || c.v);
const QUOTE_items_ = (q) => (Array.isArray(q.items) ? q.items : []).slice(0, 60).map((x) => ({
  group: String(x.group || '').slice(0, 20), name: String(x.name || '').slice(0, 120), spec: String(x.spec || '').slice(0, 120),
  qty: Number(x.qty) || 0, unit: String(x.unit || '').slice(0, 10), price: Math.round(Number(x.price) || 0) }))
  .filter((x) => x.name || x.price);

function QUOTE_save_(b, who) {
  const N = (x) => String(x || '').normalize('NFC');
  const p = byId_('프로젝트', b.projectId);
  if (!p) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
  const q = b.quote || {};
  const items = QUOTE_items_(q);
  if (!items.length) return { ok: false, error: '항목을 하나 이상 넣어 주세요.' };
  const supply = items.reduce((a, x) => a + Math.round(x.qty * x.price), 0);
  const vat = ['별도', '포함', '면세'].includes(q.vat) ? q.vat : '별도';
  const total = vat === '별도' ? supply + Math.floor(supply * 0.1) : supply;
  const out = { ok: true };
  let fileRel = '';
  const buf = b.pdf ? Buffer.from(String(b.pdf), 'base64') : null;
  if (buf && (buf.length < 100 || buf.slice(0, 4).toString() !== '%PDF')) return { ok: false, error: 'PDF 가 아니에요.' };
  const w = QUOTE_where_(p);
  const ver = w.ver;
  // 서버가 만든 PDF 는 견적번호에 버전이 찍혀 있으니, 그 사이 다른 사람이 저장했으면 다시 만들게 함
  if (b._ver && Number(b._ver) !== ver) return { ok: false, error: `그 사이 v${String(ver - 1).padStart(2, '0')} 이 저장됐어요. 다시 시도해 주세요.` };
  let dir = w.dir;
  if (buf && w.base && !dir) {
    dir = path.join(realPath_(FOLDER.ROOT, w.folder + '/00_ADMIN') || path.join(w.base, '00_ADMIN'), '01_CONTRACT_견적계약');
    fs.mkdirSync(dir, { recursive: true });
    try { fs.chmodSync(dir, 0o777); } catch {}
  }
  if (buf && !w.base) out.warn = w.warn;
  const d = kst_().slice(2, 10).replace(/-/g, '');
  if (buf && dir) {
    const fname = `${w.code}_견적서_v${String(ver).padStart(2, '0')}_${d}.pdf`;
    const abs = path.join(dir, fname);
    if (fs.existsSync(abs)) return { ok: false, error: '같은 이름의 견적서 파일이 이미 있어요: ' + fname };   // 예전 파일은 절대 덮어쓰지 않음
    fs.writeFileSync(abs, buf);
    try { fs.chmodSync(abs, 0o666); } catch {}
    fileRel = '1. 의뢰/' + path.relative(FOLDER.ROOT, abs).split(path.sep).map(N).join('/');
    out.path = fileRel; out.name = fname;
  }
  const id = nextId_('견적서');
  append_('견적서', { 'ID': id, '프로젝트ID': Number(p.ID), '버전': ver, '일자': String(q.date || kst_().slice(0, 10)),
    '받는곳': String(q.to || '').slice(0, 80), '제목': String(q.title || '').slice(0, 120), '항목': JSON.stringify(items),
    '부가세': vat, '비고': String(q.note || '').slice(0, 2000), '공급가액': supply, '합계': total, '파일': fileRel,
    '작성자': who.name || who.user, '등록일': nowStr_(), '유효기간': String(q.valid || '').slice(0, 40),
    '양식': QUOTE_layout_(q.layout), '담당': String(q.person || '').slice(0, 80), '부제': String(q.subtitle || '').slice(0, 160),
    '조건': JSON.stringify(QUOTE_conds_(q)) });
  return Object.assign(out, { id, ver, supply, total, no: q.no || undefined, layout: QUOTE_layout_(q.layout) });
}

/* 기존 견적서 등록 (1.37.0) — 의뢰 폴더 안에 이미 있는 PDF 를 손대지 않고 허브 기록만 만듦.
   b: { projectId, file('1. 의뢰/…/x.pdf' 또는 의뢰 폴더 기준 경로), quote: { date, to, title, vat, items, note, valid, person, subtitle, conditions, supply?, total?, no? } } */
function QUOTE_import_(b, who) {
  const N = (x) => String(x || '').normalize('NFC');
  const p = byId_('프로젝트', b.projectId);
  if (!p) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
  if (!FOLDER.ready()) return { ok: false, error: "NAS '1. 의뢰' 폴더에 연결되지 않았어요." };
  const rel = N(b.file).replace(/^\/+/, '').replace(/^MGRM-Qnap\//, '').replace(/^1\. 의뢰\//, '');
  if (!/\.pdf$/i.test(rel)) return { ok: false, error: 'PDF 파일만 등록할 수 있어요.' };
  const abs = realPath_(FOLDER.ROOT, rel);
  if (!abs || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) return { ok: false, error: 'NAS 에서 PDF 를 찾지 못했어요: ' + rel };
  const base = p['폴더'] ? realPath_(FOLDER.ROOT, N(p['폴더'])) : null;
  if (!base || !abs.startsWith(base + path.sep)) return { ok: false, error: '이 프로젝트 의뢰 폴더 안의 PDF 만 등록할 수 있어요.' };
  const fileRel = '1. 의뢰/' + path.relative(FOLDER.ROOT, abs).split(path.sep).map(N).join('/');
  if (rows_('견적서').some((r) => N(r['파일']) === fileRel)) return { ok: false, error: '이미 허브에 등록된 견적서예요: ' + fileRel };
  const q = b.quote || {};
  const items = QUOTE_items_(q);
  const vat = ['별도', '포함', '면세'].includes(q.vat) ? q.vat : '별도';
  const calc = items.reduce((a, x) => a + Math.round(x.qty * x.price), 0);
  const supply = Math.round(Number(q.supply)) || calc;
  const total = Math.round(Number(q.total)) || (vat === '별도' ? supply + Math.floor(supply * 0.1) : supply);
  const ver = rows_('견적서').filter((r) => Number(r['프로젝트ID']) === Number(p.ID)).reduce((m, r) => Math.max(m, Number(r['버전']) || 0), 0) + 1;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(q.date || '')) ? String(q.date) : kst_().slice(0, 10);
  const id = nextId_('견적서');
  append_('견적서', { 'ID': id, '프로젝트ID': Number(p.ID), '버전': ver, '일자': date,
    '받는곳': String(q.to || '').slice(0, 80), '제목': String(q.title || '').slice(0, 120), '항목': JSON.stringify(items),
    '부가세': vat, '비고': String(q.note || '').slice(0, 2000), '공급가액': supply, '합계': total, '파일': fileRel,
    '작성자': who.name || who.user, '등록일': nowStr_(), '유효기간': String(q.valid || '').slice(0, 40),
    '양식': '기존', '담당': String(q.person || '').slice(0, 80), '부제': String(q.subtitle || '').slice(0, 160),
    '조건': JSON.stringify(QUOTE_conds_(q)), '원래번호': String(q.no || '').slice(0, 40) });
  return { ok: true, id, ver, supply, total, path: fileRel, layout: '기존' };
}

/* ══════════════════════════════════════════ 견적서 PDF 를 서버에서 만들기 (1.35.0 — Claude 커넥터 hub_quote)
   허브 화면과 같은 레이아웃 파일(quote-layout.js)·글꼴·심볼을 씁니다. 추가 설치 없이 아래 폴더에 파일 6개만 두면 됨:
     HubData/quote-lib/  (= 컨테이너 /data/quote-lib — 이미 연결된 폴더라 docker-compose 수정 없음)
     또는 Container/mgrm-hub/quote-lib/ (server.js 옆 — /share 로 이미 붙어 있음)
       pdf-lib.min.js · fontkit.umd.min.js · quote-layout.js · NanumSquareR.ttf · NanumSquareB.ttf · mgrm-symbol.png
       (1.36.0 선택) mgrm-stamp.png(직인) · NanumSquareEB.ttf · Montserrat-Regular.ttf · Montserrat-SemiBold.ttf
   (저장소 hub/public/vendor/ 와 hub/public/quote-layout.js 를 그대로 복사) */
const QUOTEPDF = (() => {
  const FILES = ['pdf-lib.min.js', 'fontkit.umd.min.js', 'quote-layout.js', 'NanumSquareR.ttf', 'NanumSquareB.ttf', 'mgrm-symbol.png'];
  const DIRS = [process.env.QUOTE_LIB_DIR, path.join(DATA, 'quote-lib'), '/share/Container/mgrm-hub/quote-lib', '/app/quote-lib'].filter(Boolean);   // server.js 옆 폴더도 (컨테이너에 /share 가 그대로 붙어 있음)
  const EXTRA = { stamp: 'mgrm-stamp.png', fontEB: 'NanumSquareEB.ttf', fontNum: 'Montserrat-Regular.ttf', fontNumB: 'Montserrat-SemiBold.ttf' };
  let lib = null;
  function dir_() { return DIRS.find((d) => FILES.every((f) => fs.existsSync(path.join(d, f)))) || null; }
  function status() {
    const d = dir_();
    if (!d) {
      const near = DIRS.find((x) => fs.existsSync(x)) || DIRS[0];
      const missing = FILES.filter((f) => !fs.existsSync(path.join(near, f)));
      return { ready: false, dir: near, missing };
    }
    let layout = '';
    try { layout = require(path.join(d, 'quote-layout.js')).LAYOUT_VER; } catch (e) { return { ready: false, dir: d, error: String(e.message || e) }; }
    const extra = Object.values(EXTRA).filter((f) => !fs.existsSync(path.join(d, f)));
    return { ready: true, dir: d, layout, missingExtra: extra.length ? extra : undefined };
  }
  function load_() {
    if (lib) return lib;
    const d = dir_();
    if (!d) { const s = status(); throw new Error(`견적서 PDF 파일이 NAS 에 없어요 (HubData/quote-lib): ${(s.missing || []).join(', ')}`); }
    const req = (f) => require(path.join(d, f));
    const rd = (f) => fs.readFileSync(path.join(d, f));
    lib = { PDFLib: req('pdf-lib.min.js'), fontkit: req('fontkit.umd.min.js'), layout: req('quote-layout.js'),
      fontR: rd('NanumSquareR.ttf'), fontB: rd('NanumSquareB.ttf'), symbol: rd('mgrm-symbol.png'), dir: d, extra: {} };
    Object.entries(EXTRA).forEach(([k, f]) => { if (fs.existsSync(path.join(d, f))) lib.extra[k] = rd(f); });
    return lib;
  }
  /** 지금 견적서에 나오는 공급자 칸만 (계좌는 넘기지 않음) */
  const COMPANY_KEYS = ['회사명', '사업자번호', '대표자', '사업장주소', '업태', '종목', '대표전화', '계산서이메일'];
  async function render(q) {
    const L = load_();
    const c = companyInfo_(), company = {};
    COMPANY_KEYS.forEach((k) => { company[k] = c[k]; });
    const bytes = await L.layout.build(q, Object.assign({ PDFLib: L.PDFLib, fontkit: L.fontkit, fontR: L.fontR, fontB: L.fontB, symbol: L.symbol, company }, L.extra));
    return Buffer.from(bytes);
  }
  /** quote.save 앞단 — PDF 가 안 왔고 render 면 서버가 만들어 b.pdf 에 넣음 (트랜잭션 밖에서) */
  async function prepare(b) {
    const p = byId_('프로젝트', b.projectId);
    if (!p) throw new Error('프로젝트를 찾지 못했어요.');
    const q = b.quote || {};
    const items = QUOTE_items_(q);
    if (!items.length) throw new Error('항목을 하나 이상 넣어 주세요.');
    if (!String(q.to || '').trim()) throw new Error('받는 곳을 적어 주세요.');
    const L = load_();
    const w = QUOTE_where_(p);
    const vat = ['별도', '포함', '면세'].includes(q.vat) ? q.vat : '별도';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(q.date || '')) ? String(q.date) : kst_().slice(0, 10);
    const full = { to: String(q.to).trim(), date, vat, title: String(q.title || p['이름'] || '').trim(),
      valid: String(q.valid || '').trim(), note: String(q.note || '').trim(), items, no: L.layout.quoteNo(w.code, w.ver, date),
      layout: QUOTE_layout_(q.layout), person: String(q.person || '').trim(), subtitle: String(q.subtitle || '').trim(), conditions: QUOTE_conds_(q) };
    const buf = await render(full);
    b.quote = full; b.pdf = buf.toString('base64'); b._ver = w.ver;
    return b;
  }
  return { status, render, prepare };
})();

/* 견적서 목록·내려받기 주소 (관리자 — PD_ALLOWED 에 없음) */
function QUOTE_list_(b) {
  const pid = b.projectId ? Number(b.projectId) : 0;
  const list = rows_('견적서').filter((r) => !pid || Number(r['프로젝트ID']) === pid).map(mapQuote_)
    .sort((x, y) => x.projectId - y.projectId || y.ver - x.ver);
  return { ok: true, quotes: list, lib: QUOTEPDF.status() };
}
function QUOTE_link_(b, who) {
  const r = byId_('견적서', b.id);
  if (!r) return { ok: false, error: '견적서를 찾지 못했어요.' };
  const rel = String(r['파일'] || '');
  if (!rel) return { ok: false, error: '이 견적서는 PDF 가 저장되지 않았어요 (의뢰 폴더 없음).' };
  const abs = realPath_(FOLDER.ROOT, rel.replace(/^1\. 의뢰\//, ''));
  if (!abs || !fs.existsSync(abs)) return { ok: false, error: 'NAS 에서 PDF 파일을 찾지 못했어요: ' + rel };
  const name = path.basename(abs).normalize('NFC');
  const L = NASF.fileLink(abs, who, '견적서 ' + rel, name);
  return { ok: true, token: L.token, name, path: rel, size: L.size, expires: L.expires };
}

// ══════════════════════════════════════════ 허브 기능 (로그인 필요)
const PD_ALLOWED = [
  'bootstrap', 'me', 'project.add', 'project.update', 'project.delete',
  'task.add', 'task.set', 'task.delete', 'task.order', 'board.add', 'board.delete', 'board.pin',
  'folder.list', 'folder.make', 'folder.link',
  'shoot.save', 'shoot.delete', 'shoot.bulk', 'shoot.import',
  'shoot.gear', 'gear.tpl', 'calendar.agenda', 'weather',                  // 장비 체크 · 홈 오늘·내일 일정
  'find.search', 'find.status', 'find.link', 'find.refresh',   // 자료 찾기 (find.refresh 는 안에서 관리자만)
  'project.history', 'history.note', 'history.delete',          // 프로젝트 방 기록 (1.26.0 — 돈·리뷰 기록은 안에서 빼고 줌)
];
/* ══════════════════════════════════════════ 회사 서류 보내기 (1.15.0)
   사업자등록증·통장사본을 한 번 올려 두고, 보낼 때마다 받는 곳 이름을 적은 링크를 만듭니다.
   받는 사람은 로그인 없이 hub.mgrm.kr/d/<토큰> 을 엶 → 회사 정보·계좌 복사, 서류 내려받기.
   '○○ 제출용' 표시는 받는 사람 브라우저가 PDF 에 찍음 (도장 켬일 때).
   기간이 지나거나 닫으면 링크가 안 열림. 열람·내려받기는 기록. */
const PAPER = (() => {
  const DIR = path.join(DATA, 'papers');
  const TYPES = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };
  const B62 = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const token_ = () => Array.from(crypto.randomBytes(10), (x) => B62[x % B62.length]).join('');
  const today_ = () => kst_().slice(0, 10);
  const docs_ = () => rows_('회사서류').map((r) => ({ id: Number(r.ID), name: String(r['이름'] || ''), type: String(r['종류'] || ''),
    size: Number(r['크기']) || 0, order: Number(r['순서']) || 0, at: fmt_(r['올린시각']), file: String(r['파일'] || '') }))
    .sort((x, y) => x.order - y.order || x.id - y.id);
  const ids_ = (r) => String(r['서류'] || '').split(',').map(Number).filter(Boolean);
  function state_(r) {
    if (r['닫음']) return 'closed';
    const exp = String(r['만료'] || '');
    if (exp && today_() > exp) return 'expired';
    return 'open';
  }
  function company_() {
    const c = companyInfo_();
    return { name: c['회사명'], bizNo: c['사업자번호'], ceo: c['대표자'], address: c['사업장주소'],
      bizType: c['업태'], bizItem: c['종목'], email: c['계산서이메일'], tel: c['대표전화'],
      bank: c['은행'], account: c['계좌번호'], holder: c['예금주'] };
  }
  function linkOut_(r) {
    const names = {}; docs_().forEach((d) => { names[d.id] = d.name; });
    return { id: Number(r.ID), token: String(r['토큰']), to: String(r['받는곳'] || ''), docs: ids_(r),
      docNames: ids_(r).map((i) => names[i] || '(지운 서류)'), stamp: String(r['도장']) === '1', exp: String(r['만료'] || ''),
      by: String(r['만든이'] || ''), at: fmt_(r['만든시각']), views: Number(r['열람']) || 0, downs: Number(r['내려받기']) || 0,
      last: fmt_(r['마지막열람']), state: state_(r) };
  }
  const byToken_ = (t) => /^[A-Za-z0-9]{6,20}$/.test(String(t || '')) ? rows_('서류링크').find((r) => String(r['토큰']) === String(t)) : null;
  function log_(r, act, docName, b) {
    append_('서류기록', [Number(r.ID), nowStr_(), act, docName || '', String(b._ip || ''), String(b._ua || '').slice(0, 200)]);
  }
  function pub(a, b) {
    const r = byToken_(b.t);
    if (!r) return { ok: false, error: 'none' };
    const st = state_(r);
    if (st !== 'open') return { ok: false, error: st, company: { name: company_().name, tel: company_().tel, email: company_().email } };
    const all = docs_();
    const mine = ids_(r).map((i) => all.find((d) => d.id === i)).filter(Boolean);
    if (a === 'paper.open') {
      // 같은 곳(IP)에서 10분 안에 다시 열면 한 번으로 셈
      const ip = String(b._ip || '');
      const recent = rows_('서류기록').some((x) => Number(x['링크ID']) === Number(r.ID) && x['동작'] === '열람' && String(x['IP']) === ip
        && (Date.now() - new Date(String(x['시각']).replace(' ', 'T') + ':00+09:00').getTime()) < 10 * 60e3);
      if (!recent) tx_(() => { patch_(r, { '열람': (Number(r['열람']) || 0) + 1, '마지막열람': nowStr_() }); log_(r, '열람', '', b); });
      return { ok: true, to: String(r['받는곳'] || ''), exp: String(r['만료'] || ''), stamp: String(r['도장']) === '1',
        today: today_(), company: company_(), docs: mine.map((d) => ({ id: d.id, name: d.name, type: d.type, size: d.size })) };
    }
    if (a === 'paper.file') {
      const d = mine.find((x) => x.id === Number(b.id));
      if (!d) return { ok: false, error: '서류를 찾지 못했어요.' };
      let buf; try { buf = fs.readFileSync(path.join(DIR, d.file)); } catch { return { ok: false, error: '서류 파일이 없어요. 맹그라미에 알려 주세요.' }; }
      tx_(() => { patch_(r, { '내려받기': (Number(r['내려받기']) || 0) + 1, '마지막열람': nowStr_() }); log_(r, '내려받기', d.name, b); });
      return { ok: true, name: d.name, type: d.type, data: buf.toString('base64') };
    }
    return { ok: false, error: 'unknown action' };
  }
  function admin(a, b, who) {
    fs.mkdirSync(DIR, { recursive: true });
    if (a === 'paper.list') {
      const logs = rows_('서류기록');
      return { ok: true, company: company_(), docs: docs_().map((d) => { const o = Object.assign({}, d); delete o.file; return o; }),
        links: rows_('서류링크').map((r) => Object.assign(linkOut_(r), { log: logs.filter((x) => Number(x['링크ID']) === Number(r.ID))
          .slice(-30).reverse().map((x) => ({ at: fmt_(x['시각']), act: String(x['동작']), doc: String(x['서류'] || ''), ua: String(x['기기'] || '') })) }))
          .sort((x, y) => y.id - x.id) };
    }
    if (a === 'paper.upload') {
      const ext = TYPES[String(b.type)];
      if (!ext) return { ok: false, error: 'PDF · JPG · PNG 만 올릴 수 있어요.' };
      const buf = Buffer.from(String(b.data || ''), 'base64');
      if (!buf.length || buf.length > 9 * 1024 * 1024) return { ok: false, error: '파일이 비었거나 너무 커요 (9MB까지).' };
      const name = String(b.name || '').replace(/\.[^.]+$/, '').trim().slice(0, 60) || '서류';
      const file = 'p' + crypto.randomBytes(10).toString('hex') + ext;
      fs.writeFileSync(path.join(DIR, file), buf);
      const id = nextId_('회사서류');
      const order = docs_().reduce((m, d) => Math.max(m, d.order), 0) + 1;
      append_('회사서류', [id, name, file, String(b.type), buf.length, order, nowStr_()]);
      return { ok: true, id };
    }
    if (a === 'paper.rename') {
      const r = byId_('회사서류', b.id); if (!r) return { ok: false, error: '서류를 찾지 못했어요.' };
      const name = String(b.name || '').trim().slice(0, 60); if (!name) return { ok: false, error: '이름을 적어 주세요.' };
      patch_(r, { '이름': name }); return { ok: true };
    }
    if (a === 'paper.order') {
      (b.ids || []).forEach((id, i) => { const r = byId_('회사서류', id); if (r) patch_(r, { '순서': i + 1 }); });
      return { ok: true };
    }
    if (a === 'paper.delete') {
      const r = byId_('회사서류', b.id); if (!r) return { ok: true };
      const f = String(r['파일'] || '');
      if (/^p[0-9a-f]+\.(pdf|jpg|png)$/.test(f)) {
        try { fs.mkdirSync(path.join(DIR, '_삭제됨'), { recursive: true }); fs.renameSync(path.join(DIR, f), path.join(DIR, '_삭제됨', stamp_() + '_' + f)); } catch {}
      }
      remove_(r); return { ok: true };
    }
    if (a === 'paper.link') {
      const to = String(b.to || '').trim().slice(0, 40);
      if (!to) return { ok: false, error: '받는 곳을 적어 주세요.' };
      const have = new Set(docs_().map((d) => d.id));
      const ids = (b.ids || []).map(Number).filter((i) => have.has(i));
      if (!ids.length) return { ok: false, error: '보낼 서류를 골라 주세요.' };
      const days = [7, 30, 0].includes(Number(b.days)) ? Number(b.days) : 7;
      // 만료일: 오늘 + days 일 (그날까지 열림)
      const exp = days ? kst_(Date.now() + days * 86400e3).slice(0, 10) : '';
      let t = token_(); while (byToken_(t)) t = token_();
      const id = nextId_('서류링크');
      append_('서류링크', [id, t, to, ids.join(','), b.stamp === false ? '0' : '1', exp, String(who.name || who.user || ''), nowStr_(), 0, 0, '', '']);
      return { ok: true, id, token: t, exp };
    }
    const r = byId_('서류링크', b.id);
    if (!r) return { ok: false, error: '링크를 찾지 못했어요.' };
    if (a === 'paper.close') { patch_(r, { '닫음': b.open ? '' : nowStr_() }); return { ok: true }; }
    if (a === 'paper.extend') {
      const days = Number(b.days) || 7;
      patch_(r, { '만료': kst_(Date.now() + days * 86400e3).slice(0, 10), '닫음': '' }); return { ok: true };
    }
    if (a === 'paper.unlink') {
      rows_('서류기록').filter((x) => Number(x['링크ID']) === Number(r.ID)).forEach(remove_);
      remove_(r); return { ok: true };
    }
    return { ok: false, error: 'unknown action: ' + a };
  }
  return { pub, admin };
})();

/* ══════════════════════════════════════════ NAS 파일 (1.16.0) — Claude 커넥터용
   허브 커넥터(hub.mgrm.kr/mcp)가 hub-admin 계정으로 연결됐을 때만 씁니다.
   컨테이너에 /share 를 그대로 연결해 두면(docker-compose: "/share:/share") 공유 폴더 전체를 다룹니다.

   경로는 "공유폴더/하위/파일" 형식 (예: MGRM-Qnap/1. 의뢰/2026/11_KSP_준공기념영상)
   막아 둔 곳 : HubData(허브 데이터·열쇠), Container(서버 코드·비밀 값), QNAP 시스템 폴더(@Recycle 등)
   지우기     : 그 공유 폴더의 QNAP 휴지통(@Recycle/원래경로)으로 옮김. 비우기 전까지 되돌릴 수 있음 (1.38.0)
                휴지통이 꺼진 공유 폴더는 _to_delete/날짜시각/원래경로
   덮어쓰기   : 기존 파일을 먼저 휴지통으로 옮긴 뒤 저장
   큰 파일    : 1회용 주소(1시간)로 올리기(hub.mgrm.kr/u/…) · 가져오기(hub.mgrm.kr/f/…) */
/* ══════════════════════════════════════════ 자료 받기 · 업로드 링크 (1.30.0)
   프로젝트 명단(클라이언트·스태프)의 사람마다 전용 업로드 링크를 만듭니다: hub.mgrm.kr/up/<토큰>
   받는 사람은 로그인 없이 링크를 열고 파일·폴더를 끌어다 놓음 → 50MB 조각으로 올라감 (끊기면 이어서)
   저장 위치: 1. 의뢰/<프로젝트 폴더>/20_IN/28_INBOX_수신함/<YYMMDD>_<보낸사람>/<원래 폴더 구조>
   확인한 뒤 21_FOOTAGE · 26_DOC 같은 폴더로 옮기는 건 사람이 합니다. */
/* ══════════════════════════════════════════ 프로젝트 폴더의 리뷰·납품 (1.31.0)
   리뷰: 의뢰 폴더 40_OUT/41_REVIEW 에 영상을 넣으면, Web/review/<코드> 자리에 그 폴더로 가는 바로가기(심볼릭 링크)를 만들어
         NAS 웹 서버가 지금처럼 …/review/<코드>/<파일> 로 바로 재생 (Cloudflare 안 거침)
   납품: 의뢰 폴더 40_OUT/43_DELIVERY 의 파일을 납품 페이지에 연결 → 비밀번호 확인 뒤 허브 1회용 주소 (링크 'prj:<경로>') */
const PRJF = (() => {
  const SUB = { review: process.env.PRJ_REVIEW_SUB || '40_OUT/41_REVIEW', delivery: process.env.PRJ_DELIVERY_SUB || '40_OUT/43_DELIVERY',
    proposal: process.env.PRJ_PROPOSAL_SUB || '10_PRE/14_DESIGN_시안' };   // proposal: 시안 확인 (1.33.0)
  const N = (x) => String(x || '').normalize('NFC');
  const fmtB = (n) => n >= 1e12 ? (n / 1e12).toFixed(2) + ' TB' : n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
  const proj_ = (pid) => { const p = byId_('프로젝트', pid); if (!p) throw new Error('프로젝트를 찾지 못했어요.'); return p; };
  const code_ = (p) => String(p['코드'] || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase() || ('P' + Number(p.ID));
  function label(pid, kind) { try { return `${N(proj_(pid)['폴더'])}/${SUB[kind]}`; } catch { return SUB[kind]; } }
  /** 프로젝트 의뢰 폴더 안 40_OUT/4x 폴더 (맥 NFD 이름도 찾음) */
  function dir(pid, kind, make) {
    const p = proj_(pid);
    const rel = N(p['폴더']);
    if (!/^\d{4}\/[^/]+$/.test(rel)) throw new Error('이 프로젝트에 NAS 의뢰 폴더가 연결되지 않았어요. 프로젝트 방에서 폴더를 먼저 연결해 주세요.');
    FOLDER.check(rel);
    const [yy, nm] = rel.split('/');
    const yearDir = path.join(FOLDER.ROOT, yy);
    let cur = path.join(yearDir, fs.readdirSync(yearDir).find((n) => N(n) === nm) || nm);
    for (const seg of SUB[kind].split('/')) {
      let h = null; try { h = fs.readdirSync(cur).find((n) => N(n) === seg); } catch {}
      cur = path.join(cur, h || seg);
    }
    if (make) { fs.mkdirSync(cur, { recursive: true }); try { fs.chmodSync(cur, 0o777); } catch {} }
    return { dir: cur, folder: `1. 의뢰/${rel}/${SUB[kind]}`, code: code_(p) };
  }
  /* 컨테이너 안 '1. 의뢰' 주소(/request) → NAS 웹 서버가 따라갈 실제 주소 (/share/CACHEDEV…/<공유폴더>/1. 의뢰) */
  let HOST = process.env.REQUEST_HOST || '';
  function hostOf(abs) {
    if (!HOST) {
      const want = fs.statSync(FOLDER.ROOT);
      const SH = path.resolve(process.env.NAS_ROOT || '/share');
      const same = (p) => { try { const st = fs.statSync(p); return st.ino === want.ino && st.dev === want.dev; } catch { return false; } };
      outer: for (const share of fs.readdirSync(SH)) {
        if (/^CACHEDEV|^\./i.test(share)) continue;
        const sp = path.join(SH, share);
        if (same(sp)) { HOST = fs.realpathSync(sp); break; }
        let ents = []; try { ents = fs.readdirSync(sp); } catch {}
        for (const e of ents) { const c = path.join(sp, e); if (same(c)) { HOST = fs.realpathSync(c); break outer; } }
      }
      if (!HOST) throw new Error("NAS 에서 '1. 의뢰' 폴더의 실제 위치를 찾지 못했어요 (컨테이너에 /share 연결 또는 REQUEST_HOST 설정 필요).");
    }
    return path.join(HOST, path.relative(FOLDER.ROOT, abs));
  }
  /** Web/review/<코드> 바로가기 — 없으면 만들고, 폴더가 옮겨져 끊긴 바로가기는 고쳐 씀. 같은 코드의 다른 프로젝트면 <코드>_<ID> */
  function link(pid) {
    const d = dir(pid, 'review', true);
    const target = hostOf(d.dir);
    fs.mkdirSync(REVIEW_DIR, { recursive: true });
    for (const name of [d.code, `${d.code}_${Number(pid)}`]) {
      const lp = path.join(REVIEW_DIR, name);
      let ls = null; try { ls = fs.lstatSync(lp); } catch {}
      if (!ls) { fs.symlinkSync(target, lp); return Object.assign(d, { name }); }
      if (!ls.isSymbolicLink()) continue;                                   // 진짜 폴더 — 건드리지 않음
      const cur = fs.readlinkSync(lp);
      if (N(cur) === N(target)) return Object.assign(d, { name });
      if (!fs.existsSync(cur)) { fs.unlinkSync(lp); fs.symlinkSync(target, lp); return Object.assign(d, { name }); }
    }
    throw new Error(`Web/review 에 '${d.code}' 이름이 이미 다른 용도로 있어 바로가기를 만들 수 없어요.`);
  }
  function walk_(base, exts) {
    const out = [];
    const go = (a, rel, depth) => {
      let ents; try { ents = fs.readdirSync(a, { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        if (e.name.startsWith('.') || e.isSymbolicLink()) continue;
        const r = rel ? rel + '/' + N(e.name) : N(e.name), p = path.join(a, e.name);
        if (e.isDirectory()) { if (depth < 4) go(p, r, depth + 1); continue; }
        if (!e.isFile() || (exts && !exts.includes(path.extname(e.name).toLowerCase()))) continue;
        const st = fs.statSync(p);
        out.push({ rel: r, name: N(e.name), size: st.size, sizeText: fmtB(st.size), at: kst_(st.mtimeMs).slice(0, 16).replace('T', ' '), mtime: st.mtimeMs });
      }
    };
    go(base, '', 0);
    return out;
  }
  /** 리뷰 영상 목록 — name 은 '코드/파일' (리뷰의 영상주소로 그대로 씀) */
  function videos(pid) {
    const d = link(pid);
    const files = walk_(d.dir, VIDEO_EXT).sort((a, b) => b.mtime - a.mtime)
      .map((f) => ({ name: `${d.name}/${f.rel}`, file: f.rel, size: f.size, sizeText: f.sizeText, at: f.at }));
    return { ok: true, folder: d.folder, link: 'Web/review/' + d.name, files };
  }
  function files(pid, kind) {
    const d = dir(pid, kind, true);
    return { folder: d.folder, files: walk_(d.dir, null).sort((a, b) => a.rel.localeCompare(b.rel, 'ko', { numeric: true })) };
  }
  /** 납품 폴더 안 파일의 실제 경로 (폴더 밖·숨김·바로가기는 null) */
  function abs(pid, rel) {
    try {
      const d = dir(pid, 'delivery', false);
      const parts = N(rel).split('/').filter(Boolean);
      if (!parts.length || parts.some((x) => x === '..' || x === '.' || x.startsWith('.'))) return null;
      let cur = d.dir;
      for (const seg of parts) { const hit = fs.readdirSync(cur).find((n) => N(n) === seg); if (!hit) return null; cur = path.join(cur, hit); }
      const rp = fs.realpathSync(cur), base = fs.realpathSync(d.dir);
      if (!rp.startsWith(base + path.sep)) return null;
      return fs.statSync(rp).isFile() ? rp : null;
    } catch { return null; }
  }
  return { dir, link, videos, files, abs, label, SUB, hostOf };
})();

/* ══════════════════════════════════════════ 시안 확인 (1.33.0)
   스타일 프레임·디자인 시안을 클라이언트에게 보여 주고, 장면별 의견 · 전체 의견 · 최종 시안 승인을 받는 페이지
   클라이언트 화면: hub.mgrm.kr/s/<키> (proposal.html) — 링크 + 비밀번호, 만료일
   파일: 의뢰 폴더 10_PRE/14_DESIGN_시안/<차수 폴더>/<시안 폴더>/01_오프닝.png  (+ 같은 이름 .mp4 = 움직임 미리보기)
         · 시안 폴더 이름 'B안_다크네이비' → 탭 'B안', 설명 '다크네이비'
         · 장면 순서 = 파일 이름 순서, 장면 이름 = 앞 번호 뒤 글자 ('_' 는 띄어쓰기로)
         · '_' · '.' 으로 시작하는 폴더·파일은 안 보임. 단, 시안 폴더 안 _thumb/<같은 이름>.jpg 가 있으면 격자 썸네일로 씀
   링크를 만들면 Web/proposal/<키> 에 그 차수 폴더로 가는 바로가기(심볼릭 링크)를 만들어
   NAS 웹 서버가 그림·영상을 바로 내보냄 (리뷰 영상과 같은 방식, Cloudflare 안 거침)
   승인하면 페이지 전체가 잠김 (장면 의견 · 전체 의견 · 승인 모두). 다시 열려면 관리자가 '잠금 풀기' — 승인 기록은 '취소됨'으로 남음 */
const PROP = (() => {
  const WEB = path.resolve(process.env.PROPOSAL_DIR || path.join(path.dirname(REVIEW_DIR), 'proposal'));
  const BASE = process.env.PROPOSAL_BASE || VIDEO_BASE.replace(/review\/?$/, 'proposal/');
  const PAGE = (process.env.PROPOSAL_PAGE || HUB_ORIGIN + '/s/');
  const IMG = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
  const MOV = ['.mp4', '.webm', '.m4v', '.mov'];
  const N = (x) => String(x == null ? '' : x).normalize('NFC');
  const hidden = (n) => /^[._@~#]/.test(n);
  const clip = (v, n) => String(v == null ? '' : v).replace(/\s+$/g, '').replace(/^\s+/g, '').slice(0, n);
  const keyOk = (k) => /^[a-z0-9]{6,16}$/.test(k);
  const hash = (t) => crypto.createHash('sha256').update('prop:' + String(t)).digest('hex').slice(0, 32);
  const row_ = (key) => { key = String(key || '').trim().toLowerCase(); return keyOk(key) ? rows_('시안링크').find((x) => String(x['키']).trim() === key) : null; };
  const listOf = (v) => { try { const a = JSON.parse(String(v || '[]')); return Array.isArray(a) ? a.map(N).filter(Boolean) : []; } catch { return []; } };
  const cur_ = (key) => rows_('시안승인').filter((x) => String(x['키']).trim() === key && String(x['상태']) === '승인').pop() || null;
  const encSeg = (s) => s.split('/').map(encodeURIComponent).join('/');
  const label_ = (id) => { const i = id.indexOf('_'); return i > 0 ? { label: id.slice(0, i), sub: id.slice(i + 1).replace(/_/g, ' ') } : { label: id, sub: '' }; };

  /** 차수 폴더 (의뢰 폴더 10_PRE/14_DESIGN_시안/<폴더>) */
  function roundDir(pid, round, make) {
    round = N(round).trim();
    if (!round || /[\\/:*?"<>|\u0000-\u001f]/.test(round) || hidden(round) || round.length > 60) throw new Error('차수 폴더 이름을 확인해 주세요 (예: 1차).');
    const d = PRJF.dir(pid, 'proposal', make);
    let hit = null; try { hit = fs.readdirSync(d.dir).find((n) => N(n) === round); } catch {}
    const dir = path.join(d.dir, hit || round);
    if (make) { fs.mkdirSync(dir, { recursive: true }); try { fs.chmodSync(dir, 0o777); } catch {} }
    return { dir, folder: `${d.folder}/${round}`, base: d.folder };
  }
  /** Web/proposal/<키> 바로가기 — 없으면 만들고, 차수 폴더가 바뀌었거나 끊겼으면 고쳐 씀 */
  function link(r) {
    const key = String(r['키']).trim();
    const d = roundDir(Number(r['프로젝트ID']), r['폴더'], true);
    const target = PRJF.hostOf(d.dir);
    fs.mkdirSync(WEB, { recursive: true });
    const ht = path.join(WEB, '.htaccess');
    if (!fs.existsSync(ht)) fs.writeFileSync(ht, '# 시안 확인 — 폴더 목록 보기는 막음 (그림·영상은 링크 키를 알아야 열림)\nOptions -Indexes\n');
    try { fs.chmodSync(ht, 0o644); fs.chmodSync(WEB, 0o755); } catch {}           // NAS 웹 서버가 읽을 수 있게
    const lp = path.join(WEB, key);
    let ls = null; try { ls = fs.lstatSync(lp); } catch {}
    if (ls && !ls.isSymbolicLink()) throw new Error(`Web/proposal/${key} 가 이미 진짜 폴더로 있어 바로가기를 만들 수 없어요.`);
    if (ls && N(fs.readlinkSync(lp)) === N(target)) return d;
    if (ls) fs.unlinkSync(lp);
    fs.symlinkSync(target, lp);
    return d;
  }
  function unlink(key) { try { const lp = path.join(WEB, key); if (fs.lstatSync(lp).isSymbolicLink()) fs.unlinkSync(lp); } catch {} }

  /** 시안·장면 읽기. all 이면 '보일 시안'과 상관없이 전부 */
  function scan(r, all) {
    const key = String(r['키']).trim();
    const d = roundDir(Number(r['프로젝트ID']), r['폴더'], false);
    let ents = [];
    try { ents = fs.readdirSync(d.dir, { withFileTypes: true }); } catch { return { folder: d.folder, variants: [], missing: true }; }
    const show = all ? [] : listOf(r['보일시안']);
    const variants = ents.filter((e) => e.isDirectory() && !hidden(e.name))
      .map((e) => ({ real: e.name, id: N(e.name) }))
      .filter((v) => !show.length || show.includes(v.id))
      .sort((a, b) => a.id.localeCompare(b.id, 'ko', { numeric: true }))
      .map((v) => {
        const vd = path.join(d.dir, v.real), g = {};
        let files = []; try { files = fs.readdirSync(vd, { withFileTypes: true }); } catch {}
        files.forEach((f) => {
          if (!f.isFile() || hidden(f.name)) return;
          const ext = path.extname(f.name).toLowerCase(), stem = N(f.name.slice(0, f.name.length - ext.length));
          const kind = IMG.includes(ext) ? 'img' : MOV.includes(ext) ? 'video' : '';
          if (!kind) return;
          const o = g[stem] = g[stem] || { stem };
          if (o[kind]) return;
          let mt = 0; try { mt = Math.round(fs.statSync(path.join(vd, f.name)).mtimeMs / 1000); } catch {}
          o[kind] = `${BASE}${encodeURIComponent(key)}/${encSeg(v.real)}/${encodeURIComponent(f.name)}?v=${mt.toString(36)}`;
        });
        // 썸네일 (선택): <시안>/_thumb/<같은 이름>.jpg
        let th = null; try { th = fs.readdirSync(vd).find((n) => N(n) === '_thumb'); } catch {}
        if (th) {
          try {
            fs.readdirSync(path.join(vd, th)).forEach((n) => {
              const ext = path.extname(n).toLowerCase(), stem = N(n.slice(0, n.length - ext.length));
              if (g[stem] && IMG.includes(ext) && !g[stem].thumb) g[stem].thumb = `${BASE}${encodeURIComponent(key)}/${encSeg(v.real)}/${encodeURIComponent(th)}/${encodeURIComponent(n)}`;
            });
          } catch {}
        }
        const scenes = Object.values(g).sort((a, b) => a.stem.localeCompare(b.stem, 'ko', { numeric: true })).map((o) => {
          const m = o.stem.match(/^(\d{1,3})[\s._-]*(.*)$/);
          return { id: o.stem, no: m ? m[1].padStart(2, '0') : '', name: (m ? m[2] : o.stem).replace(/_/g, ' ').trim() || o.stem,
            img: o.img || '', video: o.video || '', thumb: o.thumb || o.img || '' };
        });
        return Object.assign({ id: v.id }, label_(v.id), { scenes });
      });
    return { folder: d.folder, variants };
  }
  const stateOf = (r) => !r ? 'none' : !isOn_(r['활성']) ? 'off' : isExpired_(r['만료일']) ? 'expired' : 'open';
  const isAdm = (b) => !!(b && b._admin && b._admin.user && roleOf_(String(b._admin.user)) === 'admin');

  /** 공개 요청 확인 — 비밀번호는 5번 틀리면 15분 잠금 (링크·IP 마다). 허브에 로그인한 관리자는 비밀번호 없이 미리보기 */
  function gate_(b, needPw) {
    const r = row_(b.p);
    const st = stateOf(r);
    if (st !== 'open') return { err: { ok: false, error: st, title: r ? String(r['제목'] || '') : '' } };
    const pw = String(r['비밀번호'] || '').trim();
    if (pw && needPw && !isAdm(b)) {
      const k = 'prop:' + String(r['키']).trim() + ':' + String(b._ip || '');
      if (lockedFor_(k)) return { err: { ok: false, error: 'pwlock' } };
      if (String(b.pw || '').trim() !== pw) { if (b.pw) failed_(k); return { err: { ok: false, error: 'pw' } }; }
    }
    return { r };
  }
  const apOut = (a, vs) => a ? { variant: N(a['시안']), label: ((vs || []).find((v) => v.id === N(a['시안'])) || label_(N(a['시안']))).label,
    name: String(a['이름'] || ''), org: String(a['소속'] || ''), memo: String(a['메모'] || ''), at: fmt_(a['시각']) } : null;

  function pub(a, b) {
    if (a === 'proposal.meta') {
      const g = gate_(b, false);
      if (g.err) return g.err;
      const p = byId_('프로젝트', g.r['프로젝트ID']) || {};
      return { ok: true, title: String(g.r['제목'] || ''), client: String(p['클라이언트'] || ''), need: !!String(g.r['비밀번호'] || '').trim() && !isAdm(b), admin: isAdm(b) };
    }
    const g = gate_(b, true);
    if (g.err) return g.err;
    const r = g.r, key = String(r['키']).trim();
    if (a === 'proposal.open') {
      let s;
      try { s = scan(r); } catch (e) { return { ok: false, error: 'folder' }; }
      const p = byId_('프로젝트', r['프로젝트ID']) || {}, c = companyInfo_();
      const cms = rows_('시안코멘트').filter((x) => String(x['키']).trim() === key).map((x) => ({ id: Number(x['ID']),
        variant: N(x['시안']), scene: N(x['장면']), name: String(x['이름'] || ''), org: String(x['소속'] || ''),
        text: String(x['내용'] || ''), at: fmt_(x['시각']) }));
      const cur = cur_(key);
      return { ok: true, title: String(r['제목'] || ''), project: String(p['이름'] || ''), client: String(p['클라이언트'] || ''),
        note: String(r['안내'] || ''), until: ymd_(r['만료일']), variants: s.variants, comments: cms,
        approval: apOut(cur, s.variants), locked: !!cur,
        contact: [String(r['만든이'] || '맹그라미'), c['대표전화'] || ''].filter(Boolean).join(' '),
        me: isAdm(b) ? { name: String(b._admin.name || b._admin.user), org: '맹그라미' } : null };
    }
    // ── 쓰기: 승인 뒤에는 잠김
    if (cur_(key)) return { ok: false, error: 'locked' };
    const name = clip(b.name, 40), org = clip(b.org, 60);
    if (a === 'proposal.delete') {
      return tx_(() => {
        const c = rows_('시안코멘트').find((x) => Number(x['ID']) === Number(b.id) && String(x['키']).trim() === key);
        if (!c) return { ok: true };
        if (!b.tok || String(c['토큰'] || '') !== hash(b.tok)) return { ok: false, error: 'notmine' };
        remove_(c);
        return { ok: true };
      });
    }
    if (!name || !org) return { ok: false, error: 'who' };
    let s; try { s = scan(r); } catch { return { ok: false, error: 'folder' }; }
    const variant = N(b.variant), scene = N(b.scene);
    const v = variant ? s.variants.find((x) => x.id === variant) : null;
    if (a === 'proposal.comment') {
      const text = clip(b.text, 2000);
      if (!text) return { ok: false, error: 'empty' };
      if (variant && !v) return { ok: false, error: 'variant' };
      if (scene && (!v || !v.scenes.some((x) => x.id === scene))) return { ok: false, error: 'scene' };
      return tx_(() => {
        if (cur_(key)) return { ok: false, error: 'locked' };
        if (rows_('시안코멘트').filter((x) => String(x['키']).trim() === key).length >= 3000) return { ok: false, error: 'full' };
        const id = nextId_('시안코멘트');
        append_('시안코멘트', { 'ID': id, '키': key, '시안': variant, '장면': scene, '이름': name, '소속': org, '내용': text,
          '시각': nowStr_(), '처리': '', '읽음': false, '토큰': b.tok ? hash(b.tok) : '', 'IP': String(b._ip || '').slice(0, 60) });
        return { ok: true, id, at: nowStr_() };
      });
    }
    if (a === 'proposal.approve') {
      if (!v) return { ok: false, error: 'variant' };
      return tx_(() => {
        if (cur_(key)) return { ok: false, error: 'locked' };
        const id = nextId_('시안승인');
        append_('시안승인', { 'ID': id, '키': key, '시안': variant, '이름': name, '소속': org, '메모': clip(b.memo, 1000),
          '시각': nowStr_(), 'IP': String(b._ip || '').slice(0, 60), '기기': String(b._ua || '').slice(0, 200), '상태': '승인', '취소': '', '읽음': false });
        return { ok: true, approval: apOut(byId_('시안승인', id), s.variants) };
      });
    }
    return { ok: false, error: 'unknown action' };
  }

  /* ── 관리자 */
  function view(r, deep) {
    const key = String(r['키']).trim();
    const cms = rows_('시안코멘트').filter((x) => String(x['키']).trim() === key);
    const aps = rows_('시안승인').filter((x) => String(x['키']).trim() === key);
    const cur = aps.filter((x) => String(x['상태']) === '승인').pop() || null;
    const o = { id: Number(r['ID']), key, projectId: Number(r['프로젝트ID']) || 0, title: String(r['제목'] || ''), folder: N(r['폴더']),
      pw: String(r['비밀번호'] || ''), until: ymd_(r['만료일']), active: isOn_(r['활성']), note: String(r['안내'] || ''),
      show: listOf(r['보일시안']), by: String(r['만든이'] || ''), createdAt: fmt_(r['등록일']), link: PAGE + key, state: stateOf(r),
      nComments: cms.length, open: cms.filter((x) => !String(x['처리'] || '')).length, unread: cms.filter((x) => !isTrue_(x['읽음'])).length,
      approval: cur ? Object.assign(apOut(cur), { id: Number(cur['ID']), read: isTrue_(cur['읽음']) }) : null };
    if (o.approval) o.approval.label = label_(o.approval.variant).label;
    if (!deep) return o;
    o.comments = cms.map((x) => ({ id: Number(x['ID']), variant: N(x['시안']), scene: N(x['장면']), name: String(x['이름'] || ''),
      org: String(x['소속'] || ''), text: String(x['내용'] || ''), at: fmt_(x['시각']), done: String(x['처리'] || ''), read: isTrue_(x['읽음']) }));
    o.approvals = aps.map((x) => Object.assign(apOut(x), { id: Number(x['ID']), state: String(x['상태'] || ''), cancel: String(x['취소'] || ''),
      ip: String(x['IP'] || ''), device: String(x['기기'] || ''), read: isTrue_(x['읽음']) }));
    try {
      const s = scan(r, true);
      o.dir = s.folder; o.missing = !!s.missing;
      o.variants = s.variants.map((v) => ({ id: v.id, label: v.label, sub: v.sub, shown: !o.show.length || o.show.includes(v.id),
        scenes: v.scenes.map((x) => ({ id: x.id, no: x.no, name: x.name, thumb: x.thumb, img: !!x.img, video: !!x.video })) }));
    } catch (e) { o.dir = ''; o.variants = []; o.scanError = String(e.message || e); }
    o.message = message(r);
    return o;
  }
  /** 보낼 안내 문구 (문자·메일에 붙여 넣기) */
  function message(r) {
    const p = byId_('프로젝트', r['프로젝트ID']) || {}, c = companyInfo_();
    const lines = ['[맹그라미] 시안 확인 요청', `안녕하세요. 주식회사 맹그라미입니다.`,
      `'${r['제목'] || p['이름'] || ''}' 시안을 아래 페이지에서 확인해 주세요.`, '', `▶ 주소: ${PAGE}${String(r['키']).trim()}`];
    if (String(r['비밀번호'] || '').trim()) lines.push(`▶ 비밀번호: ${String(r['비밀번호']).trim()}`);
    if (ymd_(r['만료일'])) lines.push(`▶ 확인 기한: ${ymd_(r['만료일']).slice(5).replace('-', '월 ')}일까지`);
    lines.push('', '장면을 누르면 크게 볼 수 있고, 장면마다 의견을 남기실 수 있어요.',
      '진행할 시안을 정하시면 페이지 맨 아래 [의견 · 승인]에서 승인해 주세요. 휴대폰에서도 볼 수 있습니다.',
      `문의: ${[r['만든이'] || '맹그라미', c['대표전화'] || ''].filter(Boolean).join(' ')}`);
    return lines.join('\n');
  }
  function newKey_() {
    let k;
    do { k = crypto.randomBytes(8).toString('base64').replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 8); }
    while (k.length < 8 || rows_('시안링크').some((x) => String(x['키']).trim() === k));
    return k;
  }
  /** 차수 폴더 목록 (만들 때 고르기용) — 14_DESIGN_시안 이 없으면 만들어 둠 */
  function folders(pid) {
    const d = PRJF.dir(pid, 'proposal', true);
    const out = [];
    fs.readdirSync(d.dir, { withFileTypes: true }).filter((e) => e.isDirectory() && !hidden(e.name))
      .sort((a, b) => N(a.name).localeCompare(N(b.name), 'ko', { numeric: true })).forEach((e) => {
        const vs = [];
        try {
          fs.readdirSync(path.join(d.dir, e.name), { withFileTypes: true }).filter((x) => x.isDirectory() && !hidden(x.name)).forEach((x) => {
            let n = 0, mv = 0;
            try { const st = new Set(), sm = new Set();
              fs.readdirSync(path.join(d.dir, e.name, x.name)).forEach((f) => { const ext = path.extname(f).toLowerCase(), stem = N(f.slice(0, f.length - ext.length));
                if (hidden(f)) return; if (IMG.includes(ext) || MOV.includes(ext)) st.add(stem); if (MOV.includes(ext)) sm.add(stem); });
              n = st.size; mv = sm.size; } catch {}
            vs.push(Object.assign({ id: N(x.name), scenes: n, moving: mv }, label_(N(x.name))));
          });
        } catch {}
        vs.sort((a, b) => a.id.localeCompare(b.id, 'ko', { numeric: true }));
        out.push({ name: N(e.name), variants: vs, used: rows_('시안링크').filter((x) => Number(x['프로젝트ID']) === Number(pid) && N(x['폴더']) === N(e.name)).map((x) => String(x['키']).trim()) });
      });
    return { ok: true, base: d.folder, folders: out };
  }

  function admin(a, b, who) {
    if (a === 'proposal.list') {
      const pid = Number(b.projectId) || 0;
      return { ok: true, links: rows_('시안링크').filter((x) => !pid || Number(x['프로젝트ID']) === pid).map((x) => view(x, false)).reverse() };
    }
    if (a === 'proposal.folders') return folders(Number(b.projectId));
    const r = b.key ? row_(b.key) : null;
    if (b.key && !r && a !== 'proposal.save') return { ok: false, error: '시안 링크를 찾지 못했어요.' };
    if (a === 'proposal.get') return { ok: true, link: view(r, true) };
    if (a === 'proposal.message') return { ok: true, message: message(r) };
    if (a === 'proposal.save') {
      if (b.key && !r) return { ok: false, error: '시안 링크를 찾지 못했어요.' };
      const pid = b.projectId === undefined ? Number(r && r['프로젝트ID']) : Number(b.projectId);
      if (!(pid > 0) || !byId_('프로젝트', pid)) return { ok: false, error: '허브 프로젝트를 골라 주세요.' };
      if (b.until && !/^\d{4}-\d{2}-\d{2}$/.test(String(b.until))) return { ok: false, error: '만료일은 2026-12-31 형식이어야 해요.' };
      const set = { '프로젝트ID': pid, '제목': b.title === undefined ? undefined : clip(b.title, 100),
        '폴더': b.folder === undefined ? undefined : N(b.folder).trim(), '비밀번호': b.pw === undefined ? undefined : clip(b.pw, 40),
        '만료일': b.until === undefined ? undefined : String(b.until || ''), '활성': b.active === undefined ? undefined : !!b.active,
        '안내': b.note === undefined ? undefined : clip(b.note, 2000),
        '보일시안': b.show === undefined ? undefined : JSON.stringify((Array.isArray(b.show) ? b.show : []).map(N).filter(Boolean)) };
      const next = Object.assign({}, r || { '키': newKey_(), '폴더': '1차', '활성': true, '만든이': who.name || who.user, '등록일': nowStr_() });
      Object.keys(set).forEach((k) => { if (set[k] !== undefined) next[k] = set[k]; });
      if (!String(next['제목'] || '').trim()) next['제목'] = String((byId_('프로젝트', pid) || {})['이름'] || '시안');
      if (!N(next['폴더']).trim()) next['폴더'] = '1차';
      const d = link(next);                                              // 폴더·바로가기 먼저 (실패하면 저장 안 함)
      if (r) { patch_(r, next); }
      else { next['ID'] = nextId_('시안링크'); append_('시안링크', next); }
      const saved = row_(next['키']);
      return { ok: true, key: String(next['키']), link: PAGE + String(next['키']), folder: d.folder, created: !r, message: message(saved) };
    }
    if (a === 'proposal.delete') {
      const key = String(r['키']).trim();
      unlink(key);
      remove_(r);
      if (b.withData) ['시안코멘트', '시안승인'].forEach((n) => rows_(n).filter((x) => String(x['키']).trim() === key).forEach(remove_));
      return { ok: true };
    }
    if (a === 'proposal.relink') { const d = link(r); return { ok: true, folder: d.folder }; }
    if (a === 'proposal.comment.set') {
      const ids = (Array.isArray(b.ids) ? b.ids : [b.id]).map(Number).filter((x) => x > 0);
      let n = 0;
      rows_('시안코멘트').filter((x) => ids.includes(Number(x['ID'])) && (!r || String(x['키']).trim() === String(r['키']).trim())).forEach((x) => {
        patch_(x, { '처리': b.done === undefined ? undefined : (b.done ? '완료 ' + nowStr_().slice(5) : ''),
          '읽음': b.read === undefined ? undefined : !!b.read }); n++; });
      return { ok: true, updated: n };
    }
    if (a === 'proposal.comment.delete') {
      const x = rows_('시안코멘트').find((c) => Number(c['ID']) === Number(b.id));
      if (x) remove_(x);
      return { ok: true };
    }
    if (a === 'proposal.read') {
      const key = String(r['키']).trim();
      ['시안코멘트', '시안승인'].forEach((n) => rows_(n).filter((x) => String(x['키']).trim() === key && !isTrue_(x['읽음'])).forEach((x) => patch_(x, { '읽음': true })));
      return { ok: true };
    }
    if (a === 'proposal.unlock') {
      const cur = cur_(String(r['키']).trim());
      if (!cur) return { ok: true, already: true };
      patch_(cur, { '상태': '취소됨', '취소': `${nowStr_()} · ${who.name || who.user}`, '읽음': true });
      return { ok: true };
    }
    return { ok: false, error: 'unknown action' };
  }

  /** 허브 첫 화면용 (폴더는 훑지 않음) */
  function bundle() {
    return { links: rows_('시안링크').map((x) => view(x, false)) };
  }
  /** 프로젝트 방 '기록' — 링크 만듦 · 의견(하루 한 줄) · 승인 · 잠금 풀기 */
  function history(pid, add, byDay) {
    rows_('시안링크').filter((r) => Number(r['프로젝트ID']) === pid).forEach((r) => {
      const k = String(r['키']).trim(), t = String(r['제목'] || '');
      add(fmt_(r['등록일']), '시안', `시안 확인 '${t}' 만듦`, { who: String(r['만든이'] || '') });
      const cg = byDay(rows_('시안코멘트').filter((c) => String(c['키']).trim() === k), (c) => fmt_(c['시각']));
      Object.keys(cg).forEach((d) => { const l = cg[d];
        add(l.last, '시안', `'${t}' 의견 ${l.length}개`, { sub: [...new Set(l.map((c) => `${c['이름']}${c['소속'] ? ` (${c['소속']})` : ''}`))].join(', ') }); });
      rows_('시안승인').filter((c) => String(c['키']).trim() === k).forEach((c) => {
        const nm = `${c['이름']}${c['소속'] ? ` (${c['소속']})` : ''}`, lb = label_(N(c['시안'])).label;
        add(fmt_(c['시각']), '시안', `${nm} 님이 '${t}' ${lb} 승인`, { sub: String(c['메모'] || '').slice(0, 120) });
        if (String(c['상태']) === '취소됨' && c['취소']) add(String(c['취소']).slice(0, 16), '시안', `'${t}' ${lb} 승인 취소 (잠금 풀기)`, { who: String(c['취소']).split(' · ')[1] || '' });
      });
    });
  }
  return { pub, admin, bundle, history, scan, link, PAGE, BASE, WEB };
})();

/* ══════════════════════════════════════════ 구글 연락처 양방향 (1.32.0)
   회사 구글 계정(설정 '계산서이메일' — 보통 wlsdnr601@mgrm.kr) 연락처 ↔ 허브 연락처(사람)
   · 허브 → 구글: 전화·메일이 있는 사람을 '맹그라미 허브' 라벨로 넣고 고침 (허브에서 지우면 구글에서도 지움)
   · 구글 → 허브: 폰·구글에서 새로 넣거나 고친 연락처를 허브로 (같은 전화·이름이면 새로 만들지 않고 이어 붙임)
   · 둘 다 고쳤으면 구글(폰) 쪽이 이김 · 폰에서 지운 연락처는 허브에 남기고 다시 넣지 않음
   · 전화·메일이 여러 개면 첫 번째만 주고받고 나머지는 구글에 그대로 둠
   15분마다 + 허브에서 사람을 고친 뒤 10초 + 연락처 화면 '지금 동기화'. 구글 관리 콘솔 도메인 전체 위임에 contacts 범위가 있어야 함 */
const GCONTACTS = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/contacts';
  const API = process.env.PEOPLE_API || 'https://people.googleapis.com/v1/';
  const GROUP = process.env.GCONTACT_GROUP || '맹그라미 허브';
  const FIELDS = 'names,phoneNumbers,emailAddresses,organizations,biographies,metadata,memberships';
  const st = { on: false, last: '', error: '', pulled: 0, pushed: 0, busy: null, timer: null };
  const user_ = () => String(cfgGet_('계산서이메일') || COMPANY_DEFAULT['계산서이메일'] || '').trim();
  const N = (v) => String(v == null ? '' : v).normalize('NFC').trim();
  const digits = (v) => String(v || '').replace(/[^0-9]/g, '');
  const nk = (v) => N(v).replace(/\s+/g, '').toLowerCase();
  const hash = (o) => crypto.createHash('sha1').update(JSON.stringify([N(o.name), N(o.org), digits(o.phone), N(o.email).toLowerCase(), N(o.memo)])).digest('hex').slice(0, 16);
  const fromHub = (r) => ({ name: N(r['이름']), org: N(r['소속']), phone: N(r['전화']), email: N(r['메일']), memo: N(r['메모']) });
  function fromG(p) {
    const f = (a, k) => (Array.isArray(a) && a.length ? N(a[0][k]) : '');
    const nm = Array.isArray(p.names) && p.names.length ? N(p.names[0].unstructuredName || p.names[0].displayName
      || [p.names[0].familyName, p.names[0].givenName].filter(Boolean).join('')) : '';
    return { name: nm, org: f(p.organizations, 'name'), phone: f(p.phoneNumbers, 'value'), email: f(p.emailAddresses, 'value'), memo: f(p.biographies, 'value') };
  }
  const worth = (o) => o.name && (digits(o.phone).length >= 7 || o.email);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function g(method, p, body) {
    const t = await GCAL.tokenFor(SCOPE, user_());
    const res = await fetch(API + p, { method, headers: Object.assign({ Authorization: 'Bearer ' + t }, body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined });
    const j = await res.json().catch(() => ({}));
    if (res.status >= 300) { const e = new Error((j.error && j.error.message) || ('HTTP ' + res.status)); e.status = res.status; e.code = j.error && j.error.status; throw e; }
    return j;
  }
  let groupRn = '';
  async function group_() {
    if (groupRn) return groupRn;
    const j = await g('GET', 'contactGroups?pageSize=200');
    const hit = (j.contactGroups || []).find((x) => x.name === GROUP || x.formattedName === GROUP);
    groupRn = hit ? hit.resourceName : (await g('POST', 'contactGroups', { contactGroup: { name: GROUP } })).resourceName;
    return groupRn;
  }
  /** 첫 번째 칸만 바꾸고 나머지(두 번째 전화 등)는 그대로 */
  function merge_(gp, o) {
    const one = (arr, val, mk) => { const a = Array.isArray(arr) ? arr.slice() : []; if (!val) return a.slice(1); if (a.length) a[0] = Object.assign({}, a[0], mk(val)); else a.push(mk(val)); return a; };
    return { etag: gp.etag,
      names: [{ unstructuredName: o.name }],
      organizations: one(gp.organizations, o.org, (v) => ({ name: v })),
      phoneNumbers: one(gp.phoneNumbers, o.phone, (v) => ({ value: v })),
      emailAddresses: one(gp.emailAddresses, o.email, (v) => ({ value: v })),
      biographies: o.memo ? [{ value: o.memo, contentType: 'TEXT_PLAIN' }] : [] };
  }
  const maps = () => rows_('구글연락처');
  const save = (fn) => tx_(() => { fn(); return { ok: true }; });

  async function run(force) {
    if (!GCAL.ready() || !user_()) { st.on = false; st.error = '구글 연동(서비스 계정)이 없어요.'; return { ok: false, error: st.error }; }
    let pulled = 0, pushed = 0;
    try {
      const grp = await group_();
      /* ① 구글 → 허브 (바뀐 것만: syncToken) */
      let token = force === 'full' ? '' : String(cfgGet_('구글연락처토큰') || ''), page = '', next = '';
      const changed = [];
      for (let i = 0; i < 50; i++) {
        let j;
        try {
          j = await g('GET', `people/me/connections?pageSize=1000&personFields=${FIELDS}&requestSyncToken=true`
            + (token ? '&syncToken=' + encodeURIComponent(token) : '') + (page ? '&pageToken=' + encodeURIComponent(page) : ''));
        } catch (e) {
          if (token && (e.status === 410 || e.status === 400)) { token = ''; page = ''; changed.length = 0; continue; }   // 토큰 만료 → 처음부터
          throw e;
        }
        (j.connections || []).forEach((p) => changed.push(p));
        page = j.nextPageToken || ''; next = j.nextSyncToken || next;
        if (!page) break;
      }
      save(() => {
        const ppl = rows_('사람');
        for (const p of changed) {
          const rn = String(p.resourceName || '');
          let m = maps().find((x) => String(x['리소스']) === rn);
          if (p.metadata && p.metadata.deleted) { if (m) patch_(m, { '상태': '구글삭제', '시각': nowStr_() }); continue; }
          const o = fromG(p), gh = hash(o);
          if (m) {
            if (String(m['구글해시']) === gh) { patch_(m, { 'etag': p.etag || m['etag'] }); continue; }
            const r = byId_('사람', m['사람ID']);
            if (!r) continue;                                              // 허브에서 지운 사람 — 아래 ②에서 구글 것도 지움
            if (!o.name) continue;
            patch_(r, { '이름': o.name, '소속': o.org, '전화': o.phone, '메일': o.email, '메모': o.memo });
            patch_(m, { '해시': gh, '구글해시': gh, 'etag': p.etag || '', '상태': '', '시각': nowStr_() });
            pulled++;
            continue;
          }
          if (!worth(o)) continue;
          // 새 구글 연락처 → 허브. 같은 전화 · (이름+소속) 이 있으면 이어 붙임
          const mapped = new Set(maps().map((x) => Number(x['사람ID'])));
          let r = ppl.find((x) => !mapped.has(Number(x['ID'])) && digits(o.phone).length >= 7 && digits(x['전화']) === digits(o.phone))
            || ppl.find((x) => !mapped.has(Number(x['ID'])) && nk(x['이름']) === nk(o.name) && (!o.org || !N(x['소속']) || nk(x['소속']) === nk(o.org)));
          if (r) {
            const fill = {}; [['소속', o.org], ['전화', o.phone], ['메일', o.email], ['메모', o.memo]].forEach(([k, v]) => { if (v && !N(r[k])) fill[k] = v; });
            if (Object.keys(fill).length) patch_(r, fill);
          } else {
            const id = nextId_('사람');
            append_('사람', { 'ID': id, '이름': o.name, '소속': o.org, '전화': o.phone, '메일': o.email, '거래처ID': '', '인력ID': '', '메모': o.memo, '등록일': nowStr_() });
            r = byId_('사람', id); ppl.push(r);
          }
          const hh = hash(fromHub(r));
          append_('구글연락처', { '사람ID': Number(r['ID']), '리소스': rn, 'etag': p.etag || '', '해시': hh === gh ? gh : '', '구글해시': gh, '상태': '', '시각': nowStr_() });
          pulled++;
        }
        if (next) cfgSet_('구글연락처토큰', next);
      });
      /* ② 허브 → 구글 */
      const people = rows_('사람');
      const alive = new Set(people.map((r) => Number(r['ID'])));
      for (const m of maps().slice()) {                                  // 허브에서 지운 사람 → 구글에서도 지움
        if (alive.has(Number(m['사람ID'])) || m['상태'] === '구글삭제') continue;
        try { await g('DELETE', `${m['리소스']}:deleteContact`); } catch (e) { if (e.status !== 404) throw e; }
        save(() => remove_(m)); pushed++; await sleep(350);
      }
      for (const r of people) {
        const o = fromHub(r), h = hash(o);
        const m = maps().find((x) => Number(x['사람ID']) === Number(r['ID']));
        if (m && (m['상태'] === '구글삭제' || String(m['해시']) === h)) continue;
        if (!m && !worth(o)) continue;
        if (pushed >= 200) break;                                         // 한 번에 너무 많이 쓰지 않기 (다음 차례에 이어서)
        if (!m) {
          const p = await g('POST', `people:createContact?personFields=${FIELDS}`, Object.assign(merge_({}, o), { etag: undefined,
            memberships: [{ contactGroupMembership: { contactGroupResourceName: grp } }] }));
          save(() => append_('구글연락처', { '사람ID': Number(r['ID']), '리소스': p.resourceName, 'etag': p.etag || '', '해시': h, '구글해시': hash(fromG(p)), '상태': '', '시각': nowStr_() }));
        } else {
          let p;
          try {
            const cur = await g('GET', `${m['리소스']}?personFields=${FIELDS}`);
            p = await g('PATCH', `${m['리소스']}:updateContact?updatePersonFields=names,organizations,phoneNumbers,emailAddresses,biographies&personFields=${FIELDS}`, merge_(cur, o));
          } catch (e) {
            if (e.status !== 404) throw e;                                 // 구글에서 이미 없어짐 → 다시 만들지 않음 (폰에서 지운 것)
            save(() => patch_(m, { '상태': '구글삭제', '시각': nowStr_() })); continue;
          }
          save(() => patch_(m, { 'etag': p.etag || '', '해시': h, '구글해시': hash(fromG(p)), '시각': nowStr_() }));
        }
        pushed++; await sleep(350);
      }
      st.on = true; st.error = ''; st.last = nowStr_(); st.pulled = pulled; st.pushed = pushed;
      return { ok: true, pulled, pushed };
    } catch (e) {
      st.on = false; st.last = nowStr_();
      const t = String(e.code || '') + ' ' + e.message;
      st.error = /unauthorized_client|access_denied|invalid_grant|invalid_scope/i.test(t)
        ? "관리 콘솔 '도메인 전체 위임'에 연락처 권한(https://www.googleapis.com/auth/contacts)이 아직 없어요."
        : /has not been used|is disabled|SERVICE_DISABLED|accessNotConfigured/i.test(t) ? '구글 클라우드에서 People API 를 아직 켜지 않았어요.' : String(e.message || e);
      return { ok: false, error: st.error, pulled, pushed };
    }
  }
  function tick(force) {
    if (st.busy) return st.busy;
    st.busy = run(force).finally(() => { st.busy = null; });
    return st.busy;
  }
  /** 허브에서 사람을 고치면 10초 뒤 한 번 */
  function later() { clearTimeout(st.timer); st.timer = setTimeout(() => tick(false).catch(() => {}), 10e3); }
  const status = () => ({ on: st.on, last: st.last, error: st.error, pulled: st.pulled, pushed: st.pushed, account: user_(), group: GROUP,
    linked: maps().filter((m) => m['상태'] !== '구글삭제').length, busy: !!st.busy });
  setTimeout(() => tick(false).catch(() => {}), 90e3);
  setInterval(() => tick(false).catch(() => {}), 15 * 60e3);
  return { tick, later, status };
})();

const INBOX = (() => {
  const SUB = process.env.INBOX_SUB || '20_IN/28_INBOX_수신함';
  const MAX_FILE = Number(process.env.INBOX_MAX_GB || 200) * 1024 ** 3;   // 파일 하나 최대 (기본 200GB)
  const B62 = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const token_ = () => Array.from(crypto.randomBytes(20), (x) => B62[x % B62.length]).join('');
  const today_ = () => kst_().slice(0, 10);
  const N = (s) => String(s || '').normalize('NFC');
  const fmtB = (n) => n >= 1e12 ? (n / 1e12).toFixed(2) + ' TB' : n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : n >= 1e3 ? (n / 1e3).toFixed(0) + ' KB' : n + ' B';
  const seg_ = (s) => N(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 120);
  const SKIP = /^(\.DS_Store|Thumbs\.db|desktop\.ini|\._.*)$/i;

  function state_(r) {
    if (r['닫음']) return 'closed';
    const exp = String(r['만료'] || '');
    if (exp && today_() > exp) return 'expired';
    return 'open';
  }
  const byToken_ = (t) => /^[A-Za-z0-9]{12,32}$/.test(String(t || '')) ? rows_('업로드링크').find((r) => String(r['토큰']) === String(t)) : null;
  function out_(r) {
    return { id: Number(r.ID), token: String(r['토큰']), projectId: Number(r['프로젝트ID']), personId: Number(r['사람ID']) || 0,
      to: String(r['받는사람'] || ''), org: String(r['소속'] || ''), pw: String(r['비밀번호'] || ''), exp: String(r['만료'] || ''),
      by: String(r['만든이'] || ''), at: fmt_(r['만든시각']), count: Number(r['올린수']) || 0, bytes: Number(r['올린용량']) || 0,
      last: fmt_(r['마지막업로드']), state: state_(r) };
  }
  /** 프로젝트 의뢰 폴더의 수신함 (없으면 만듦) */
  function inboxDir_(pid) {
    const p = byId_('프로젝트', pid);
    if (!p) throw new Error('프로젝트를 찾지 못했어요.');
    const rel = N(p['폴더']);
    if (!/^\d{4}\/[^/]+$/.test(rel)) throw new Error('이 프로젝트에 NAS 의뢰 폴더가 연결되지 않았어요. 프로젝트 방에서 폴더를 먼저 연결해 주세요.');
    FOLDER.check(rel);
    const [yy, nm] = rel.split('/');
    const yearDir = path.join(FOLDER.ROOT, yy);
    const hit = fs.readdirSync(yearDir).find((n) => N(n) === nm) || nm;
    const dir = path.join(yearDir, hit, ...SUB.split('/'));
    fs.mkdirSync(dir, { recursive: true });
    try { fs.chmodSync(dir, 0o777); } catch {}
    return { dir, label: `${rel}/${SUB}` };
  }
  /** 링크 확인 (공개 요청마다) — 비밀번호는 5번 틀리면 15분 잠금 */
  function gate_(b) {
    const r = byToken_(b.t);
    if (!r) return { err: { ok: false, error: 'none' } };
    const st = state_(r);
    if (st !== 'open') return { err: { ok: false, error: st } };
    const pw = String(r['비밀번호'] || '');
    if (pw) {
      const k = 'up:' + r['토큰'];
      if (lockedFor_(k)) return { err: { ok: false, needPw: true, error: '비밀번호를 여러 번 틀렸어요. 15분 뒤 다시 해 주세요.' } };
      if (!b.pw) return { err: { ok: false, needPw: true } };
      if (String(b.pw).trim() !== pw) { failed_(k); return { err: { ok: false, needPw: true, error: '비밀번호가 맞지 않아요.' } }; }
    }
    return { r };
  }
  /** 안내 문자 — 링크를 만들 때 같이 돌려줌 */
  function message_(r, origin) {
    const p = byId_('프로젝트', r['프로젝트ID']) || {};
    const c = companyInfo_();
    const url = `${origin || HUB_ORIGIN}/up/${r['토큰']}`;
    const lines = [`[맹그라미] 자료 전달 안내`, `안녕하세요${r['받는사람'] ? `, ${r['받는사람']} 님` : ''}. 주식회사 맹그라미입니다.`,
      `'${p['이름'] || ''}' 작업에 필요한 자료를 아래 링크로 보내주세요.`, '',
      `▶ 업로드 주소: ${url}`];
    if (r['비밀번호']) lines.push(`▶ 비밀번호: ${r['비밀번호']}`);
    if (r['만료']) lines.push(`▶ 이용 기한: ${String(r['만료']).slice(5).replace('-', '월 ')}일까지`);
    lines.push('', '파일이나 폴더를 끌어다 놓으면 올라가요. 촬영 원본처럼 큰 영상은 따로 연락 주시면 전달 방법을 안내해 드릴게요.',
      `문의: ${r['만든이'] || '맹그라미'} ${c['대표전화'] || ''}`.trim());
    return lines.join('\n');
  }

  function pub(a, b) {
    const g = gate_(b);
    if (g.err) return g.err;
    const r = g.r;
    if (a === 'upload.open') {
      try { inboxDir_(r['프로젝트ID']); } catch (e) { return { ok: false, error: 'folder', detail: String(e.message) }; }
      const p = byId_('프로젝트', r['프로젝트ID']) || {};
      const c = companyInfo_();
      return { ok: true, project: String(p['이름'] || ''), to: String(r['받는사람'] || ''), name: String(r['받는사람'] || ''),
        org: String(r['소속'] || ''), exp: String(r['만료'] || ''), contact: `${r['만든이'] || '맹그라미'} ${c['대표전화'] || ''}`.trim(),
        maxFile: MAX_FILE };
    }
    if (a === 'upload.done') {
      const files = (Array.isArray(b.files) ? b.files : []).slice(0, 5000);
      const bytes = files.reduce((s, f) => s + (Number(f.size) || 0), 0);
      const who = String(b.name || r['받는사람'] || '').trim().slice(0, 40), org = String(b.org || '').trim().slice(0, 40);
      const folder = String(files.find((f) => f.saved) ? String(files.find((f) => f.saved).saved).split('/')[0] : '');
      tx_(() => {
        append_('업로드기록', { 'ID': nextId_('업로드기록'), '링크ID': Number(r.ID), '프로젝트ID': Number(r['프로젝트ID']), '시각': nowStr_(),
          '보낸사람': who, '소속': org, '파일수': files.length, '용량': bytes, '폴더': folder, '메모': String(b.memo || '').slice(0, 1000), '읽음': false });
        patch_(r, { '올린수': (Number(r['올린수']) || 0) + files.length, '올린용량': (Number(r['올린용량']) || 0) + bytes, '마지막업로드': nowStr_() });
        hist_(r['프로젝트ID'], { name: who || '외부' }, '자료',
          `자료 받음 · ${who}${org ? ` (${org})` : ''} · ${files.length}개 ${fmtB(bytes)} → ${SUB.split('/').pop()}/${folder}${b.memo ? ` · "${String(b.memo).slice(0, 80)}"` : ''}`);
      });
      return { ok: true };
    }
    return { ok: false, error: 'unknown action' };
  }

  /** HTTP /inbox/up?t=&pw=&op=start|chunk|status|finish|cancel
      start : name, rel, size, who  → id (같은 사람·경로·크기면 같은 id — 서버를 다시 켜도, 페이지를 새로 열어도 이어 올라감)
      chunk : id, offset (본문 = 조각, 100MB 미만) */
  async function http(req, res, url) {
    const q = Object.fromEntries(url.searchParams);
    const j = (code, o) => send(res, code, o);
    const g = gate_(q);
    if (g.err) return j(200, g.err);
    const r = g.r, op = q.op;
    let box;
    try { box = inboxDir_(r['프로젝트ID']); } catch (e) { return j(200, { ok: false, error: String(e.message) }); }
    const who = seg_(q.who || r['받는사람'] || '보낸분').slice(0, 30) || '보낸분';
    const sess = path.join(box.dir, `${today_().slice(2).replace(/-/g, '')}_${who}`);
    if (op === 'start') {
      const size = Number(q.size);
      if (!(size > 0)) return j(200, { ok: false, error: '빈 파일은 올릴 수 없어요.' });
      if (size > MAX_FILE) return j(200, { ok: false, error: `파일 하나가 ${fmtB(MAX_FILE)}보다 커요. 담당자에게 연락 주세요.` });
      const parts = String(q.rel || q.name || '').split('/').map(seg_).filter(Boolean).slice(-6);
      if (!parts.length || SKIP.test(parts[parts.length - 1])) return j(200, { ok: false, error: '파일 이름을 알 수 없어요.' });
      const id = crypto.createHash('sha256').update([r['토큰'], who, parts.join('/'), size].join('|')).digest('hex').slice(0, 24);
      fs.mkdirSync(sess, { recursive: true });
      try { fs.chmodSync(sess, 0o777); } catch {}
      const part = path.join(sess, `.up_${id}.part`);
      let have = 0;
      try { have = fs.statSync(part).size; } catch { fs.writeFileSync(part, ''); }
      fs.writeFileSync(part + '.json', JSON.stringify({ rel: parts.join('/'), size }));
      return j(200, { ok: true, id, have: Math.min(have, size) });
    }
    if (!/^[a-f0-9]{24}$/.test(String(q.id || ''))) return j(200, { ok: false, error: 'id' });
    const part = path.join(sess, `.up_${q.id}.part`);
    let meta;
    try { meta = JSON.parse(fs.readFileSync(part + '.json', 'utf8')); } catch { return j(200, { ok: false, error: '올리기가 끊겼어요. 다시 보내기를 눌러 주세요.', restart: true }); }
    if (op === 'status') return j(200, { ok: true, have: fs.statSync(part).size });
    if (op === 'cancel') { try { fs.unlinkSync(part); fs.unlinkSync(part + '.json'); } catch {} return j(200, { ok: true }); }
    if (op === 'chunk') {
      const offset = Number(q.offset || 0);
      const have = fs.statSync(part).size;
      if (offset > have) return j(200, { ok: false, error: 'offset', have });
      if (offset < have) fs.truncateSync(part, offset);
      try {
        await new Promise((resolve, reject) => {
          const ws = fs.createWriteStream(part, { flags: 'a' });
          let n = 0;
          req.on('data', (c) => { n += c.length; if (n > 100 * 1024 * 1024 || offset + n > meta.size) { req.destroy(); reject(new Error('조각이 너무 커요')); } });
          req.pipe(ws); ws.on('finish', resolve); ws.on('error', reject); req.on('error', reject);
        });
      } catch (e) { return j(200, { ok: false, error: String(e.message), have: fs.statSync(part).size }); }
      return j(200, { ok: true, have: fs.statSync(part).size });
    }
    if (op === 'finish') {
      const have = fs.statSync(part).size;
      if (have !== meta.size) return j(200, { ok: false, error: `크기가 맞지 않아요 (${have} / ${meta.size})`, have });
      const segs = meta.rel.split('/');
      const dir = path.join(sess, ...segs.slice(0, -1));
      if (!path.resolve(dir).startsWith(path.resolve(box.dir) + path.sep)) return j(200, { ok: false, error: '잘못된 경로예요.' });
      fs.mkdirSync(dir, { recursive: true });
      let name = segs[segs.length - 1];
      const ext = path.extname(name), base = name.slice(0, name.length - ext.length);
      for (let i = 2; fs.existsSync(path.join(dir, name)); i++) name = `${base}_${i}${ext}`;
      fs.renameSync(part, path.join(dir, name));
      try { fs.unlinkSync(part + '.json'); fs.chmodSync(path.join(dir, name), 0o666); } catch {}
      const saved = path.relative(box.dir, path.join(dir, name)).split(path.sep).join('/');
      console.log(`[수신함] ${who} → ${box.label}/${saved} (${fmtB(have)})`);
      return j(200, { ok: true, path: saved, size: have });
    }
    return j(400, { ok: false, error: 'op' });
  }

  /** 하루 넘게 손대지 않은 반쪽 파일(.part) 정리 — 7일 */
  function sweep() {
    for (const r of rows_('업로드링크')) {
      let dir; try { dir = inboxDir_(r['프로젝트ID']).dir; } catch { continue; }
      try {
        for (const s of fs.readdirSync(dir)) {
          const sd = path.join(dir, s);
          if (!fs.statSync(sd).isDirectory()) continue;
          for (const f of fs.readdirSync(sd)) if (/^\.up_[a-f0-9]{24}\.part(\.json)?$/.test(f)) {
            const fp = path.join(sd, f); if (Date.now() - fs.statSync(fp).mtimeMs > 7 * 864e5) fs.unlinkSync(fp);
          }
        }
      } catch {}
    }
  }

  function admin(a, b, who) {
    if (a === 'upload.links') {
      const recs = rows_('업로드기록');
      return { ok: true, links: rows_('업로드링크').filter((r) => !b.projectId || Number(r['프로젝트ID']) === Number(b.projectId)).map(out_),
        records: recs.filter((r) => !b.projectId || Number(r['프로젝트ID']) === Number(b.projectId)).slice(-200).reverse()
          .map((r) => ({ id: Number(r.ID), linkId: Number(r['링크ID']), projectId: Number(r['프로젝트ID']), at: fmt_(r['시각']),
            name: String(r['보낸사람'] || ''), org: String(r['소속'] || ''), count: Number(r['파일수']) || 0, bytes: Number(r['용량']) || 0,
            folder: String(r['폴더'] || ''), memo: String(r['메모'] || ''), read: isTrue_(r['읽음']) })) };
    }
    if (a === 'upload.link') {
      const p = byId_('프로젝트', b.projectId);
      if (!p) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
      inboxDir_(b.projectId);   // 폴더가 연결 안 돼 있으면 여기서 막음
      const person = b.personId ? byId_('사람', b.personId) : null;
      const days = Math.min(Math.max(Number(b.days) || 7, 1), 365);
      const exp = kst_(Date.now() + days * 864e5).slice(0, 10);
      const pw = b.pw ? String(Math.floor(1000 + Math.random() * 9000)) : '';
      // 같은 사람·프로젝트의 열린 링크가 있으면 기한만 늘려 다시 씀 (안내 문자를 또 보내도 같은 주소)
      let r = rows_('업로드링크').find((x) => Number(x['프로젝트ID']) === Number(b.projectId) && person && Number(x['사람ID']) === Number(person.ID) && state_(x) === 'open');
      if (r) patch_(r, { '만료': exp > String(r['만료']) ? exp : r['만료'], '비밀번호': b.pw ? (r['비밀번호'] || pw) : '' });
      else {
        const id = nextId_('업로드링크');
        append_('업로드링크', { 'ID': id, '토큰': token_(), '프로젝트ID': Number(b.projectId), '사람ID': person ? Number(person.ID) : '',
          '받는사람': person ? String(person['이름'] || '') : String(b.to || '').slice(0, 40), '소속': person ? String(person['소속'] || '') : String(b.org || '').slice(0, 40),
          '비밀번호': pw, '만료': exp, '만든이': who.name || who.user, '만든시각': nowStr_(), '닫음': '', '올린수': 0, '올린용량': 0, '마지막업로드': '' });
        r = byId_('업로드링크', id);
        hist_(b.projectId, who, '자료', `업로드 링크 · ${r['받는사람'] || '이름 없음'} (${exp}까지)`);
      }
      return { ok: true, link: out_(r), url: `${HUB_ORIGIN}/up/${r['토큰']}`, message: message_(r) };
    }
    if (a === 'upload.message') {
      const r = byId_('업로드링크', b.id); if (!r) return { ok: false, error: '링크를 찾지 못했어요.' };
      return { ok: true, message: message_(r), url: `${HUB_ORIGIN}/up/${r['토큰']}` };
    }
    if (a === 'upload.close') {
      const r = byId_('업로드링크', b.id); if (!r) return { ok: true };
      patch_(r, { '닫음': nowStr_() });
      hist_(r['프로젝트ID'], who, '자료', `업로드 링크 닫음 · ${r['받는사람'] || ''}`);
      return { ok: true };
    }
    if (a === 'upload.read') {
      rows_('업로드기록').filter((r) => (b.id ? Number(r.ID) === Number(b.id) : Number(r['프로젝트ID']) === Number(b.projectId)) && !isTrue_(r['읽음']))
        .forEach((r) => patch_(r, { '읽음': true }));
      return { ok: true };
    }
    return { ok: false, error: 'unknown action' };
  }
  return { pub, http, admin, sweep, SUB };
})();
setInterval(() => { try { INBOX.sweep(); } catch {} }, 6 * 3600e3);

const NASF = (() => {
  const ROOT = path.resolve(process.env.NAS_ROOT || '/share');
  const SMB_FILES = String(process.env.SMB_CONF || '/qnap/config/smb.conf,/etc/config/smb.conf').split(',').map((s) => s.trim()).filter(Boolean);
  const HIDE = ['HubData', 'Container'].concat(String(process.env.NAS_HIDE || '').split(',').map((s) => s.trim()).filter(Boolean))
    .map((s) => s.normalize('NFC').toLowerCase());
  const TRASH = '_to_delete', RECYCLE = '@Recycle';
  const N = (s) => String(s).normalize('NFC');
  const SYS_NAMES = ['#recycle', '#snapshot', 'lost+found', '.ds_store', 'thumbs.db', 'desktop.ini', '.streams', '.qpkg', '.@__thumb',
    '@recycle', '@recently-snapshot', '@transcode', '@thumbnail', '.@__qini', '.@upload_cache', '.@sharelink', '.spotlight-v100', '.fseventsd', '.trashes'];
  const sys = (n) => { const l = N(n).toLowerCase(); return l.startsWith('@') || l.startsWith('.@') || SYS_NAMES.includes(l) || /^cachedev\d/.test(l); };
  const hiddenShare = (n) => HIDE.includes(N(n).toLowerCase()) || sys(n) || N(n).endsWith('$');
  const TEXT_EXT = ['.txt', '.md', '.csv', '.tsv', '.json', '.xml', '.html', '.htm', '.css', '.js', '.srt', '.vtt', '.ass', '.edl', '.ale',
    '.fcpxml', '.xmp', '.cdl', '.ccc', '.cc', '.cube', '.log', '.mhl', '.yml', '.yaml', '.ini', '.conf', '.sh', '.py', '.drx', '.otio', '.sfv', '.md5', '.sha1', '.sha256', '.rtf', '.tex'];
  const IMG = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp' };
  const MAX_TEXT_OUT = 200 * 1024, MAX_IMG = 4 * 1024 * 1024, MAX_WRITE = 5 * 1024 * 1024;

  /* ── 공유 폴더 목록: smb.conf 의 [이름] / path = … 를 읽고, 없으면 /share 를 훑습니다 */
  let cache = { at: 0, list: [] };
  function shares_() {
    if (Date.now() - cache.at < 60e3) return cache.list;
    const out = new Map();
    for (const f of SMB_FILES) {
      let txt; try { txt = fs.readFileSync(f, 'utf8'); } catch { continue; }
      let cur = null;
      txt.split(/\r?\n/).forEach((line) => {
        const sec = line.match(/^\s*\[(.+)\]\s*$/);
        if (sec) { cur = sec[1].trim(); return; }
        const pm = line.match(/^\s*path\s*=\s*(.+?)\s*$/i);
        if (cur && pm && !['global', 'printers', 'print$'].includes(cur.toLowerCase())) out.set(N(cur), pm[1]);
      });
      if (out.size) break;
    }
    const list = [];
    const add = (name, p) => {
      if (hiddenShare(name) || list.some((x) => x.name === name)) return;
      // 컨테이너 안에서는 /share/이름 이 /share/CACHEDEV1_DATA/이름 을 가리키는 바로가기라 /share/이름 으로 찾습니다
      const cands = [path.join(ROOT, name), p ? path.resolve(p) : null].filter(Boolean);
      for (const c of cands) {
        try { if (fs.statSync(c).isDirectory()) { list.push({ name, dir: fs.realpathSync(c) }); return; } } catch {}
      }
    };
    out.forEach((p, name) => add(name, p));
    if (!list.length) {
      try { fs.readdirSync(ROOT).forEach((n) => add(N(n), null)); } catch {}
    }
    list.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    cache = { at: Date.now(), list };
    return list;
  }
  function ready() { return shares_().length > 0; }

  /** 맥에서 만든 이름(NFD)도 찾아서 실제 이름으로 */
  function real_(dir, name) {
    const p = path.join(dir, name);
    if (fs.existsSync(p)) return p;
    try { const hit = fs.readdirSync(dir).find((n) => N(n) === N(name)); if (hit) return path.join(dir, hit); } catch {}
    return null;
  }
  /** "공유폴더/a/b" → { share, base, abs, rel, exists } */
  function resolve_(vp, opt) {
    const raw = N(String(vp == null ? '' : vp)).replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').replace(/^share\//i, '');
    if (!raw) return { root: true };
    const segs = raw.split('/').filter((s) => s !== '' && s !== '.');
    if (segs.some((s) => s === '..' || /[\u0000]/.test(s))) throw new Error('경로에 .. 은 쓸 수 없어요.');
    const shs = shares_();
    const want = segs[0];
    const sh = shs.find((s) => s.name === want) || shs.find((s) => s.name.toLowerCase() === want.toLowerCase());
    if (!sh) {
      if (hiddenShare(want)) throw new Error(`'${want}' 은(는) 허브 보안상 Claude가 열 수 없는 폴더예요.`);
      throw new Error(`'${want}' 공유 폴더가 없어요. 경로를 비우고 nas_list 로 공유 폴더 목록을 확인해 주세요.`);
    }
    let cur = sh.dir; const relSegs = [];
    let missing = false, lastReal = sh.dir;
    for (const s of segs.slice(1)) {
      if (sys(s) && !(opt && opt.allowSys)) throw new Error(`'${s}' 은(는) QNAP 시스템 폴더라 열 수 없어요.`);
      const hit = missing ? null : real_(cur, s);
      if (hit) { cur = hit; lastReal = hit; relSegs.push(N(path.basename(hit))); }
      else { missing = true; cur = path.join(cur, s); relSegs.push(s); }
    }
    const abs = path.resolve(cur);
    if (abs !== sh.dir && !abs.startsWith(sh.dir + path.sep)) throw new Error('공유 폴더 밖으로 나갈 수 없어요.');
    // 실제로 있는 가장 깊은 곳을 바로가기까지 풀어서 확인 (없는 경로를 만들 때도 바로가기를 타고 밖으로 못 나가게)
    let rp; try { rp = fs.realpathSync(lastReal); } catch { rp = null; }
    if (!rp || (rp !== sh.dir && !rp.startsWith(sh.dir + path.sep))) throw new Error('바로가기가 공유 폴더 밖을 가리켜서 열 수 없어요.');
    return { share: sh.name, base: sh.dir, abs, rel: relSegs.join('/'), vp: [sh.name].concat(relSegs).join('/'), exists: !missing && fs.existsSync(abs) };
  }
  const vpOf = (r, name) => r.vp + (name ? '/' + N(name) : '');
  const kt = (ms) => kst_(ms).slice(0, 16).replace('T', ' ');
  function entry_(abs, vp) {
    let st; try { st = fs.lstatSync(abs); } catch { return null; }
    const link = st.isSymbolicLink();
    if (link) { try { st = fs.statSync(abs); } catch { return { path: vp, name: path.basename(vp), type: 'link', broken: true }; } }
    return { path: vp, name: N(path.basename(abs)), type: st.isDirectory() ? 'dir' : 'file', size: st.isDirectory() ? undefined : st.size,
      modified: kt(st.mtimeMs), link: link || undefined };
  }
  const need = (r) => { if (r.root) throw new Error('공유 폴더 이름부터 적어 주세요.'); };
  function mustExist(r) { need(r); if (!r.exists) throw new Error(`없는 경로예요: ${r.vp}`); }
  const fmtB = (n) => n >= 1e12 ? (n / 1e12).toFixed(2) + ' TB' : n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : n >= 1e3 ? (n / 1e3).toFixed(0) + ' KB' : n + ' B';
  function df_(dir) {
    try { const s = fs.statfsSync(dir); return { free: fmtB(s.bavail * s.bsize), total: fmtB(s.blocks * s.bsize), freeBytes: s.bavail * s.bsize }; }
    catch { return {}; }
  }
  const skipName = (n, hidden) => sys(n) || (!hidden && N(n).startsWith('.'));

  /* ── 기록 */
  function log(who, act, p, to, ok, note) {
    try { append_('NAS기록', [nowStr_(), String(who.name || who.user || ''), act, p || '', to || '', ok ? 'OK' : '실패', String(note || '').slice(0, 300)]); } catch {}
  }

  /* ── 보기 */
  function list(b) {
    const r = resolve_(b.path);
    if (r.root) {
      const shs = shares_();
      const vols = new Map();
      return { ok: true, path: '', shares: shs.map((s) => {
        let d = vols.get(s.dir.split(path.sep).slice(0, 3).join(path.sep));
        if (!d) { d = df_(s.dir); vols.set(s.dir.split(path.sep).slice(0, 3).join(path.sep), d); }
        return { path: s.name, name: s.name, type: 'share', free: d.free, total: d.total };
      }), hidden: '보안상 HubData·Container·시스템 폴더는 목록에 없어요.' };
    }
    mustExist(r);
    if (!fs.statSync(r.abs).isDirectory()) return { ok: true, path: r.vp, entry: entry_(r.abs, r.vp) };
    const depth = Math.min(Math.max(Number(b.depth) || 1, 1), 4);
    const limit = Math.min(Math.max(Number(b.limit) || 500, 1), 2000);
    const items = []; let truncated = false;
    (function walk(dir, vp, d) {
      let names; try { names = fs.readdirSync(dir); } catch { return; }
      const ents = names.filter((n) => !skipName(n, b.hidden)).map((n) => entry_(path.join(dir, n), vp + '/' + N(n))).filter(Boolean)
        .sort((x, y) => (x.type === 'dir' ? 0 : 1) - (y.type === 'dir' ? 0 : 1) || x.name.localeCompare(y.name, 'ko', { numeric: true }));
      for (const e of ents) {
        if (items.length >= limit) { truncated = true; return; }
        e.depth = d; items.push(e);
        if (e.type === 'dir' && d < depth && !e.link) walk(path.join(dir, e.name), e.path, d + 1);
      }
    })(r.abs, r.vp, 1);
    return { ok: true, path: r.vp, count: items.length, truncated, items };
  }

  function find(b) {
    const r = resolve_(b.path);
    const roots = r.root ? shares_().map((s) => ({ abs: s.dir, vp: s.name })) : (mustExist(r), [{ abs: r.abs, vp: r.vp }]);
    const q = N(String(b.name || '')).toLowerCase().trim();
    const re = q.includes('*') || q.includes('?')
      ? new RegExp('^' + q.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$') : null;
    const exts = (Array.isArray(b.ext) ? b.ext : (b.ext ? String(b.ext).split(',') : [])).map((e) => '.' + String(e).trim().replace(/^\./, '').toLowerCase()).filter((e) => e.length > 1);
    const since = /^\d{4}-\d{2}-\d{2}$/.test(String(b.since || '')) ? new Date(b.since + 'T00:00:00+09:00').getTime() : 0;
    const type = ['file', 'dir'].includes(b.type) ? b.type : '';
    const limit = Math.min(Math.max(Number(b.limit) || 200, 1), 1000);
    const maxDepth = Math.min(Math.max(Number(b.depth) || 12, 1), 30);
    const t0 = Date.now(), BUDGET = 15000;
    const hits = []; let seen = 0, stopped = '';
    const queue = roots.map((x) => ({ abs: x.abs, vp: x.vp, d: 0 }));
    while (queue.length) {
      if (Date.now() - t0 > BUDGET) { stopped = 'time'; break; }
      const cur = queue.shift();
      let ents; try { ents = fs.readdirSync(cur.abs, { withFileTypes: true }); } catch { continue; }
      for (const e of ents) {
        if (skipName(e.name, b.hidden) || (r.root && cur.d === 0 && N(e.name) === TRASH && !b.trash)) continue;
        if (N(e.name) === TRASH && !b.trash) continue;
        seen++;
        const nm = N(e.name), low = nm.toLowerCase(), vp = cur.vp + '/' + nm, abs = path.join(cur.abs, e.name);
        const isDir = e.isDirectory();
        let ok = !q || (re ? re.test(low) : low.includes(q));
        if (ok && exts.length) ok = !isDir && exts.includes(path.extname(low));
        if (ok && type) ok = type === (isDir ? 'dir' : 'file');
        if (ok && since) { try { ok = fs.statSync(abs).mtimeMs >= since; } catch { ok = false; } }
        if (ok) { const en = entry_(abs, vp); if (en) hits.push(en); if (hits.length >= limit) { stopped = 'limit'; break; } }
        if (isDir && cur.d + 1 < maxDepth) queue.push({ abs, vp, d: cur.d + 1 });
      }
      if (stopped === 'limit') break;
    }
    return { ok: true, path: r.root ? '(전체)' : r.vp, count: hits.length, scanned: seen, stopped: stopped || undefined,
      note: stopped === 'time' ? '15초 안에 다 못 훑었어요. path 를 좁혀서 다시 찾아 주세요.' : undefined, items: hits };
  }

  function du_(abs, budget) {
    const t0 = Date.now(); let files = 0, dirs = 0, bytes = 0, partial = false;
    const stack = [abs];
    while (stack.length) {
      if (Date.now() - t0 > budget) { partial = true; break; }
      const d = stack.pop();
      let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { continue; }
      for (const e of ents) {
        if (sys(e.name)) continue;
        const p = path.join(d, e.name);
        if (e.isDirectory()) { dirs++; stack.push(p); }
        else if (e.isFile()) { files++; try { bytes += fs.statSync(p).size; } catch {} }
      }
    }
    return { files, dirs, bytes, size: fmtB(bytes), partial };
  }
  function info(b) {
    const r = resolve_(b.path); mustExist(r);
    const e = entry_(r.abs, r.vp);
    const st = fs.statSync(r.abs);
    const out = { ok: true, path: r.vp, share: r.share, type: e.type, size: e.size, sizeText: e.size != null ? fmtB(e.size) : undefined,
      modified: e.modified, created: kt(st.birthtimeMs || st.ctimeMs), disk: df_(r.abs) };
    if (e.type === 'dir' && b.total !== false) { out.total = du_(r.abs, 15000); if (out.total.partial) out.note = '폴더가 커서 15초 동안 센 값이에요 (일부).'; }
    return out;
  }

  function decode_(buf) {
    try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(buf), enc: 'utf-8' }; }
    catch { try { return { text: new TextDecoder('euc-kr').decode(buf), enc: 'euc-kr' }; } catch { return { text: buf.toString('latin1'), enc: 'latin1' }; } }
  }
  function read(b) {
    const r = resolve_(b.path); mustExist(r);
    const st = fs.statSync(r.abs);
    if (st.isDirectory()) return { ok: false, error: '폴더예요. nas_list 로 보세요.' };
    const ext = path.extname(r.abs).toLowerCase();
    if (IMG[ext]) {
      if (st.size > MAX_IMG) return { ok: false, error: `사진이 커요 (${fmtB(st.size)}). nas_download_link 로 작업 공간에 가져와서 줄여 보세요.` };
      return { ok: true, path: r.vp, size: st.size, image: { mime: IMG[ext], data: fs.readFileSync(r.abs).toString('base64') } };
    }
    const fd = fs.openSync(r.abs, 'r');
    try {
      const head = Buffer.alloc(Math.min(8192, st.size)); fs.readSync(fd, head, 0, head.length, 0);
      const binary = !TEXT_EXT.includes(ext) && head.includes(0);
      if (binary) return { ok: false, path: r.vp, size: st.size, sizeText: fmtB(st.size),
        error: '글자 파일이 아니라서 바로 읽을 수 없어요 (PDF·워드·엑셀·영상 등). nas_download_link 로 작업 공간에 가져와서 열어 주세요.' };
      const offset = Math.max(Number(b.offset) || 0, 0);
      const len = Math.max(0, Math.min(st.size - offset, MAX_TEXT_OUT));
      const buf = Buffer.alloc(len); fs.readSync(fd, buf, 0, len, offset);
      const d = decode_(buf);
      return { ok: true, path: r.vp, size: st.size, encoding: d.enc, offset, next: offset + len < st.size ? offset + len : undefined,
        truncated: offset + len < st.size, text: d.text };
    } finally { fs.closeSync(fd); }
  }

  /* ── 만들기·저장 */
  function mkdirp_(abs, base) {
    const parts = path.relative(base, abs).split(path.sep).filter(Boolean);
    let cur = base;
    for (const p of parts) {
      cur = real_(cur, p) || path.join(cur, p);
      if (!fs.existsSync(cur)) { fs.mkdirSync(cur); try { fs.chmodSync(cur, 0o777); } catch {} }
      else if (!fs.statSync(cur).isDirectory()) throw new Error('같은 이름의 파일이 있어서 폴더를 만들 수 없어요: ' + p);
    }
    return cur;
  }
  function mkdir(b, who) {
    const r = resolve_(b.path); need(r);
    if (!r.rel) throw new Error('공유 폴더 자체는 만들 수 없어요 (QNAP 제어판에서 만들어 주세요).');
    if (r.exists) {
      if (!fs.statSync(r.abs).isDirectory()) throw new Error('같은 이름의 파일이 있어요: ' + r.vp);
      return { ok: true, path: r.vp, created: false };
    }
    mkdirp_(r.abs, r.base); log(who, '폴더 만들기', r.vp, '', true);
    return { ok: true, path: r.vp, created: true };
  }
  function freeName_(dir, name) {
    if (!real_(dir, name)) return name;
    const ext = path.extname(name), base = name.slice(0, name.length - ext.length);
    for (let i = 2; i < 1000; i++) { const n = `${base}_${i}${ext}`; if (!real_(dir, n)) return n; }
    throw new Error('비슷한 이름이 너무 많아요.');
  }
  const okName = (n) => { const s = N(n); if (!s || /[\\/:*?"<>|\u0000-\u001f]/.test(s) || s === '.' || s === '..' || sys(s)) throw new Error('파일 이름에 쓸 수 없는 글자가 있어요: ' + n); return s; };
  function write(b, who) {
    const r = resolve_(b.path); need(r);
    if (!r.rel) throw new Error('파일 경로를 적어 주세요 (공유폴더/폴더/파일이름).');
    okName(path.basename(r.abs));
    const text = String(b.text == null ? '' : b.text);
    const buf = Buffer.from(text, 'utf8');
    if (buf.length > MAX_WRITE) throw new Error('5MB 보다 큰 파일은 nas_upload_link 로 올려 주세요.');
    const dir = mkdirp_(path.dirname(r.abs), r.base);
    let name = N(path.basename(r.abs)), trashed;
    const existing = real_(dir, name);
    if (existing) {
      if (fs.statSync(existing).isDirectory()) throw new Error('같은 이름의 폴더가 있어요.');
      if (b.overwrite) trashed = trash({ path: vpOf({ vp: r.vp.split('/').slice(0, -1).join('/') }, path.basename(existing)) }, who, '덮어쓰기 전 보관').trash;
      else if (b.rename) name = freeName_(dir, name);
      else throw new Error('같은 이름의 파일이 있어요. overwrite(기존 것은 휴지통으로) 또는 rename(새 이름) 을 골라 주세요.');
    }
    const dst = path.join(dir, name);
    fs.writeFileSync(dst, b.bom ? Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), buf]) : buf);
    try { fs.chmodSync(dst, 0o666); } catch {}
    const vp = r.vp.split('/').slice(0, -1).join('/') + '/' + name;
    log(who, '저장', vp, '', true, trashed ? '기존 파일 → ' + trashed : '');
    return { ok: true, path: vp, size: buf.length, replaced: trashed ? { trash: trashed } : undefined };
  }

  /** 허브가 만든 파일 저장 (세무 자료 등). 같은 내용이면 건너뛰고, 바뀌었으면 예전 것은 휴지통으로.
      opt.rename 이면 덮지 않고 _2 를 붙임 */
  function saveBuffer(vp, buf, who, opt) {
    const r = resolve_(vp); need(r);
    if (!r.rel) throw new Error('파일 경로를 적어 주세요.');
    okName(path.basename(r.abs));
    const dir = mkdirp_(path.dirname(r.abs), r.base);
    const parentVp = r.vp.split('/').slice(0, -1).join('/');
    let name = N(path.basename(r.abs)), replaced, state = '새로';
    const ex = real_(dir, name);
    if (ex) {
      if (fs.statSync(ex).isDirectory()) throw new Error('같은 이름의 폴더가 있어요: ' + r.vp);
      if (opt && opt.rename) name = freeName_(dir, name);
      else {
        if (fs.readFileSync(ex).equals(buf)) return { path: r.vp, state: '같음' };
        replaced = trash({ path: parentVp + '/' + N(path.basename(ex)) }, who, '새 버전으로 바꾸기 전 보관').trash;
        state = '바꿈';
      }
    }
    const dst = path.join(dir, name);
    fs.writeFileSync(dst, buf);
    try { fs.chmodSync(dst, 0o666); } catch {}
    const out = parentVp + '/' + name;
    log(who, '저장', out, '', true, replaced ? '예전 파일 → ' + replaced : '');
    return { path: out, state, replaced };
  }

  /* ── 옮기기·복사 */
  const JOBS = new Map();
  function job_(kind, from, to, who, fn) {
    const id = crypto.randomBytes(5).toString('hex');
    const j = { id, kind, from, to, by: String(who.name || who.user || ''), state: '진행 중', started: nowStr_(), ended: '', error: '' };
    JOBS.set(id, j);
    const p = Promise.resolve().then(fn).then(() => { j.state = '완료'; j.ended = nowStr_(); log(who, kind, from, to, true); },
      (e) => { j.state = '실패'; j.ended = nowStr_(); j.error = String(e.message || e); log(who, kind, from, to, false, j.error); });
    for (const [k, v] of JOBS) if (JOBS.size > 50 && v.state !== '진행 중') JOBS.delete(k);
    return { j, p };
  }
  async function settle_(r, ms) { await Promise.race([r.p, new Promise((x) => setTimeout(x, ms))]); return r.j; }
  function target_(b) {
    const src = resolve_(b.from); mustExist(src);
    if (!src.rel) throw new Error('공유 폴더 자체는 옮기거나 복사할 수 없어요.');
    let dst = resolve_(b.to); need(dst);
    if (dst.exists && fs.statSync(dst.abs).isDirectory() && b.into !== false) dst = resolve_(dst.vp + '/' + path.basename(src.abs));
    if (!dst.rel) throw new Error('받는 곳 경로를 적어 주세요.');
    okName(path.basename(dst.abs));
    if (dst.exists) throw new Error(`받는 곳에 같은 이름이 이미 있어요: ${dst.vp}`);
    if (dst.abs === src.abs || dst.abs.startsWith(src.abs + path.sep)) throw new Error('폴더를 자기 안으로 옮기거나 복사할 수는 없어요.');
    return { src, dst };
  }
  async function move(b, who) {
    const { src, dst } = target_(b);
    const parent = mkdirp_(path.dirname(dst.abs), dst.base);
    const to = path.join(parent, path.basename(dst.abs));
    try { fs.renameSync(src.abs, to); log(who, '옮기기', src.vp, dst.vp, true); return { ok: true, from: src.vp, to: dst.vp, state: '완료' }; }
    catch (e) { if (e.code !== 'EXDEV') throw e; }
    // 다른 볼륨: 복사가 끝까지 되면 원래 것을 정리 (옮기기)
    const r = job_('옮기기', src.vp, dst.vp, who, async () => {
      await fs.promises.cp(src.abs, to, { recursive: true, errorOnExist: true, force: false, preserveTimestamps: true });
      const a = du_(src.abs, 600000), c = du_(to, 600000);
      if (a.bytes !== c.bytes || a.files !== c.files) throw new Error(`복사본 크기가 달라서 원래 것은 그대로 뒀어요 (${a.size} / ${c.size})`);
      fs.rmSync(src.abs, { recursive: true, force: true });
    });
    const j = await settle_(r, 8000);
    return { ok: j.state !== '실패', from: src.vp, to: dst.vp, state: j.state, job: j.state === '진행 중' ? j.id : undefined, error: j.error || undefined,
      note: j.state === '진행 중' ? '다른 볼륨이라 복사 후 정리 중이에요. nas_jobs 로 확인하세요.' : undefined };
  }
  async function copy(b, who) {
    const { src, dst } = target_(b);
    const parent = mkdirp_(path.dirname(dst.abs), dst.base);
    const to = path.join(parent, path.basename(dst.abs));
    const free = df_(parent).freeBytes;
    const need = du_(src.abs, 5000);
    if (free != null && !need.partial && need.bytes > free) throw new Error(`남은 공간이 모자라요 (필요 ${need.size} / 남은 ${fmtB(free)})`);
    const r = job_('복사', src.vp, dst.vp, who, async () => {
      await fs.promises.cp(src.abs, to, { recursive: true, errorOnExist: true, force: false, preserveTimestamps: true });
      try { fs.chmodSync(to, fs.statSync(to).isDirectory() ? 0o777 : 0o666); } catch {}
    });
    r.j.bytes = need.partial ? undefined : need.bytes;
    const j = await settle_(r, 8000);
    return { ok: j.state !== '실패', from: src.vp, to: dst.vp, size: need.size, state: j.state, job: j.state === '진행 중' ? j.id : undefined,
      error: j.error || undefined, note: j.state === '진행 중' ? '뒤에서 복사 중이에요. nas_jobs 로 진행 상황을 확인하세요.' : undefined };
  }
  function jobs(b) {
    const list = [...JOBS.values()].reverse().map((j) => {
      const o = Object.assign({}, j);
      if (j.state === '진행 중' && j.kind === '복사' && j.bytes) {
        try { const d = du_(resolve_(j.to).abs, 3000); o.progress = Math.min(99, Math.round(d.bytes / j.bytes * 100)) + '%'; } catch {}
      }
      delete o.bytes; return o;
    });
    return { ok: true, jobs: b.id ? list.filter((j) => j.id === b.id) : list };
  }

  /* ── 휴지통 (QNAP @Recycle, 꺼져 있으면 _to_delete)
     컨테이너에서 rm 하면 QNAP 휴지통을 거치지 않고 바로 사라져서, 직접 @Recycle 로 옮김 */
  function trash(b, who, why) {
    const r = resolve_(b.path); mustExist(r);
    if (!r.rel) throw new Error('공유 폴더 자체는 휴지통으로 옮길 수 없어요.');
    const bin = fs.existsSync(path.join(r.base, RECYCLE));
    if (!bin && r.rel.split('/')[0] === TRASH) throw new Error('이미 _to_delete 안에 있고, 이 공유 폴더는 QNAP 휴지통이 꺼져 있어요. 완전히 지우는 건 직접 해 주세요.');
    const stamp = kst_().slice(0, 16).replace(/[-:]/g, '').replace('T', '_');
    const dstRel = (bin ? RECYCLE : TRASH + '/' + stamp) + '/' + r.rel;
    const parent = mkdirp_(path.dirname(path.join(r.base, dstRel)), r.base);
    let to = path.join(parent, path.basename(r.abs));
    if (fs.existsSync(to)) to = path.join(parent, freeName_(parent, path.basename(r.abs)));
    fs.renameSync(r.abs, to);
    const tvp = r.share + '/' + N(path.relative(r.base, to)).split(path.sep).join('/');
    const id = nextId_('NAS휴지통');
    append_('NAS휴지통', [id, r.vp, tvp, nowStr_(), String(who.name || who.user || ''), why || String(b.reason || ''), '']);
    log(who, '휴지통', r.vp, tvp, true, why || b.reason);
    return { ok: true, id, from: r.vp, trash: tvp };
  }
  function trashList(b) {
    const q = N(String(b.query || '')).toLowerCase();
    const list = rows_('NAS휴지통').filter((x) => !x['되돌림']).map((x) => ({ id: Number(x.ID), from: String(x['원래경로']), trash: String(x['휴지통경로']),
      at: String(x['시각']), by: String(x['누가']), why: String(x['이유'] || '') }))
      .filter((x) => !q || (x.from + ' ' + x.trash).toLowerCase().includes(q))
      .map((x) => { try { x.exists = resolve_(x.trash, { allowSys: true }).exists; } catch { x.exists = false; } return x; })
      .reverse().slice(0, Math.min(Number(b.limit) || 100, 500));
    return { ok: true, count: list.length, items: list, note: 'exists 가 false 면 휴지통에서 이미 비워졌거나 다른 곳으로 옮겨진 것이라 되돌릴 수 없어요.' };
  }
  function restore(b, who) {
    const row = byId_('NAS휴지통', b.id);
    if (!row || row['되돌림']) throw new Error('휴지통 기록을 찾지 못했어요. nas_trash_list 로 확인해 주세요.');
    const src = resolve_(String(row['휴지통경로']), { allowSys: true }); mustExist(src);
    let dst = resolve_(b.to || String(row['원래경로'])); need(dst);
    if (dst.exists) throw new Error(`원래 자리에 같은 이름이 생겼어요: ${dst.vp} — to 로 다른 경로를 적어 주세요.`);
    const parent = mkdirp_(path.dirname(dst.abs), dst.base);
    fs.renameSync(src.abs, path.join(parent, path.basename(dst.abs)));
    patch_(row, { '되돌림': nowStr_() });
    log(who, '되돌리기', src.vp, dst.vp, true);
    return { ok: true, id: Number(row.ID), restored: dst.vp };
  }
  function history(b) {
    const q = N(String(b.query || '')).toLowerCase();
    const list = rows_('NAS기록').map((x) => ({ at: x['시각'], by: x['누가'], act: x['동작'], path: x['경로'], to: x['대상'] || undefined,
      result: x['결과'], note: x['메모'] || undefined })).filter((x) => !q || JSON.stringify(x).toLowerCase().includes(q))
      .reverse().slice(0, Math.min(Number(b.limit) || 50, 500));
    return { ok: true, count: list.length, items: list };
  }

  /* ── 1회용 주소 (올리기·가져오기) — 메모리에만 둠, 서버를 다시 켜면 사라짐 */
  const LINKS = new Map();
  const tok_ = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'; return Array.from(crypto.randomBytes(24), (x) => A[x % A.length]).join(''); };
  function sweep_() { const n = Date.now(); for (const [k, v] of LINKS) if (v.exp < n) { if (v.part) { try { fs.unlinkSync(v.part); } catch {} } LINKS.delete(k); } }
  function uploadLink(b, who) {
    sweep_();
    const r = resolve_(b.path); need(r);
    if (!r.rel) throw new Error('올릴 파일 경로를 적어 주세요 (공유폴더/폴더/파일이름).');
    if (r.exists && fs.statSync(r.abs).isDirectory()) throw new Error('폴더 말고 파일 이름까지 적어 주세요 (예: …/견적서.pdf).');
    okName(path.basename(r.abs));
    const dir = mkdirp_(path.dirname(r.abs), r.base);
    const t = tok_();
    const part = path.join(dir, `.${t.slice(0, 10)}.part`);
    fs.writeFileSync(part, '');
    LINKS.set(t, { kind: 'up', vp: r.vp, dir, name: N(path.basename(r.abs)), part, overwrite: !!b.overwrite, who, exp: Date.now() + 3600e3, size: Number(b.size) || 0 });
    log(who, '올리기 주소', r.vp, '', true);
    return { ok: true, token: t, path: r.vp, expires: kt(Date.now() + 3600e3) };
  }
  function downloadLink(b, who) {
    sweep_();
    const r = resolve_(b.path); mustExist(r);
    const st = fs.statSync(r.abs);
    if (st.isDirectory()) throw new Error('폴더는 가져올 수 없어요. 파일을 골라 주세요.');
    const t = tok_();
    LINKS.set(t, { kind: 'down', vp: r.vp, abs: r.abs, uses: 0, who, exp: Date.now() + 3600e3 });
    log(who, '가져오기 주소', r.vp, '', true);
    return { ok: true, token: t, path: r.vp, size: st.size, sizeText: fmtB(st.size), expires: kt(Date.now() + 3600e3) };
  }
  /** HTTP: /xfer/up?t=&offset= (PUT/POST 본문 = 조각), /xfer/up?t=&op=finish&size=&sha256= , /xfer/down?t= (Range 지원) */
  async function http(req, res, url) {
    sweep_();
    const t = url.searchParams.get('t') || '';
    const L = /^[A-Za-z0-9]{24}$/.test(t) ? LINKS.get(t) : null;
    const j = (code, o) => send(res, code, o);
    if (!L) return j(404, { ok: false, error: '주소가 없거나 1시간이 지났어요. 새 주소를 만들어 주세요.' });
    if (url.pathname === '/xfer/down') {
      if (L.kind !== 'down') return j(400, { ok: false, error: 'kind' });
      if (++L.uses > (L.max || 20)) return j(410, { ok: false, error: '이 주소는 너무 많이 썼어요. 새 주소를 만들어 주세요.' });
      let st; try { st = fs.statSync(L.abs); } catch { return j(404, { ok: false, error: '파일이 없어졌어요.' }); }
      const m = String(req.headers.range || '').match(/^bytes=(\d*)-(\d*)$/);
      let start = 0, end = st.size - 1, code = 200;
      if (m && (m[1] || m[2])) {
        if (m[1]) { start = +m[1]; end = m[2] ? Math.min(+m[2], end) : end; } else { start = Math.max(0, st.size - +m[2]); }
        if (start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
        code = 206;
      }
      const name = L.name || path.basename(L.abs);
      const h = { 'Content-Type': L.inline || 'application/octet-stream', 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store',
        'Content-Disposition': `${L.inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name)}` };
      // 미리보기(브라우저 안에서 열기)는 파일 안 스크립트가 허브 권한으로 돌지 못하게 가둡니다
      if (L.inline && L.inline.startsWith('text/')) h['Content-Security-Policy'] = "sandbox; default-src 'none'; style-src 'unsafe-inline'";
      if (code === 206) h['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
      res.writeHead(code, h);
      if (req.method === 'HEAD') return res.end();
      if (start === 0 && !L.logged && !L.quiet) { L.logged = true; log(L.who, '가져오기', L.vp, '', true, fmtB(st.size)); }
      fs.createReadStream(L.abs, { start, end }).on('error', () => res.destroy()).pipe(res);
      return;
    }
    if (url.pathname !== '/xfer/up' || L.kind !== 'up') return j(400, { ok: false, error: 'kind' });
    L.exp = Math.max(L.exp, Date.now() + 15 * 60e3);   // 올리는 중에는 끊기지 않게
    if (url.searchParams.get('op') === 'finish') {
      const have = fs.statSync(L.part).size;
      const want = url.searchParams.get('size');
      if (want != null && Number(want) !== have) return j(200, { ok: false, error: `크기가 맞지 않아요 (받은 ${have} / 보낸 ${want})`, have });
      const sha = String(url.searchParams.get('sha256') || '').toLowerCase();
      let got;
      if (sha) {
        got = await new Promise((ok, no) => { const h = crypto.createHash('sha256'); fs.createReadStream(L.part).on('data', (c) => h.update(c)).on('end', () => ok(h.digest('hex'))).on('error', no); });
        if (got !== sha) return j(200, { ok: false, error: 'sha256 이 맞지 않아요. 처음부터 다시 올려 주세요.', sha256: got });
      }
      let name = L.name, trashed;
      const ex = real_(L.dir, name);
      if (ex) {
        const parentVp = L.vp.split('/').slice(0, -1).join('/');
        if (L.overwrite && !fs.statSync(ex).isDirectory()) trashed = trash({ path: parentVp + '/' + N(path.basename(ex)) }, L.who, '덮어쓰기 전 보관').trash;
        else name = freeName_(L.dir, name);
      }
      const dst = path.join(L.dir, name);
      fs.renameSync(L.part, dst);
      try { fs.chmodSync(dst, 0o666); } catch {}
      LINKS.delete(t);
      const vp = L.vp.split('/').slice(0, -1).join('/') + '/' + name;
      log(L.who, '올리기', vp, '', true, fmtB(have) + (trashed ? ' · 기존 파일 → ' + trashed : ''));
      return j(200, { ok: true, path: vp, size: have, sizeText: fmtB(have), sha256: got, replaced: trashed ? { trash: trashed } : undefined });
    }
    if (url.searchParams.get('op') === 'cancel') { try { fs.unlinkSync(L.part); } catch {} LINKS.delete(t); return j(200, { ok: true }); }
    const offset = Number(url.searchParams.get('offset') || 0);
    const have = fs.statSync(L.part).size;
    if (offset > have) return j(200, { ok: false, error: 'offset 이 받은 크기보다 커요', have });
    if (offset < have) fs.truncateSync(L.part, offset);
    await new Promise((resolve, reject) => {
      const ws = fs.createWriteStream(L.part, { flags: 'a' });
      let n = 0;
      req.on('data', (c) => { n += c.length; if (n > 100 * 1024 * 1024) { req.destroy(); reject(new Error('조각은 95MB 까지예요')); } });
      req.pipe(ws); ws.on('finish', resolve); ws.on('error', reject); req.on('error', reject);
    });
    return j(200, { ok: true, have: fs.statSync(L.part).size });
  }

  async function rpc(a, b, who) {
    switch (a) {
      case 'nas.list': return list(b);
      case 'nas.find': return find(b);
      case 'nas.info': return info(b);
      case 'nas.read': return read(b);
      case 'nas.mkdir': return mkdir(b, who);
      case 'nas.write': return write(b, who);
      case 'nas.move': return move(b, who);
      case 'nas.copy': return copy(b, who);
      case 'nas.jobs': return jobs(b);
      case 'nas.trash': return trash(b, who);
      case 'nas.trash.list': return trashList(b);
      case 'nas.restore': return restore(b, who);
      case 'nas.log': return history(b);
      case 'nas.uplink': return uploadLink(b, who);
      case 'nas.downlink': return downloadLink(b, who);
    }
    return { ok: false, error: 'unknown action: ' + a };
  }
  /** 다른 기능(테이크 체크 다운로드 등)이 쓰는 1회용 받기 주소 — 경로 확인은 부르는 쪽에서 */
  function fileLink(abs, who, label, name, opt) {
    sweep_();
    const st = fs.statSync(abs);
    const t = tok_(), ms = (opt && opt.hours ? opt.hours : 1) * 3600e3;
    LINKS.set(t, { kind: 'down', vp: label || path.basename(abs), abs, name: name || '', uses: 0, who, exp: Date.now() + ms, max: opt && opt.max });
    return { token: t, size: st.size, expires: kt(Date.now() + ms) };
  }
  /** 자료 찾기(허브 화면)용 미리보기·내려받기 주소 — 허락된 공유 폴더만, _to_delete 안은 안 됨 */
  const VIEW_TYPE = { '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.flac': 'audio/flac',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif',
    '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.csv': 'text/plain; charset=utf-8',
    '.srt': 'text/plain; charset=utf-8', '.edl': 'text/plain; charset=utf-8', '.log': 'text/plain; charset=utf-8', '.cube': 'text/plain; charset=utf-8' };
  function viewLink(vp, who, allowed, mode) {
    sweep_();
    const r = resolve_(vp); mustExist(r);
    if (!allowed.includes(r.share)) throw new Error(`'${r.share}' 공유 폴더는 자료 찾기에서 열 수 없어요.`);
    if (r.rel.split('/').some((x) => x === TRASH)) throw new Error('휴지통(_to_delete) 안 파일은 열 수 없어요.');
    const st = fs.statSync(r.abs);
    if (st.isDirectory()) throw new Error('폴더는 내려받을 수 없어요. 파일을 골라 주세요.');
    const type = VIEW_TYPE[path.extname(r.abs).toLowerCase()] || '';
    const view = mode === 'view';
    if (view && !type) throw new Error('브라우저에서 미리 볼 수 없는 형식이에요. 내려받아 열어 주세요.');
    const t = tok_();
    LINKS.set(t, { kind: 'down', vp: r.vp, abs: r.abs, uses: 0, who, exp: Date.now() + 3600e3,
      inline: view ? type : '', quiet: view, max: view ? 600 : 40 });
    return { ok: true, token: t, path: r.vp, size: st.size, sizeText: fmtB(st.size), type, expires: kt(Date.now() + 3600e3) };
  }
  return { rpc, http, ready, shares: shares_, saveBuffer, ROOT, fileLink, viewLink, sys, TRASH };
})();
/* ══════════════════════════════════════════ 자료 찾기 (1.22.0)
   허브 로그인한 사람(관리자·PD)이 회사 서버 파일을 이름·종류·날짜로 찾고, 미리 보고, 내려받습니다.
   - 공유 폴더 FIND_SHARES(기본 MGRM-Qnap, Web)만. MGRM-Doc 같은 세무 폴더는 빠짐
   - 서버가 FIND_EVERY_H 시간(기본 6)마다 파일 목록을 미리 읽어 DATA/findx.db 에 둠 → 검색은 바로
   - _to_delete · 숨김(.) · QNAP 시스템 폴더 · 다빈치 캐시는 목록에서 뺌
   - 미리보기·내려받기는 1시간짜리 1회용 주소(/f/…). 내려받기는 NAS기록 시트에 남음 */
const FINDX = (() => {
  const ALLOWED = String(process.env.FIND_SHARES || 'MGRM-Qnap,Web').split(',').map((s) => s.trim().normalize('NFC')).filter(Boolean);
  const EVERY_H = Math.max(1, Number(process.env.FIND_EVERY_H) || 6);
  const SMB_HOST = process.env.FIND_SMB_HOST || '192.168.0.214';
  const SKIP_DIRS = new Set(['cacheclip', '.gallery', 'cache', '__temp', 'optimizedmedia', 'proxymedia_cache', 'node_modules', '$recycle.bin']);
  const KIND = {
    video: ['mov', 'mp4', 'm4v', 'mxf', 'avi', 'mkv', 'webm', 'mts', 'm2ts', 'r3d', 'braw', 'ari', 'arx', 'crm', 'mpg', 'mpeg', 'wmv', 'dav'],
    image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'tif', 'tiff', 'psd', 'psb', 'dng', 'cr2', 'cr3', 'arw', 'nef', 'raf', 'exr', 'dpx', 'bmp', 'svg', 'ai', 'avif'],
    audio: ['wav', 'mp3', 'aac', 'm4a', 'aif', 'aiff', 'flac', 'ogg', 'bwf'],
    doc: ['pdf', 'doc', 'docx', 'hwp', 'hwpx', 'xls', 'xlsx', 'ppt', 'pptx', 'key', 'pages', 'numbers', 'txt', 'md', 'csv', 'rtf', 'zip'],
    project: ['drp', 'drt', 'dra', 'fcpxml', 'fcpbundle', 'prproj', 'aep', 'aaf', 'edl', 'xml', 'ale', 'cube', 'cdl', 'otio', 'mhl', 'c4d', 'blend'],
  };
  const KIND_OF = {}; Object.entries(KIND).forEach(([k, list]) => list.forEach((e) => { KIND_OF[e] = k; }));
  const N = (s) => String(s).normalize('NFC');
  const fsp = fs.promises;

  const fdb = new DatabaseSync(path.join(DATA, 'findx.db'));
  fdb.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE IF NOT EXISTS files (vp TEXT, share TEXT, dir TEXT, name TEXT, low TEXT, nlow TEXT, ext TEXT, kind TEXT, isdir INTEGER, size INTEGER, mtime INTEGER);`);
  const metaGet = (k) => { const r = fdb.prepare('SELECT v FROM meta WHERE k=?').get(k); return r ? r.v : ''; };
  const metaSet = (k, v) => fdb.prepare('INSERT INTO meta (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, String(v));

  /* ── 목록 읽기 (뒤에서, 서버를 막지 않게 비동기로) */
  let RUN = null;
  async function build(reason) {
    if (RUN) return { ok: true, running: true, started: RUN.started };
    const shs = NASF.shares().filter((s) => ALLOWED.includes(s.name));
    if (!shs.length) return { ok: false, error: '자료 찾기에 쓸 공유 폴더가 연결되지 않았어요.' };
    RUN = { started: Date.now(), files: 0, dirs: 0, reason: reason || '' };
    const t0 = Date.now();
    try {
      fdb.exec(`DROP TABLE IF EXISTS f_new;
        CREATE TABLE f_new (vp TEXT, share TEXT, dir TEXT, name TEXT, low TEXT, nlow TEXT, ext TEXT, kind TEXT, isdir INTEGER, size INTEGER, mtime INTEGER);`);
      const ins = fdb.prepare('INSERT INTO f_new VALUES (?,?,?,?,?,?,?,?,?,?,?)');
      let batch = 0;
      fdb.exec('BEGIN');
      const put = (row) => {
        ins.run(...row);
        if (++batch >= 3000) { fdb.exec('COMMIT'); fdb.exec('BEGIN'); batch = 0; }
      };
      for (const sh of shs) {
        const stack = [[sh.dir, sh.name, 0]];
        while (stack.length) {
          const [abs, vp, depth] = stack.pop();
          let ents;
          try { ents = await fsp.readdir(abs, { withFileTypes: true }); } catch { continue; }
          for (const e of ents) {
            const name = N(e.name), l = name.toLowerCase();
            if (name.startsWith('.') || NASF.sys(name) || name === NASF.TRASH) continue;
            if (e.isSymbolicLink()) continue;                       // 바로가기는 따라가지 않음 (같은 파일이 두 번 나오거나 밖으로 나가지 않게)
            const a = path.join(abs, e.name), v = vp + '/' + name;
            const isDir = e.isDirectory();
            if (isDir && SKIP_DIRS.has(l)) continue;
            let st; try { st = await fsp.stat(a); } catch { continue; }
            const dot = name.lastIndexOf('.');
            const ext = !isDir && dot > 0 ? name.slice(dot + 1).toLowerCase() : (l.endsWith('.fcpbundle') ? 'fcpbundle' : '');
            const kind = isDir ? (ext ? KIND_OF[ext] || 'folder' : 'folder') : (KIND_OF[ext] || 'other');
            put([v, sh.name, vp, name, v.toLowerCase(), l, ext, kind, isDir ? 1 : 0, isDir ? 0 : st.size, Math.round(st.mtimeMs)]);
            if (isDir) { RUN.dirs++; if (depth < 40 && !l.endsWith('.app') && !l.endsWith('.fcpbundle') && !l.endsWith('.photoslibrary')) stack.push([a, v, depth + 1]); }
            else RUN.files++;
          }
        }
      }
      fdb.exec('COMMIT');
      fdb.exec(`BEGIN; DROP TABLE IF EXISTS files; ALTER TABLE f_new RENAME TO files;
        CREATE INDEX IF NOT EXISTS files_dir ON files(dir); CREATE INDEX IF NOT EXISTS files_vp ON files(vp); COMMIT;`);
      metaSet('built', Date.now()); metaSet('files', RUN.files); metaSet('dirs', RUN.dirs); metaSet('took', Date.now() - t0);
      metaSet('shares', shs.map((s) => s.name).join(','));
      console.log(`[자료 찾기] 목록 ${RUN.files}개 파일 · ${RUN.dirs}개 폴더 (${Math.round((Date.now() - t0) / 1000)}초)`);
      return { ok: true, files: RUN.files, dirs: RUN.dirs };
    } catch (e) {
      try { fdb.exec('ROLLBACK'); } catch {}
      console.error('[자료 찾기] 목록 읽기 실패', e.message);
      metaSet('error', `${nowStr_()} ${e.message}`);
      return { ok: false, error: e.message };
    } finally { RUN = null; }
  }
  function tick() {
    const built = Number(metaGet('built')) || 0;
    if (!RUN && NASF.ready() && Date.now() - built > EVERY_H * 3600e3) build('자동');
  }
  setInterval(tick, 20 * 60e3); setTimeout(tick, 45e3);

  /* ── 찾기 */
  const kt = (ms) => kst_(ms).slice(0, 16).replace('T', ' ');
  const likeEsc = (s) => s.replace(/[\\%_]/g, (c) => '\\' + c);
  const row_ = (r) => ({ path: r.vp, name: r.name, dir: r.dir, share: r.share, ext: r.ext, kind: r.kind, isdir: !!r.isdir,
    size: r.isdir ? undefined : r.size, modified: kt(r.mtime) });
  function search(b) {
    const q = N(b.q || '').trim().toLowerCase();
    const toks = q.split(/\s+/).filter(Boolean).slice(0, 8);
    const kind = String(b.kind || ''), share = N(b.share || ''), dir = N(b.dir || '').replace(/^\/+|\/+$/g, '');
    const where = [], args = [];
    toks.forEach((t) => { where.push("low LIKE ? ESCAPE '\\'"); args.push('%' + likeEsc(t) + '%'); });
    if (kind === 'folder') where.push('isdir = 1');
    else if (KIND[kind]) { where.push('kind = ?'); args.push(kind); }
    if (share) { if (!ALLOWED.includes(share)) return { ok: false, error: '찾을 수 없는 공유 폴더예요.' }; where.push('share = ?'); args.push(share); }
    if (dir) {
      if (!ALLOWED.includes(dir.split('/')[0])) return { ok: false, error: '찾을 수 없는 폴더예요.' };
      if (toks.length || KIND[kind] || kind === 'folder' || b.since) { where.push("(dir = ? OR dir LIKE ? ESCAPE '\\')"); args.push(dir, likeEsc(dir) + '/%'); }
      else { where.push('dir = ?'); args.push(dir); }            // 검색어 없이 폴더만 고르면 그 폴더 바로 안쪽을 보여 줌
    }
    if (b.since) { const t = Date.parse(String(b.since) + 'T00:00:00+09:00'); if (t) { where.push('mtime >= ?'); args.push(t); } }
    if (!where.length) return { ok: true, items: [], total: 0, note: '검색어를 넣거나 종류·폴더를 골라 주세요.' };
    const CAP = 4000;
    const rows = fdb.prepare(`SELECT * FROM files WHERE ${where.join(' AND ')} LIMIT ${CAP + 1}`).all(...args);
    const more = rows.length > CAP; if (more) rows.length = CAP;
    const browse = dir && !toks.length && !KIND[kind] && kind !== 'folder' && !b.since;
    rows.forEach((r) => {
      let sc = 0;
      toks.forEach((t) => { sc += r.nlow.includes(t) ? 10 : 1; });
      if (toks.length && r.nlow === q) sc += 30;
      if (toks.length && r.nlow.startsWith(toks[0])) sc += 5;
      r._s = sc;
    });
    const sort = String(b.sort || (browse ? 'name' : 'best'));
    rows.sort((x, y) => sort === 'name' ? (y.isdir - x.isdir) || x.name.localeCompare(y.name, 'ko', { numeric: true })
      : sort === 'new' ? y.mtime - x.mtime
      : sort === 'big' ? y.size - x.size
      : (y._s - x._s) || (y.mtime - x.mtime));
    const off = Math.max(0, Number(b.offset) || 0), lim = Math.min(200, Math.max(1, Number(b.limit) || 100));
    return { ok: true, total: rows.length, more, items: rows.slice(off, off + lim).map(row_), offset: off };
  }
  function status() {
    const built = Number(metaGet('built')) || 0;
    return { ok: true, shares: ALLOWED, built: built ? kt(built) : '', files: Number(metaGet('files')) || 0, dirs: Number(metaGet('dirs')) || 0,
      tookSec: Math.round((Number(metaGet('took')) || 0) / 1000), every: EVERY_H, smb: SMB_HOST,
      running: RUN ? { started: kt(RUN.started), files: RUN.files, dirs: RUN.dirs } : null, error: metaGet('error') || undefined };
  }

  async function rpc(a, b, who, role) {
    if (a === 'find.search') return search(b);
    if (a === 'find.status') return status();
    if (a === 'find.link') return NASF.viewLink(b.path, { user: who.user, name: who.name || who.user }, ALLOWED, b.mode === 'view' ? 'view' : 'down');
    if (a === 'find.refresh') {
      if (role !== 'admin') return { ok: false, error: '관리자만 할 수 있어요.' };
      build('직접'); return { ok: true, started: true };
    }
    return { ok: false, error: 'unknown action: ' + a };
  }
  return { rpc, build, search, status, ALLOWED };
})();
/* ══════════════════════════════════════════ 세무 자료 → MGRM-Doc (1.17.0)
   허브는 입력·계산하는 곳(원본), MGRM-Doc 은 신고·보관용 엑셀이 쌓이는 곳.

   1. 세무/원천세납부서/YYYY/YYYY-MM/
        YYYY-MM_지급대장.xlsx          주민번호·계좌 가림
        YYYY-MM_원천세_요약.xlsx
        세무사 제출용/간이지급명세서_사업소득_YYYY-MM.xlsx   주민번호 전체 (홈택스 양식, 허브 화면과 같음)
        (허브에서 올린 납부서·신고서 PDF)
   3. 인사·급여/법인급여대장/YYYY/YYYY-MM_급여대장.xlsx
   1. 세무/매출매입계산서/YYYY/YYYY_매출매입.xlsx, YYYY-N분기_부가세자료.xlsx
   1. 세무/법인세/YYYY년도 법인세 준비자료/  (다음 해 1월 10일에 1년치)

   자동: 매월 5일(놓치면 그 뒤 첫 실행 때) 지난달 원천세·급여, 그 해 매출매입, 분기 첫 달엔 지난 분기 부가세,
         1월 10일엔 지난해 묶음. [신고 완료로 기록]·[신고완료 표시]·[이 달 급여 저장] 때도 그 달 것을 다시 저장.
   주민번호는 NAS 안에서만 풀고(관리자 열쇠 = DATA_KEY 로 잠긴 개인키) 바로 파일로 씁니다.
   같은 내용이면 다시 쓰지 않고, 바뀌었으면 예전 파일은 휴지통으로 옮깁니다. */
const TAXDOC = (() => {
  const SHARE = process.env.TAX_SHARE || 'MGRM-Doc';
  const P = {
    wht: (ym) => `${SHARE}/1. 세무/원천세납부서/${ym.slice(0, 4)}/${ym}`,
    pay: (y) => `${SHARE}/3. 인사·급여/법인급여대장/${y}`,
    sales: (y) => `${SHARE}/1. 세무/매출매입계산서/${y}`,
    year: (y) => `${SHARE}/1. 세무/법인세/${y}년도 법인세 준비자료`,
  };
  const SYS = { name: '허브 자동', user: 'hub' };

  /* ── 엑셀(xlsx) 만들기 — 추가 설치 없이 zip 을 직접 씁니다 */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip_(files) {
    const zlib = require('zlib');
    const parts = [], central = []; let off = 0;
    const DT = 0x0000, DD = ((2026 - 1980) << 9) | (1 << 5) | 1;   // 날짜 고정 → 같은 내용이면 같은 파일
    for (const [name, data] of files) {
      const nm = Buffer.from(name, 'utf8'), raw = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
      const comp = zlib.deflateRawSync(raw, { level: 9 }), crc = crc32(raw);
      const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8);
      h.writeUInt16LE(DT, 10); h.writeUInt16LE(DD, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(raw.length, 22);
      h.writeUInt16LE(nm.length, 26); h.writeUInt16LE(0, 28);
      parts.push(h, nm, comp);
      const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
      c.writeUInt16LE(DT, 12); c.writeUInt16LE(DD, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(raw.length, 24);
      c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
      central.push(c, nm);
      off += 30 + nm.length + comp.length;
    }
    const cd = Buffer.concat(central);
    const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10);
    e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
    return Buffer.concat([...parts, cd, e]);
  }
  const xe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const colName = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  /** sheets: [{ name, rows: [[...]], money: [열번호], total: true(마지막 줄 굵게), widths: [] }] */
  function xlsx_(sheets) {
    const sx = sheets.map((sh, si) => {
      const rows = sh.rows || [];
      const money = new Set(sh.money || []);
      const ncol = Math.max(1, ...rows.map((r) => r.length));
      const widths = sh.widths || Array.from({ length: ncol }, (_, c) =>
        Math.min(40, Math.max(8, ...rows.map((r) => [...String(r[c] == null ? '' : r[c])].reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? 2 : 1), 0) + 2))));
      const body = rows.map((r, ri) => {
        const bold = ri === 0 || (sh.total && ri === rows.length - 1);
        return `<row r="${ri + 1}">` + r.map((v, ci) => {
          const ref = colName(ci) + (ri + 1);
          if (v === '' || v == null) return '';
          if (typeof v === 'number' && isFinite(v)) {
            const s = bold ? (money.has(ci) ? 4 : 2) : (money.has(ci) ? 3 : 0);
            return `<c r="${ref}"${s ? ` s="${s}"` : ''}><v>${v}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"${bold ? ' s="1"' : ''}><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
        }).join('') + '</row>';
      }).join('');
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${rows.length > 1 ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ''}</sheetView></sheetViews>`
        + `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
        + `<sheetData>${body}</sheetData></worksheet>`;
    });
    const names = sheets.map((s, i) => xe(String(s.name || 'Sheet' + (i + 1)).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)));
    const files = [
      ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sx.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sx.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sx.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="3" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...sx.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x]),
    ];
    return zip_(files);
  }

  /* ── 주민번호 풀기 (NAS 안에서만) */
  let privKey = null;
  function priv_() {
    if (privKey) return privKey;
    const k = keystore_();
    if (!k.pkcs8) throw new Error('개인키가 없어요 (허브 이사 때 열쇠를 넣지 않음).');
    privKey = crypto.createPrivateKey({ key: Buffer.from(k.pkcs8, 'base64'), format: 'der', type: 'pkcs8' });
    return privKey;
  }
  function open_(env) {
    const aes = crypto.privateDecrypt({ key: priv_(), padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
      Buffer.from(env.wk, 'base64'));
    const ct = Buffer.from(env.ct, 'base64');
    const d = crypto.createDecipheriv('aes-256-gcm', aes, Buffer.from(env.iv, 'base64'));
    d.setAuthTag(ct.subarray(ct.length - 16));
    return JSON.parse(Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]).toString('utf8'));
  }
  function rrnOf_(person, cache) {
    if (!person || !person.envFileId) return '';
    if (cache.has(person.id)) return cache.get(person.id);
    let r = '';
    try { r = String(open_(JSON.parse(fileRead_(person.envFileId))).rrn || '').replace(/\D/g, ''); } catch { r = ''; }
    cache.set(person.id, r);
    return r;
  }
  const fullRrn = (d) => d.length === 13 ? `${d.slice(0, 6)}-${d.slice(6)}` : '';
  const maskRrn = (d) => d.length === 13 ? `${d.slice(0, 6)}-${d[6]}******` : '';
  const TYPE = { biz: '사업소득 3.3%', other: '기타소득 8.8%' };
  const sum = (a, k) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0);

  /* ── 자료 모으기 */
  const people_ = () => new Map(rows_('인력').map(mapPerson_).map((p) => [p.id, p]));
  const payMonth_ = (p) => (p.payDate || '').slice(0, 7) || p.ym || '';
  const paid_ = (ym) => rows_('지급').map(mapPay_).filter((p) => payMonth_(p) === ym && p.status !== '예정')
    .sort((a, b) => (a.payDate || '').localeCompare(b.payDate || '') || a.name.localeCompare(b.name, 'ko'));
  const payroll_ = (ym) => rows_('급여').filter((r) => ym_(r['지급연월']) === ym).map((r) => {
    const g = Number(r['지급액']) || 0, t = Number(r['소득세']) || 0, l = Number(r['지방소득세']) || 0;
    const np = Number(r['국민연금료']) || 0, hi = Number(r['건강보험료']) || 0, ltc = Number(r['장기요양료']) || 0, ei = Number(r['고용보험료']) || 0;
    const who = rows_('급여자').find((x) => Number(x['ID']) === Number(r['급여자ID']));
    return { name: String(r['성명']), kind: who ? String(who['구분'] || '직원') : '', gross: g, tax: t, local: l, np, hi, ltc, ei,
      net: g - t - l - np - hi - ltc - ei, memo: String(r['메모'] || '') };
  });
  const sales_ = (from, to) => rows_('매출').map((r) => ({ date: ymd_(r['일자']), project: String(r['프로젝트'] || ''), client: String(r['거래처'] || ''),
    item: String(r['항목'] || ''), supply: Number(r['공급가액']) || 0, vat: Number(r['부가세']) || 0, total: Number(r['합계']) || 0,
    proof: String(r['증빙'] || ''), status: String(r['발행상태'] || ''), issued: ymd_(r['발행일']), paid: ymd_(r['입금일']), memo: String(r['메모'] || '') }))
    .filter((x) => x.date >= from && x.date <= to).sort((a, b) => a.date.localeCompare(b.date));
  const purch_ = (from, to) => rows_('매입').map((r) => ({ date: ymd_(r['일자']), project: String(r['프로젝트'] || ''), vendor: String(r['거래처'] || ''),
    cat: String(r['분류'] || ''), item: String(r['항목'] || ''), supply: Number(r['공급가액']) || 0, vat: Number(r['부가세']) || 0, total: Number(r['합계']) || 0,
    proof: String(r['증빙'] || ''), deduct: String(r['공제여부'] || '공제'), memo: String(r['메모'] || '') }))
    .filter((x) => x.date >= from && x.date <= to).sort((a, b) => a.date.localeCompare(b.date));

  /* ── 파일 만들기 */
  function ledgerSheet_(list, ppl, cache, name) {
    const rows = [['지급일', '귀속월', '프로젝트', '성명', '주민등록번호', '소득구분', '지급액', '소득세', '지방소득세', '실지급액', '은행', '계좌', '상태', '메모']];
    list.forEach((p) => { const per = ppl.get(p.personId);
      rows.push([p.payDate, p.ym, p.project, p.name, maskRrn(rrnOf_(per, cache)), TYPE[p.incomeType] || p.incomeType,
        p.gross, p.incomeTax, p.localTax, p.net, per ? per.bank : '', per ? per.accMask : '', p.status, p.memo]); });
    rows.push(['', '', '', `합계 ${list.length}건`, '', '', sum(list, 'gross'), sum(list, 'incomeTax'), sum(list, 'localTax'), sum(list, 'net'), '', '', '', '']);
    return { name, rows, money: [6, 7, 8, 9], total: true };
  }
  /** 간이지급명세서 — 허브 화면(withholding.html)의 엑셀과 같은 칸·같은 묶음 */
  function statementRows_(ym, type, ppl, cache) {
    const by = {};
    paid_(ym).filter((p) => (p.incomeType || 'biz') === type).forEach((p) => {
      const acc = p.ym || ym, k = p.personId + '|' + acc;
      by[k] = by[k] || { personId: p.personId, name: p.name, gross: 0, incomeTax: 0, localTax: 0, acc };
      by[k].gross += p.gross; by[k].incomeTax += p.incomeTax; by[k].localTax += p.localTax;
    });
    return Object.values(by).map((r) => { const per = ppl.get(r.personId);
      return Object.assign(r, { rrn: fullRrn(rrnOf_(per, cache)), industry: per ? per.industry : '940909',
        base: type === 'other' ? Math.round(r.gross * 0.4) : r.gross, year: r.acc.split('-')[0], month: String(+r.acc.split('-')[1]) }); })
      .sort((a, b) => a.name.localeCompare(b.name, 'ko') || a.acc.localeCompare(b.acc));
  }
  function statementXlsx_(ym, type, rows) {
    const other = type === 'other';
    const aoa = [other ? ['일련번호', '소득자성명', '주민등록번호', '귀속연도', '귀속월', '지급액', '필요경비', '기타소득금액', '세율', '소득세', '지방소득세']
      : ['일련번호', '소득자성명', '주민등록번호', '귀속연도', '귀속월', '업종구분', '지급액', '세율', '소득세', '지방소득세']];
    rows.forEach((r, i) => aoa.push(other ? [i + 1, r.name, r.rrn, r.year, r.month, r.gross, r.gross - r.base, r.base, 20, r.incomeTax, r.localTax]
      : [i + 1, r.name, r.rrn, r.year, r.month, r.industry, r.gross, 3, r.incomeTax, r.localTax]));
    aoa.push(other ? ['', '합계', '', '', '', sum(rows, 'gross'), sum(rows, 'gross') - sum(rows, 'base'), sum(rows, 'base'), '', sum(rows, 'incomeTax'), sum(rows, 'localTax')]
      : ['', '합계', '', '', '', '', sum(rows, 'gross'), '', sum(rows, 'incomeTax'), sum(rows, 'localTax')]);
    return xlsx_([{ name: ym, rows: aoa, money: other ? [5, 6, 7, 9, 10] : [6, 8, 9], total: true }]);
  }
  function whtSummary_(ym) {
    const rec = rows_('원천세').find((x) => ym_(x['지급연월']) === ym);
    const list = paid_(ym), pr = payroll_(ym);
    const biz = list.filter((p) => (p.incomeType || 'biz') === 'biz'), oth = list.filter((p) => p.incomeType === 'other');
    const calc = { wageCount: pr.length, wageGross: sum(pr, 'gross'), wageTax: sum(pr, 'tax'),
      bizCount: new Set(biz.map((p) => p.personId)).size, bizGross: sum(biz, 'gross'), bizTax: sum(biz, 'incomeTax'),
      otherCount: new Set(oth.map((p) => p.personId)).size, otherGross: sum(oth, 'gross'), otherTax: sum(oth, 'incomeTax'),
      local: sum(list, 'localTax') + sum(pr, 'local') };
    const n = (k) => Number(rec && rec[k]) || 0;
    const rows = [['항목', '인원', '지급액', '소득세']];
    rows.push(['근로소득 (A01)', rec ? n('근로소득인원') : calc.wageCount, rec ? n('근로소득지급액') : calc.wageGross, rec ? n('근로소득세') : calc.wageTax]);
    rows.push(['사업소득 (A25)', rec ? n('사업소득인원') : calc.bizCount, rec ? n('사업소득지급액') : calc.bizGross, rec ? n('사업소득세') : calc.bizTax]);
    rows.push(['기타소득 (A40)', rec ? n('기타소득인원') : calc.otherCount, rec ? n('기타소득지급액') : calc.otherGross, rec ? n('기타소득세') : calc.otherTax]);
    const tot = rows.slice(1).reduce((a, r) => [a[0] + r[1], a[1] + r[2], a[2] + r[3]], [0, 0, 0]);
    rows.push(['합계', tot[0], tot[1], rec ? n('소득세합계') || tot[2] : tot[2]]);
    const info = [['항목', '내용'], ['지급연월', ym], ['귀속연월', rec ? ym_(rec['귀속연월']) : ym],
      ['지방소득세', rec ? n('지방소득세') : calc.local], ['홈택스 신고일', rec ? fmt_(rec['홈택스신고일']) : ''], ['위택스 신고일', rec ? fmt_(rec['위택스신고일']) : ''],
      ['메모', rec ? String(rec['메모'] || '') : ''], ['상태', rec ? '허브에 신고 기록 있음' : '신고 기록 전 — 허브 계산값'],
      ['급여 반영', `급여 ${pr.length}명 (근로소득)`], ['신고 기한', `${nextMonth_(ym)}-10 (원천세) · ${monthEnd_(nextMonth_(ym))} (간이지급명세서)`]];
    return xlsx_([{ name: '원천세 ' + ym, rows, money: [2, 3], total: true }, { name: '신고 정보', rows: info, money: [1] }]);
  }
  const nextMonth_ = (ym) => { const [y, m] = ym.split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; };
  const prevMonth_ = (ym) => { const [y, m] = ym.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
  const monthEnd_ = (ym) => { const [y, m] = ym.split('-').map(Number); return `${ym}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`; };
  function payrollXlsx_(ym, pr) {
    const rows = [['성명', '구분', '지급액', '소득세', '지방소득세', '국민연금', '건강보험', '장기요양', '고용보험', '실지급액', '메모']];
    pr.forEach((r) => rows.push([r.name, r.kind, r.gross, r.tax, r.local, r.np, r.hi, r.ltc, r.ei, r.net, r.memo]));
    rows.push([`합계 ${pr.length}명`, '', sum(pr, 'gross'), sum(pr, 'tax'), sum(pr, 'local'), sum(pr, 'np'), sum(pr, 'hi'), sum(pr, 'ltc'), sum(pr, 'ei'), sum(pr, 'net'), '']);
    return xlsx_([{ name: '급여 ' + ym, rows, money: [2, 3, 4, 5, 6, 7, 8, 9], total: true }]);
  }
  function salesXlsx_(from, to, title) {
    const s = sales_(from, to), p = purch_(from, to);
    const sr = [['일자', '프로젝트', '거래처', '항목', '공급가액', '부가세', '합계', '증빙', '발행상태', '발행일', '입금일', '메모']];
    s.forEach((x) => sr.push([x.date, x.project, x.client, x.item, x.supply, x.vat, x.total, x.proof, x.status, x.issued, x.paid, x.memo]));
    sr.push(['', '', '', `합계 ${s.length}건`, sum(s, 'supply'), sum(s, 'vat'), sum(s, 'total'), '', '', '', '', '']);
    const pr = [['일자', '프로젝트', '거래처', '분류', '항목', '공급가액', '부가세', '합계', '증빙', '공제여부', '메모']];
    p.forEach((x) => pr.push([x.date, x.project, x.vendor, x.cat, x.item, x.supply, x.vat, x.total, x.proof, x.deduct, x.memo]));
    pr.push(['', '', '', '', `합계 ${p.length}건`, sum(p, 'supply'), sum(p, 'vat'), sum(p, 'total'), '', '', '']);
    // 분기 합계 (매출세액 - 공제 매입세액)
    const qr = [['분기', '매출 공급가액', '매출세액', '매입 공급가액', '매입세액(공제)', '매입세액(불공제)', '납부 예상 세액']];
    const y = from.slice(0, 4);
    for (let q = 1; q <= 4; q++) {
      const a = `${y}-${String(q * 3 - 2).padStart(2, '0')}-01`, b = monthEnd_(`${y}-${String(q * 3).padStart(2, '0')}`);
      if (b < from || a > to) continue;
      const ss = s.filter((x) => x.date >= a && x.date <= b), pp = p.filter((x) => x.date >= a && x.date <= b);
      const ded = pp.filter((x) => x.deduct !== '불공제'), non = pp.filter((x) => x.deduct === '불공제');
      qr.push([`${y}년 ${q}분기`, sum(ss, 'supply'), sum(ss, 'vat'), sum(pp, 'supply'), sum(ded, 'vat'), sum(non, 'vat'), sum(ss, 'vat') - sum(ded, 'vat')]);
    }
    if (qr.length > 2) qr.push(['합계', ...[1, 2, 3, 4, 5, 6].map((c) => qr.slice(1).reduce((a, r) => a + r[c], 0))]);
    return { buf: xlsx_([{ name: '매출', rows: sr, money: [4, 5, 6], total: true }, { name: '매입', rows: pr, money: [5, 6, 7], total: true },
      { name: '분기 합계', rows: qr, money: [1, 2, 3, 4, 5, 6], total: qr.length > 2 }]), count: s.length + p.length, title };
  }

  /* ── 저장 (같은 내용이면 건너뜀) */
  function put_(vp, buf, who, out) {
    const r = NASF.saveBuffer(vp, buf, who || SYS);
    out.push({ path: vp, state: r.state, replaced: r.replaced });
  }

  function month(ym, who) {
    if (!/^\d{4}-\d{2}$/.test(String(ym))) throw new Error('월은 YYYY-MM 형식이에요.');
    const out = [], ppl = people_(), cache = new Map(), dir = P.wht(ym);
    const list = paid_(ym), pr = payroll_(ym), rec = rows_('원천세').some((x) => ym_(x['지급연월']) === ym);
    if (list.length) put_(`${dir}/${ym}_지급대장.xlsx`, xlsx_([ledgerSheet_(list, ppl, cache, '지급대장 ' + ym)]), who, out);
    if (list.length || pr.length || rec) put_(`${dir}/${ym}_원천세_요약.xlsx`, whtSummary_(ym), who, out);
    const warn = [];
    for (const type of ['biz', 'other']) {
      const rows = statementRows_(ym, type, ppl, cache);
      if (!rows.length) continue;
      rows.filter((r) => !r.rrn).forEach((r) => warn.push(`${r.name} — 주민등록번호를 열지 못했어요`));
      put_(`${dir}/세무사 제출용/간이지급명세서_${type === 'other' ? '기타소득' : '사업소득'}_${ym}.xlsx`, statementXlsx_(ym, type, rows), who, out);
    }
    if (pr.length) put_(`${P.pay(ym.slice(0, 4))}/${ym}_급여대장.xlsx`, payrollXlsx_(ym, pr), who, out);
    return { ok: true, kind: '원천세·급여', ym, files: out, empty: !out.length, warnings: warn.length ? warn : undefined };
  }
  function sales(year, who) {
    const y = String(year); if (!/^\d{4}$/.test(y)) throw new Error('연도는 YYYY 형식이에요.');
    const out = [], x = salesXlsx_(`${y}-01-01`, `${y}-12-31`);
    if (x.count) put_(`${P.sales(y)}/${y}_매출매입.xlsx`, x.buf, who, out);
    return { ok: true, kind: '매출매입', year: y, files: out, empty: !out.length };
  }
  function vat(year, q, who) {
    const y = String(year), n = Number(q); if (!/^\d{4}$/.test(y) || !(n >= 1 && n <= 4)) throw new Error('연도·분기(1~4)를 확인해 주세요.');
    const out = [], x = salesXlsx_(`${y}-${String(n * 3 - 2).padStart(2, '0')}-01`, monthEnd_(`${y}-${String(n * 3).padStart(2, '0')}`));
    if (x.count) put_(`${P.sales(y)}/${y}-${n}분기_부가세자료.xlsx`, x.buf, who, out);
    return { ok: true, kind: '부가세', year: y, quarter: n, files: out, empty: !out.length };
  }
  function year(yy, who) {
    const y = String(yy); if (!/^\d{4}$/.test(y)) throw new Error('연도는 YYYY 형식이에요.');
    const out = [], ppl = people_(), cache = new Map(), dir = P.year(y);
    const months = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`);
    const all = months.flatMap((m) => paid_(m));
    if (all.length) put_(`${dir}/${y}_지급대장(연간).xlsx`, xlsx_([ledgerSheet_(all, ppl, cache, `지급대장 ${y}`)]), who, out);
    const prAll = months.flatMap((m) => payroll_(m).map((r) => Object.assign({ ym: m }, r)));
    if (prAll.length) {
      const rows = [['지급연월', '성명', '구분', '지급액', '소득세', '지방소득세', '국민연금', '건강보험', '장기요양', '고용보험', '실지급액']];
      prAll.forEach((r) => rows.push([r.ym, r.name, r.kind, r.gross, r.tax, r.local, r.np, r.hi, r.ltc, r.ei, r.net]));
      rows.push(['합계', '', '', ...['gross', 'tax', 'local', 'np', 'hi', 'ltc', 'ei', 'net'].map((k) => sum(prAll, k))]);
      put_(`${dir}/${y}_급여대장(연간).xlsx`, xlsx_([{ name: `급여 ${y}`, rows, money: [3, 4, 5, 6, 7, 8, 9, 10], total: true }]), who, out);
    }
    const wr = [['지급연월', '근로 인원', '근로 지급액', '근로 소득세', '사업 인원', '사업 지급액', '사업 소득세', '기타 인원', '기타 지급액', '기타 소득세', '소득세 합계', '지방소득세', '홈택스', '위택스']];
    rows_('원천세').filter((r) => ym_(r['지급연월']).startsWith(y)).sort((a, b) => ym_(a['지급연월']).localeCompare(ym_(b['지급연월']))).forEach((r) => {
      const n = (k) => Number(r[k]) || 0;
      wr.push([ym_(r['지급연월']), n('근로소득인원'), n('근로소득지급액'), n('근로소득세'), n('사업소득인원'), n('사업소득지급액'), n('사업소득세'),
        n('기타소득인원'), n('기타소득지급액'), n('기타소득세'), n('소득세합계'), n('지방소득세'), fmt_(r['홈택스신고일']), fmt_(r['위택스신고일'])]);
    });
    if (wr.length > 1) { wr.push(['합계', ...Array.from({ length: 11 }, (_, i) => wr.slice(1).reduce((a, r) => a + (Number(r[i + 1]) || 0), 0)), '', '']);
      put_(`${dir}/${y}_원천세(연간요약).xlsx`, xlsx_([{ name: `원천세 ${y}`, rows: wr, money: [2, 3, 5, 6, 8, 9, 10, 11], total: true }]), who, out); }
    const x = salesXlsx_(`${y}-01-01`, `${y}-12-31`);
    if (x.count) put_(`${dir}/${y}_매출매입.xlsx`, x.buf, who, out);
    return { ok: true, kind: '법인세 준비자료', year: y, files: out, empty: !out.length };
  }
  function upload(b, who) {
    const ym = String(b.ym || '');
    if (!/^\d{4}-\d{2}$/.test(ym)) throw new Error('어느 달 서류인지(YYYY-MM) 골라 주세요.');
    const ext = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' }[String(b.type)];
    if (!ext) throw new Error('PDF · JPG · PNG 만 올릴 수 있어요.');
    const buf = Buffer.from(String(b.data || ''), 'base64');
    if (!buf.length || buf.length > 9 * 1024 * 1024) throw new Error('파일이 비었거나 너무 커요 (9MB까지).');
    let name = String(b.name || '').normalize('NFC').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 80) || '서류';
    const r = NASF.saveBuffer(`${P.wht(ym)}/${name}${ext}`, buf, who, { rename: true });
    return { ok: true, path: r.path, state: r.state };
  }

  /* ── 자동 실행 */
  function logRun_(label, r) {
    const files = (r.files || []).filter((f) => f.state !== '같음');
    try { append_('NAS기록', [nowStr_(), '허브 자동', '세무자료 ' + label, (r.files || []).map((f) => f.path).join(' | ').slice(0, 900), '', 'OK', `${files.length}개 저장 · ${(r.files || []).length - files.length}개 같음`]); } catch {}
  }
  function safe_(label, fn) {
    try { const r = fn(); logRun_(label, r); return r; }
    catch (e) { console.error('[taxdoc]', label, e.message); try { append_('NAS기록', [nowStr_(), '허브 자동', '세무자료 ' + label, '', '', '실패', String(e.message || e).slice(0, 300)]); } catch {} return { ok: false, error: String(e.message || e) }; }
  }
  function tick() {
    if (!NASF.ready() || !NASF.shares().some((s) => s.name === SHARE)) return;
    const now = kst_(), y = now.slice(0, 4), m = now.slice(5, 7), d = Number(now.slice(8, 10)), cur = `${y}-${m}`;
    if (d >= 5 && cfgGet_('taxdoc_month') !== cur) {
      const pm = prevMonth_(cur);
      safe_('월간 ' + pm, () => month(pm));
      safe_('매출매입 ' + pm.slice(0, 4), () => sales(pm.slice(0, 4)));
      if (['01', '04', '07', '10'].includes(m)) { const q = Math.ceil(Number(pm.slice(5)) / 3); safe_(`부가세 ${pm.slice(0, 4)}-${q}Q`, () => vat(pm.slice(0, 4), q)); }
      cfgSet_('taxdoc_month', cur);
    }
    if (m === '01' && d >= 10 && cfgGet_('taxdoc_year') !== y) {
      safe_('연간 ' + (Number(y) - 1), () => year(Number(y) - 1));
      cfgSet_('taxdoc_year', y);
    }
  }
  /** 허브에서 신고 완료·급여 저장할 때 — 응답은 먼저 돌려주고 뒤에서 */
  function later(label, fn) { setTimeout(() => { if (NASF.ready()) safe_(label, fn); }, 1500); }
  setInterval(tick, 30 * 60e3); setTimeout(tick, 20e3);

  function rpc(a, b, who) {
    if (a === 'taxdoc.upload') return upload(b, who);
    if (a === 'taxdoc.status') return { ok: true, share: SHARE, ready: NASF.ready() && NASF.shares().some((s) => s.name === SHARE),
      lastMonth: cfgGet_('taxdoc_month') || '', lastYear: cfgGet_('taxdoc_year') || '',
      log: rows_('NAS기록').filter((r) => String(r['동작']).startsWith('세무자료')).slice(-10).reverse()
        .map((r) => ({ at: r['시각'], act: r['동작'], result: r['결과'], note: r['메모'] })) };
    const k = String(b.kind || 'month');
    if (k === 'month') return month(String(b.ym), who);
    if (k === 'sales') return sales(b.year, who);
    if (k === 'vat') return vat(b.year, b.q, who);
    if (k === 'year') return year(b.year, who);
    if (k === 'all') { const ym = String(b.ym); return { ok: true, results: [month(ym, who), sales(ym.slice(0, 4), who)] }; }
    throw new Error('kind 는 month · sales · vat · year · all 중 하나예요.');
  }
  return { rpc, later, month, sales, vat, year, tick, xlsx_, SHARE };
})();


/* 홈 날씨 (1.39.0) — Open-Meteo (열쇠 없음). 안동 하나만, 1시간 기억
   shortcut: 위치 고정(안동). 촬영지 날씨는 회차 주소 → 좌표 변환이 필요할 때 추가 */
const WX = { at: 0, data: null };
async function weather_() {
  if (WX.data && Date.now() - WX.at < 3600e3) return WX.data;
  const u = 'https://api.open-meteo.com/v1/forecast?latitude=36.5684&longitude=128.7294&timezone=Asia%2FSeoul&forecast_days=8'
    + '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max';
  const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('날씨를 불러오지 못했어요.');
  const j = await r.json(), d = j.daily;
  WX.data = { ok: true, place: '안동', now: Math.round(j.current.temperature_2m), code: j.current.weather_code,
    days: d.time.map((t, i) => ({ date: t, code: d.weather_code[i], hi: Math.round(d.temperature_2m_max[i]), lo: Math.round(d.temperature_2m_min[i]), pop: d.precipitation_probability_max[i] })) };
  WX.at = Date.now();
  return WX.data;
}

// DI컴퓨터 켜기. 홈어시스턴트는 받을 자동화가 없어도 200 을 주므로 ok 는 '홈어시스턴트가 응답함'까지만 뜻함
async function pcWake_() {
  try {
    const r = await fetch(HA_URL + '/api/webhook/di_wake', { method: 'POST', signal: AbortSignal.timeout(8000) });
    if (r.ok) return { ok: true };
  } catch {}
  return { ok: false, error: '홈어시스턴트에 연결할 수 없어요.' };
}

const READ_ONLY = ['bootstrap', 'me', 'paper.list', 'review.videos', 'delivery.dir', 'envelope', 'envelopes', 'unlock', 'user.list',
                   'recovery.status', 'calendar.check', 'log.list', 'folder.list', 'scripter.list', 'scripter.csv', 'scripter.log', 'scripter.summary', 'scripter.orphans', 'project.history', 'upload.links', 'upload.message',
                   'proposal.list', 'proposal.get', 'proposal.folders', 'proposal.message', 'quote.list', 'quote.link'];

async function rpc_(b) {
  const who = b._who || {};
  const a = String(b.action || '');
  if (!who.user || !who.role) return { ok: false, error: '로그인이 필요합니다.' };
  // 권한은 요청할 때마다 QNAP 그룹을 다시 봅니다 (그룹에서 빼면 바로 막힘)
  const role = roleOf_(who.user);
  if (!role) return { ok: false, error: '허브 사용 권한이 없어졌습니다. 관리자에게 문의하세요.', relogin: true };
  who.role = role;
  if (role !== 'admin' && PD_ALLOWED.indexOf(a) < 0) {
    return { ok: false, error: '이 기능은 관리자만 사용할 수 있습니다.' };
  }
  if (a === 'shoot.import') {
    const r = await GCAL.importShoots(b.projectId);
    if (r.ok) GCAL.later();
    log_(who.user, role, a, b._ip, r.ok);
    return r;
  }
  // NAS 파일 (관리자만 — PD_ALLOWED 에 없어서 위에서 이미 걸러짐)
  // 자료 찾기 (관리자·PD)
  if (a.startsWith('find.')) {
    let r;
    try { r = await FINDX.rpc(a, b, who, role); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
    if (a === 'find.link' && b.mode !== 'view') log_(who.user, role, a, b._ip, r && r.ok);
    return r;
  }
  if (a.startsWith('nas.')) {
    let r;
    try { r = await NASF.rpc(a, b, who); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
    if (!['nas.list', 'nas.find', 'nas.info', 'nas.read', 'nas.jobs', 'nas.trash.list', 'nas.log'].includes(a)) log_(who.user, role, a, b._ip, r && r.ok);
    return r;
  }
  // 세무 자료 → MGRM-Doc (관리자만)
  if (a.startsWith('taxdoc.')) {
    let r;
    try { r = TAXDOC.rpc(a, b, who); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
    if (a !== 'taxdoc.status') log_(who.user, role, a, b._ip, r && r.ok);
    return r;
  }
  if (a === 'pc.wake') {                                          // DI컴퓨터 켜기 (관리자만 — PD_ALLOWED 에 없음)
    const r = await pcWake_();
    log_(who.user, role, a, b._ip, r.ok);
    return r;
  }
  if (a === 'contacts.sync') {                                    // 구글 연락처 지금 동기화 (관리자만 — PD_ALLOWED 에 없음)
    try { return await GCONTACTS.tick(b.full ? 'full' : true); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  }
  if (a === 'taxmail.check') {
    try { return await TAXMAIL.tick(true); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  }
  if (a === 'weather') {
    try { return await weather_(); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  }
  if (a === 'calendar.agenda') {
    try { return await GCAL.agenda(b); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  }
  if (a === 'calendar.sync' || a === 'calendar.check') {
    return GCAL.ready() ? (a === 'calendar.check' ? GCAL.check() : GCAL.syncAll(b.events || []))
                        : calendarRelay_(a, b);
  }
  // 견적서를 서버에서 만들 때 (Claude 커넥터) — PDF 는 트랜잭션 밖에서 만들고, 저장은 아래 그대로
  if (a === 'quote.save' && b.render && !b.pdf) {
    try { await QUOTEPDF.prepare(b); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  }
  const run = () => admin_(a, b, who);
  const res = READ_ONLY.includes(a) ? run() : tx_(run);
  // 프로젝트·작업이 바뀌면 캘린더를 뒤에서 조용히 맞춥니다 (직접 연동일 때만)
  if (res && res.ok && /^(project|task|folder|shoot|payment|payroll|wht)\./.test(a) && a !== 'folder.list' && a !== 'shoot.gear') GCAL.later();
  // 연락처가 바뀌면 구글 연락처도 뒤에서 맞춤 (1.32.0)
  if (res && res.ok && /^(person\.(save|delete|add|update)|contact\.delete|vendor\.(contact|add|delete))$/.test(a)) GCONTACTS.later();
  // 신고 완료 기록·급여 저장 → 그 달 세무 자료를 MGRM-Doc 에 다시 저장 (뒤에서)
  if (res && res.ok) {
    const ym = a === 'wht.save' ? String(b.payYm || '') : (a === 'payment.markReported' || a === 'payroll.save') ? String(b.ym || '') : '';
    if (/^\d{4}-\d{2}$/.test(ym)) TAXDOC.later(`${a} ${ym}`, () => TAXDOC.month(ym, { name: who.name || who.user, user: who.user }));
  }
  if (!READ_ONLY.includes(a) || a === 'envelope' || a === 'envelopes' || a === 'unlock') {
    log_(who.user, role, a, b._ip, res && res.ok);
  }
  return res;
}

/* 구글 캘린더 연동은 당분간 기존 앱스스크립트를 통해 보냅니다.
   (NAS 에서 구글 캘린더에 직접 쓰려면 구글 로그인 설정이 따로 필요해서)
   이사할 때 옮겨 온 예전 관리자 토큰(gasAuth)으로 앱스스크립트에 대신 요청합니다. */
const GAS_URL = process.env.GAS_URL || '';
function calendarRelay_(a, b) {
  const key = cfgGet_('gasAuth');
  if (!GAS_URL || !key) {
    return Promise.resolve(a === 'calendar.check'
      ? { ok: true, found: false, error: '캘린더 연동이 아직 설정되지 않았습니다.', names: [] }
      : { ok: false, error: '캘린더 연동이 아직 설정되지 않았습니다.' });
  }
  const body = JSON.stringify({ action: a, key, events: b.events || [] });
  return new Promise((resolve) => {
    const go = (url, hops) => {
      const u = new URL(url);
      const req = https.request(u, { method: hops ? 'GET' : 'POST', timeout: 60000,
        headers: hops ? {} : { 'Content-Type': 'text/plain;charset=utf-8',
                               'Content-Length': Buffer.byteLength(body) } }, (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && hops < 3) {
          res.resume(); return go(res.headers.location, hops + 1);
        }
        let t = ''; res.on('data', (c) => { t += c; });
        res.on('end', () => { try { resolve(JSON.parse(t)); }
          catch { resolve({ ok: false, error: '캘린더 서버 응답을 읽지 못했습니다.' }); } });
      });
      req.on('error', (e) => resolve({ ok: false, error: '캘린더 서버 연결 실패: ' + e.message }));
      req.on('timeout', () => req.destroy(new Error('시간 초과')));
      req.end(hops ? undefined : body);
    };
    go(GAS_URL, 0);
  });
}

/** 회차 입력값 정리 */
function shootIn_(b) {
  const no = String(b.no === undefined ? '' : b.no).replace(/회차|\s/g, '');
  const date = String(b.date || '').trim();
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`${no}회차 날짜는 2026-11-18 형식이어야 해요.`);
  return { '회차': no, '날짜': date, '장소': String(b.place || '').trim(), '주소': String(b.addr || '').trim(),
    '집합': String(b.call || '').trim(), '내용': String(b.note || '').trim(),
    '상태': b.status === '취소' ? '취소' : '' };
}

function normCode_(v) {
  const c = String(v || '').trim().toUpperCase();
  if (c && !/^[A-Z0-9]{2,6}$/.test(c)) throw new Error('프로젝트 코드는 영문 대문자·숫자 2~6글자로 적어 주세요.');
  return c;
}

function byId_(name, id) { return rows_(name).find((r) => Number(r.ID) === Number(id)); }

/* ══════════════ 프로젝트 방 2·3단계 (1.26.0) — 돈 기록 잇기 · 기록
   매출·매입·지급의 '프로젝트ID' : 숫자면 그 프로젝트, 비면 '프로젝트' 이름이 같은 프로젝트, -1 은 '어느 프로젝트에도 안 묶음' */
const won_ = (n) => (Math.round(Number(n) || 0)).toLocaleString('ko-KR');
const nfc_ = (x) => String(x || '').trim().normalize('NFC');
function projIdByName_(name) {
  const n = nfc_(name);
  if (!n) return 0;
  const r = rows_('프로젝트').find((p) => nfc_(p['이름']) === n);
  return r ? Number(r['ID']) : 0;
}
function pidMapper_() {
  const m = {};
  rows_('프로젝트').forEach((p) => { const n = nfc_(p['이름']); if (n && !m[n]) m[n] = Number(p['ID']); });
  return (r) => { const v = Number(r['프로젝트ID']) || 0; return v > 0 ? v : v < 0 ? null : (m[nfc_(r['프로젝트'])] || null); };
}
/** 저장할 프로젝트ID — 화면이 보낸 값 우선 · 이름이 그대로면 예전 값 · 이름이 바뀌었으면 이름으로 찾기 */
function pidIn_(b, old) {
  if (b.projectId !== undefined && b.projectId !== null && b.projectId !== '') return Number(b.projectId) > 0 ? Number(b.projectId) : -1;
  if (old && nfc_(old['프로젝트']) === nfc_(b.project)) return old['프로젝트ID'] === undefined ? '' : old['프로젝트ID'];
  return projIdByName_(b.project) || '';
}
/** 기록 한 줄 (허브에서 한 일 중 날짜가 따로 남지 않는 것만 — 나머지는 볼 때 모음) */
const HIST_ADMIN = ['예산', '리뷰', '납품', '테이크', '사람', '시안'];
function hist_(pid, who, kind, text) {
  pid = Number(pid);
  if (!(pid > 0) || !text) return;
  append_('프로젝트기록', { 'ID': nextId_('프로젝트기록'), '프로젝트ID': pid, '시각': nowStr_(),
    '누가': (who && (who.name || who.user)) || '', '종류': kind, '내용': String(text).slice(0, 300) });
}
const PLAN_CATS = ['인건비', '장비·렌탈', '외주·기타'];
function planIn_(v) {
  const list = Array.isArray(v) ? v : [];
  return PLAN_CATS.map((cat) => { const x = list.find((y) => y && y.cat === cat); return { cat, amount: Math.max(0, Math.round(Number(x && x.amount) || 0)) }; });
}
/** 돈 기록을 프로젝트에 묶기·떼기 */
function budgetLink_(b, who) {
  const T = { sales: ['매출', '세금계산서'], purchase: ['매입', '매입'], payment: ['지급', '인건비 지급'] }[b.kind];
  if (!T) return { ok: false, error: '알 수 없는 종류예요.' };
  const r = byId_(T[0], b.id);
  if (!r) return { ok: false, error: '기록을 찾지 못했어요.' };
  const pid = Number(b.projectId) || 0;
  const p = pid > 0 ? byId_('프로젝트', pid) : null;
  if (pid > 0 && !p) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
  const oldPid = pidMapper_()(r);
  const label = T[0] === '지급' ? `${r['성명']} ${won_(r['지급액'])}원` : T[0] === '매출' ? `${r['항목'] || r['거래처']} ${won_(r['공급가액'])}원` : `${r['거래처']} ${r['항목'] || ''} ${won_(r['공급가액'])}원`;
  patch_(r, p ? { '프로젝트ID': pid, '프로젝트': String(p['이름']) } : { '프로젝트ID': -1 });
  if (p) hist_(pid, who, '예산', `${T[1]} 연결 · ${label}`);
  if (oldPid && oldPid !== pid) hist_(oldPid, who, '예산', `${T[1]} 떼어냄 · ${label}`);
  return { ok: true };
}

/* ══════════════ 연락처 · 사람 (1.27.0) ══════════════
   사람은 연락처에 한 번만. 프로젝트 방 '사람' 탭에서 연결하고, 테이크 체크는 거기서 켠 사람만 명단에 들어감.
   원천징수(인력)의 계좌·주민번호는 그대로 잠가 두고 여기선 인력ID 로만 이어 둠. */
const PEOPLE = (() => {
  const nk = (v) => String(v || '').normalize('NFC').replace(/\s+/g, '').toLowerCase();
  const nco = (v) => String(v || '').replace(/\(주\)|㈜|주식회사|\(유\)|유한회사|\s+/g, '').toLowerCase();
  const map = (r) => ({ id: Number(r['ID']), name: String(r['이름'] || ''), org: String(r['소속'] || ''), phone: String(r['전화'] || ''),
    email: String(r['메일'] || ''), vendorId: Number(r['거래처ID']) || 0, staffId: Number(r['인력ID']) || 0, memo: String(r['메모'] || '') });
  function add(o) {
    const id = nextId_('사람');
    append_('사람', Object.assign({ 'ID': id, '이름': '', '소속': '', '전화': '', '메일': '', '거래처ID': '', '인력ID': '', '메모': '', '등록일': nowStr_() }, o));
    return byId_('사람', id);
  }
  function link(pid, sid, role, side) {
    if (rows_('프로젝트사람').some((x) => Number(x['프로젝트ID']) === Number(pid) && Number(x['사람ID']) === Number(sid))) return false;
    append_('프로젝트사람', { 'ID': nextId_('프로젝트사람'), '프로젝트ID': Number(pid), '사람ID': Number(sid), '맡은일': String(role || '').slice(0, 40),
      '쪽': side === '클라이언트' ? '클라이언트' : '스태프', '등록일': nowStr_() });
    return true;
  }
  /** 인력·거래처 담당·테이크 체크 명단 중 아직 사람이 없는 것을 이어 붙임 (처음 한 번은 프로젝트 연결까지) */
  function sync() {
    const ppl = rows_('사람'), staff = rows_('인력'), vend = rows_('거래처'), mem = rows_('스크립터명단');
    const byStaff = new Set(ppl.map((r) => Number(r['인력ID'])).filter(Boolean));
    const byVend = new Set(ppl.map((r) => Number(r['거래처ID'])).filter(Boolean));
    const first = !cfgGet_('사람이사');
    const need = staff.some((r) => String(r['성명'] || '').trim() && !byStaff.has(Number(r['ID'])))
      || vend.some((r) => String(r['담당자'] || '').trim() && !byVend.has(Number(r['ID'])))
      || mem.some((r) => !Number(r['사람ID'])) || first;
    if (!need) return;
    tx_(() => {
      const all = rows_('사람');
      const find = (name, org) => all.find((r) => nk(r['이름']) === nk(name) && (!org || !String(r['소속'] || '') || nco(r['소속']) === nco(org)));
      const put = (name, set) => {
        let r = find(name, set['소속']);
        if (!r) { r = add(Object.assign({ '이름': String(name).trim() }, set)); all.push(r); return r; }
        const fill = {}; Object.keys(set).forEach((k) => { if (set[k] && !String(r[k] || '')) fill[k] = set[k]; });
        if (Object.keys(fill).length) patch_(r, fill);
        return r;
      };
      rows_('인력').forEach((r) => { const n = String(r['성명'] || '').trim(); if (n && !byStaff.has(Number(r['ID']))) put(n, { '인력ID': Number(r['ID']) }); });
      rows_('거래처').forEach((r) => { const n = String(r['담당자'] || '').trim(); if (n && !byVend.has(Number(r['ID'])))
        put(n, { '소속': String(r['상호'] || ''), '전화': String(r['전화'] || ''), '메일': String(r['이메일'] || ''), '거래처ID': Number(r['ID']) }); });
      const pages = {}; rows_('스크립터').forEach((r) => { pages[String(r['키']).trim()] = Number(r['프로젝트ID']) || 0; });
      rows_('스크립터명단').filter((r) => !Number(r['사람ID'])).forEach((m) => {
        const p = put(String(m['이름'] || ''), { '소속': String(m['소속'] || '') });
        patch_(m, { '사람ID': Number(p['ID']) });
        const pid = pages[String(m['키']).trim()];
        if (pid) link(pid, p['ID'], String(m['역할']) === 'scripter' ? '스크립터' : '', '스태프');
      });
      if (first) {
        // 처음 한 번: 지급한 프리랜서 → 그 프로젝트 스태프, 거래처 담당 → 그 회사 프로젝트 클라이언트
        const pidOf = pidMapper_(), people = rows_('사람');
        rows_('지급').forEach((r) => { const pid = pidOf(r); const p = people.find((x) => Number(x['인력ID']) === Number(r['인력ID']));
          if (pid && p) link(pid, p['ID'], String(r['역할'] || ''), '스태프'); });
        rows_('프로젝트').forEach((pr) => { const c = nco(pr['클라이언트']); if (!c) return;
          people.filter((x) => Number(x['거래처ID']) && nco(x['소속']) === c).forEach((x) => link(pr['ID'], x['ID'], '담당', '클라이언트')); });
        cfgSet_('사람이사', nowStr_());
      }
    });
  }
  function list() {
    try { sync(); } catch (e) { console.error('[사람] 이어 붙이기', e.message); }
    const take = new Set(rows_('스크립터명단').map((r) => Number(r['사람ID'])).filter(Boolean));
    return rows_('사람').map((r) => { const o = map(r);
      o.tags = [o.staffId ? '프리랜서' : '', o.vendorId ? '거래처 담당' : '', take.has(o.id) || (!o.staffId && !o.vendorId) ? '현장 스태프' : ''].filter(Boolean);
      return o; });
  }
  const links = () => rows_('프로젝트사람').map((r) => ({ id: Number(r['ID']), projectId: Number(r['프로젝트ID']), personId: Number(r['사람ID']),
    role: String(r['맡은일'] || ''), side: String(r['쪽'] || '스태프') }));
  /** 테이크 체크 켜기·끄기 — 프로젝트의 테이크 체크 페이지 명단에 그 사람을 넣거나 막음 */
  function take(b) {
    const person = byId_('사람', b.personId);
    if (!person) return { ok: false, error: '사람을 찾지 못했어요.' };
    let page = rows_('스크립터').find((r) => Number(r['프로젝트ID']) === Number(b.projectId));
    if (!page && b.on) {
      if (!b.create) return { ok: false, needPage: true, error: '이 프로젝트에 테이크 체크 페이지가 없어요.' };
      const j = SCRIPTER.admin('scripter.save', { projectId: b.projectId });
      if (!j.ok) return j;
      page = rows_('스크립터').find((r) => String(r['키']).trim() === j.key);
    }
    if (!page) return { ok: true };
    const key = String(page['키']).trim();
    const list = rows_('스크립터명단').filter((r) => String(r['키']).trim() === key);
    let m = list.find((r) => Number(r['사람ID']) === Number(b.personId)) || list.find((r) => !Number(r['사람ID']) && nk(r['이름']) === nk(person['이름']));
    if (!b.on) { if (m) patch_(m, { '활성': false }); return { ok: true, key }; }
    if (m) { patch_(m, { '활성': true, '사람ID': Number(b.personId) }); return { ok: true, key, mid: Number(m['ID']) }; }
    const j = SCRIPTER.admin('scripter.member.save', { key, name: person['이름'], org: person['소속'], role: b.role === 'scripter' ? 'scripter' : 'viewer' });
    if (!j.ok) return j;
    const nm = rows_('스크립터명단').find((r) => Number(r['ID']) === Number(j.id));
    if (nm) patch_(nm, { '사람ID': Number(b.personId) });
    return { ok: true, key, mid: j.id };
  }
  function admin(a, b, who) {
    if (a === 'person.save') {
      const name = String(b.name || '').trim().slice(0, 40);
      if (!name) return { ok: false, error: '이름을 적어 주세요.' };
      const set = { '이름': name, '소속': String(b.org || '').trim().slice(0, 40), '전화': String(b.phone || '').trim().slice(0, 30),
        '메일': String(b.email || '').trim().slice(0, 80), '거래처ID': Number(b.vendorId) || '', '메모': String(b.memo || '').slice(0, 500) };
      if (b.id) { const r = byId_('사람', b.id); if (!r) return { ok: false, error: '사람을 찾지 못했어요.' }; patch_(r, set); return { ok: true, id: Number(b.id) }; }
      const r = add(set);
      return { ok: true, id: Number(r['ID']) };
    }
    if (a === 'person.delete') {
      const r = byId_('사람', b.id); if (!r) return { ok: true };
      rows_('프로젝트사람').filter((x) => Number(x['사람ID']) === Number(b.id)).forEach(remove_);
      rows_('스크립터명단').filter((x) => Number(x['사람ID']) === Number(b.id)).forEach((x) => patch_(x, { '사람ID': '' }));
      remove_(r);
      return { ok: true };
    }
    if (a === 'pp.link') {
      if (!byId_('프로젝트', b.projectId)) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
      const ids = (Array.isArray(b.personIds) ? b.personIds : [b.personId]).map(Number).filter(Boolean);
      const names = [], fails = [];
      ids.forEach((id) => {
        const p = byId_('사람', id); if (!p) return;
        if (link(b.projectId, id, b.role, b.side)) names.push(String(p['이름']));
        if (b.take) { const j = take({ projectId: b.projectId, personId: id, on: true, create: true }); if (!j.ok) fails.push(`${p['이름']}: ${j.error}`); }
      });
      if (names.length) hist_(b.projectId, who, '사람', `${b.side === '클라이언트' ? '클라이언트' : '스태프'} 연결 · ${names.join(', ')}`);
      return { ok: true, linked: names.length, fails };
    }
    if (a === 'pp.save') {
      const r = byId_('프로젝트사람', b.id); if (!r) return { ok: false, error: '연결을 찾지 못했어요.' };
      patch_(r, { '맡은일': b.role === undefined ? undefined : String(b.role || '').slice(0, 40), '쪽': b.side === undefined ? undefined : (b.side === '클라이언트' ? '클라이언트' : '스태프') });
      return { ok: true };
    }
    if (a === 'pp.unlink') {
      const r = byId_('프로젝트사람', b.id); if (!r) return { ok: true };
      const p = byId_('사람', r['사람ID']);
      if (b.takeOff) take({ projectId: r['프로젝트ID'], personId: r['사람ID'], on: false });
      hist_(r['프로젝트ID'], who, '사람', `연결 해제 · ${p ? p['이름'] : ''}`);
      remove_(r);
      return { ok: true };
    }
    if (a === 'pp.take') return take(b);
    return { ok: false, error: 'unknown action' };
  }
  return { list, links, admin, sync };
})();

/** 프로젝트 기록 — 허브 기록 + 코멘트·수령·파일·돈·테이크 체크를 날짜순으로 모음 */
function projectHistory_(b, who) {
  const pid = Number(b.id || b.projectId);
  const pr = byId_('프로젝트', pid);
  if (!pr) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
  const admin = who.role === 'admin', ev = [], t0 = kst_().slice(0, 10);
  const add = (at, kind, text, o) => { at = String(at || '').slice(0, 16); if (at && text) ev.push(Object.assign({ at, kind, text }, o || {})); };
  const byDay = (list, atOf) => { const g = {}; list.forEach((x) => { const at = String(atOf(x) || ''); if (!at) return; const d = at.slice(0, 10); (g[d] = g[d] || []).push(x); g[d].last = !g[d].last || at > g[d].last ? at : g[d].last; }); return g; };

  rows_('프로젝트기록').filter((r) => Number(r['프로젝트ID']) === pid).forEach((r) =>
    add(fmt_(r['시각']), String(r['종류'] || ''), String(r['내용'] || ''), { who: String(r['누가'] || ''), id: Number(r['ID']) }));
  add(fmt_(pr['등록일']), '프로젝트', '프로젝트 등록');

  // 작업 추가 (하루에 한 줄)
  const tg = byDay(rows_('작업').filter((r) => Number(r['프로젝트ID']) === pid), (r) => fmt_(r['등록일']));
  Object.keys(tg).forEach((d) => { const l = tg[d]; add(l.last, '작업', `작업 ${l.length}개 추가`, { sub: l.slice(0, 4).map((r) => r['제목']).join(' · ') + (l.length > 4 ? ' …' : '') }); });
  // 촬영 회차 (지난 날만)
  rows_('회차').filter((r) => Number(r['프로젝트ID']) === pid && String(r['상태']) !== '취소').forEach((r) => {
    const d = ymd_(r['날짜']);
    if (d && d <= t0) add(d, '일정', `${r['회차']}회차 촬영`, { sub: [r['장소'], r['내용']].filter(Boolean).join(' · ').slice(0, 120) });
  });
  // 의뢰 폴더에서 바뀐 파일 (자료 찾기 목록 기준 · 최근 60일)
  const folder = String(pr['폴더'] || '').replace(/^\/+|\/+$/g, '');
  if (folder) {
    try {
      const root = 'MGRM-Qnap/1. 의뢰/' + folder;
      const since = kst_(Date.now() - 60 * 86400e3).slice(0, 10);
      const j = FINDX.search({ dir: root, since, sort: 'new', limit: 200 });
      const files = (j.items || []).filter((x) => !x.isdir);
      const g = {};
      files.forEach((f) => {
        const rel = f.dir.slice(root.length + 1).split('/').slice(0, 2).join('/') || '(맨 위)';
        const k = f.modified.slice(0, 10) + '|' + rel;
        (g[k] = g[k] || []).push(f);
      });
      Object.keys(g).forEach((k) => { const l = g[k], rel = k.split('|')[1];
        add(l.map((f) => f.modified).sort().pop(), '파일', `파일 ${l.length}개 바뀜 · ${rel}`, { sub: l.slice(0, 3).map((f) => f.name).join(' · ') + (l.length > 3 ? ' …' : '') }); });
    } catch {}
  }
  if (admin) {
    // 리뷰 · 코멘트 · 납품 수령
    const revs = rows_('리뷰프로젝트').filter((r) => Number(r['허브프로젝트']) === pid);
    revs.forEach((r) => {
      const k = String(r['키']).trim(), t = `${r['작품명'] || ''} ${r['버전'] || ''}`.trim();
      add(fmt_(r['등록일']), '리뷰', `리뷰 '${t}' 만듦`);
      const cg = byDay(rows_('리뷰코멘트').filter((c) => String(c['프로젝트키']).trim() === k), (c) => fmt_(c['접수시각']));
      Object.keys(cg).forEach((d) => { const l = cg[d];
        add(l.last, '리뷰', `'${t}' 코멘트 ${l.length}개`, { sub: [...new Set(l.map((c) => String(c['작성자'] || '익명')))].join(', ') }); });
      rows_('납품기록').filter((c) => String(c['프로젝트키']).trim() === k).forEach((c) => {
        const nm = `${c['이름']}${c['소속'] ? ` (${c['소속']})` : ''}`;
        add(fmt_(c['최초수령']) || fmt_(c['최근수령']), '납품', `${nm} 님이 납품 파일을 받음`, { sub: String(c['받은파일'] || '').slice(0, 120) });
        if ((Number(c['횟수']) || 0) > 1 && fmt_(c['최근수령']) !== fmt_(c['최초수령'])) add(fmt_(c['최근수령']), '납품', `${nm} 님이 다시 받음 (모두 ${c['횟수']}회)`);
      });
    });
    // 시안 확인 (1.33.0)
    PROP.history(pid, add, byDay);
    // 돈
    const pidOf = pidMapper_();
    rows_('견적서').filter((r) => Number(r['프로젝트ID']) === pid).forEach((r) =>
      add(fmt_(r['등록일']), '예산', `견적서 v${String(r['버전']).padStart(2, '0')} · ${won_(r['합계'])}원`, { who: String(r['작성자'] || '') }));
    rows_('매출').filter((r) => pidOf(r) === pid).forEach((r) => {
      const t = `${r['항목'] || r['거래처'] || '매출'} ${won_(r['공급가액'])}원`;
      if (ymd_(r['발행일'])) add(ymd_(r['발행일']), '예산', `세금계산서 발행 · ${t}`);
      if (ymd_(r['입금일'])) add(ymd_(r['입금일']), '예산', `입금 · ${t}`);
      if (!ymd_(r['발행일']) && !ymd_(r['입금일'])) add(fmt_(r['등록일']) || ymd_(r['일자']), '예산', `받을 돈 기록 (${r['발행상태'] || '발행예정'}) · ${t}`);
    });
    rows_('매입').filter((r) => pidOf(r) === pid).forEach((r) =>
      add(ymd_(r['일자']) || fmt_(r['등록일']), '예산', `매입 · ${r['거래처'] || ''} ${r['항목'] || r['분류'] || ''} ${won_(r['공급가액'])}원`.replace(/\s+/g, ' ')));
    const pg = byDay(rows_('지급').filter((r) => pidOf(r) === pid), (r) => ymd_(r['지급일']) || fmt_(r['등록일']));
    Object.keys(pg).forEach((d) => { const l = pg[d];
      add(d, '예산', `인건비 지급 ${l.length}건 · ${won_(l.reduce((a, r) => a + (Number(r['지급액']) || 0), 0))}원`, { sub: l.map((r) => r['성명']).join(', ') }); });
    // 테이크 체크
    rows_('스크립터').filter((r) => Number(r['프로젝트ID']) === pid).forEach((r) => {
      const k = String(r['키']).trim();
      add(fmt_(r['등록일']), '테이크', `테이크 체크 '${r['작품명'] || ''}' 만듦`);
      const cg = byDay(rows_('스크립터코멘트').filter((c) => String(c['키']).trim() === k), (c) => fmt_(c['작성시각']));
      Object.keys(cg).forEach((d) => { const l = cg[d]; add(l.last, '테이크', `테이크 체크 코멘트 ${l.length}개`, { sub: [...new Set(l.map((c) => String(c['작성자'] || '')))].filter(Boolean).join(', ') }); });
      const vg = byDay(rows_('키컷버전').filter((c) => String(c['키']).trim() === k), (c) => fmt_(c['올린시각']));
      Object.keys(vg).forEach((d) => { const l = vg[d]; add(l.last, '테이크', `키컷 그림 ${l.length}장 올라옴`); });
    });
  }
  const out = ev.filter((e) => admin || !HIST_ADMIN.includes(e.kind))
    .sort((x, y) => y.at.localeCompare(x.at) || (y.id || 0) - (x.id || 0))
    .slice(0, Math.min(500, Number(b.limit) || 300));
  return { ok: true, items: out };
}

function admin_(a, b, who) {
  if (a.startsWith('paper.')) return PAPER.admin(a, b, who);
  if (a.startsWith('proposal.')) return PROP.admin(a, b, who);
  switch (a) {

    case 'me': {
      const out = { ok: true, role: who.role, me: { name: who.name || who.user, userId: who.user } };
      if (who.role === 'admin') Object.assign(out, keystore_());
      else out.pub = '';
      return out;
    }

    case 'unlock': {
      const k = keystore_();
      return { ok: true, keystore: { pub: k.pub, pkcs8: k.pkcs8 } };
    }

    case 'vault.save': {
      const fid = fileCreate_(JSON.stringify(b.envelope));
      if (b.id) {
        const r = byId_('금고', b.id);
        if (r) {
          const old = String(r['봉투ID'] || '');
          patch_(r, { '분류': b.cat || '기타', '이름': b.name || '', '봉투ID': fid,
            '메모': b.memo || '', '수정일': nowStr_() });
          if (old) fileTrash_(old);
          return { ok: true, id: Number(b.id) };
        }
      }
      const id = nextId_('금고');
      append_('금고', [id, b.cat || '기타', b.name || '', fid, b.memo || '', nowStr_(), nowStr_()]);
      return { ok: true, id };
    }

    case 'vault.delete': {
      const r = byId_('금고', b.id);
      if (r) { if (r['봉투ID']) fileTrash_(String(r['봉투ID'])); remove_(r); }
      return { ok: true };
    }

    // 계정은 이제 QNAP 에서 관리합니다. 목록만 보여 줍니다.
    case 'user.list':
      return { ok: true, managedBy: 'qnap', adminGroup: ADMIN_GROUP, staffGroup: STAFF_GROUP,
        users: members_().map((m, i) => ({ id: i + 1, userId: m.userId, name: m.userId,
          role: m.role, mustChange: false, active: true, lastSeen: lastSeen_(m.userId), memo: '' })) };
    case 'user.add': case 'user.reset': case 'user.set': case 'user.delete':
    case 'user.changePassword':
      return { ok: false, error: `계정은 QNAP 제어판 → 사용자에서 관리합니다. ('${ADMIN_GROUP}' / '${STAFF_GROUP}' 그룹)` };

    // 복구 코드는 더 이상 필요 없습니다 (개인키가 NAS 에 안전하게 보관됨)
    case 'recovery.status': return { ok: true, exists: false, issuedAt: '', managedBy: 'nas' };
    case 'recovery.set': case 'recovery.clear':
      return { ok: false, error: '이제 복구 코드가 필요 없습니다. 열쇠는 NAS에 보관됩니다.' };

    case 'log.list': {
      const lim = Math.min(Number(b.limit) || 200, 1000);
      return { ok: true, log: db.prepare('SELECT * FROM log ORDER BY rowid DESC LIMIT ?').all(lim) };
    }

    case 'bootstrap': return who.role === 'admin' ? bootstrapAdmin_(who) : bootstrapPd_(who);

    case 'envelope':
      return { ok: true, envelope: JSON.parse(fileRead_(b.fileId)) };

    case 'envelopes': {
      const out = {};
      (b.fileIds || []).slice(0, 200).forEach((id) => {
        try { out[id] = JSON.parse(fileRead_(id)); } catch { out[id] = null; }
      });
      return { ok: true, envelopes: out };
    }

    case 'dropFile': {
      fileTrash_(b.fileId);
      const r = rows_('제출함').find((x) => String(x['파일ID']) === String(b.fileId));
      if (r) patch_(r, { '상태': '삭제됨' });
      return { ok: true };
    }

    case 'invite.create':
      append_('초대', [b.token, b.label || '', b.role || '', b.expires || '', nowStr_(), '',
        Number(b.cap) || 1, 0, false]);
      return { ok: true };

    case 'invite.close': {
      const r = rows_('초대').find((x) => String(x['토큰']) === String(b.token));
      if (r) patch_(r, { '차단': b.closed !== false });
      return { ok: true };
    }

    case 'invite.delete': {
      const r = rows_('초대').find((x) => String(x['토큰']) === String(b.token));
      if (r) remove_(r);
      return { ok: true };
    }

    case 'person.add': {
      const fid = fileCreate_(JSON.stringify(b.envelope));
      const id = nextId_('인력');
      append_('인력', [id, b.name, b.role || '', b.bank || '', b.holder || '', b.accMask || '',
        fid, b.industry || '940909', b.consentDate || '', true, nowStr_(), b.incomeType || 'biz', b.fp || '']);
      return { ok: true, id, envFileId: fid };
    }

    case 'person.update': {
      const r = byId_('인력', b.id);
      if (!r) return { ok: true };
      if (b.envelope) {
        const old = String(r['봉투ID'] || '');
        r['봉투ID'] = fileCreate_(JSON.stringify(b.envelope));
        if (old) fileTrash_(old);
      }
      patch_(r, { '성명': b.name, '역할': b.role, '은행': b.bank, '예금주': b.holder,
        '계좌표시': b.accMask, '업종코드': b.industry, '동의일': b.consentDate,
        '소득구분': b.incomeType, '활성': b.active, '지문': b.fp });
      return { ok: true };
    }

    case 'person.delete': {
      const r = byId_('인력', b.id);
      if (r) { if (r['봉투ID']) fileTrash_(String(r['봉투ID'])); remove_(r); }
      return { ok: true };
    }

    case 'vendor.add': {
      const fid = b.envelope ? fileCreate_(JSON.stringify(b.envelope)) : '';
      const id = nextId_('거래처');
      append_('거래처', [id, b.company, b.bizNo || '', b.ceo || '', b.bizType || '', b.bizItem || '',
        b.address || '', b.manager || '', b.email || '', b.bank || '', b.holder || '', b.accMask || '',
        fid, nowStr_(), b.phone || '', b.memo || '', b.kind || '']);
      return { ok: true, id };
    }

    /* 거래처 · 연락처 (1.24.0) — 계좌 봉투는 건드리지 않고 연락처 칸만 */
    case 'vendor.contact': {
      const company = String(b.company || '').trim();
      if (!b.id) {
        if (!company) return { ok: false, error: '상호를 적어 주세요.' };
        if (rows_('거래처').some((r) => String(r['상호']).trim() === company)) return { ok: false, error: '같은 이름의 거래처가 이미 있어요.' };
        const id = nextId_('거래처');
        append_('거래처', { 'ID': id, '상호': company, '사업자번호': b.bizNo || '', '대표자': b.ceo || '', '주소': b.address || '',
          '담당자': b.manager || '', '이메일': b.email || '', '전화': b.phone || '', '메모': b.memo || '', '구분': b.kind || '',
          '봉투ID': '', '등록일': nowStr_() });
        return { ok: true, id };
      }
      const r = byId_('거래처', b.id);
      if (!r) return { ok: false, error: '거래처를 찾지 못했어요.' };
      const set = {};
      [['manager', '담당자'], ['email', '이메일'], ['phone', '전화'], ['memo', '메모'], ['kind', '구분'],
        ['bizNo', '사업자번호'], ['ceo', '대표자'], ['address', '주소']].forEach(([k, h]) => { if (b[k] !== undefined) set[h] = String(b[k]); });
      if (company && company !== String(r['상호'])) {
        if (rows_('거래처').some((x) => x !== r && String(x['상호']).trim() === company)) return { ok: false, error: '같은 이름의 거래처가 이미 있어요.' };
        set['상호'] = company;
      }
      patch_(r, set);
      return { ok: true, id: Number(b.id) };
    }
    case 'vendor.delete': {
      const r = byId_('거래처', b.id);
      if (r) { if (r['봉투ID']) fileTrash_(String(r['봉투ID'])); remove_(r); }
      return { ok: true };
    }

    /* 견적서 (1.24.0) — 브라우저가 만든 PDF 를 의뢰 폴더 00_ADMIN/01_CONTRACT_견적계약 에 저장 */
    case 'upload.links': case 'upload.link': case 'upload.message': case 'upload.close': case 'upload.read': return INBOX.admin(a, b, who);
    case 'quote.save': return QUOTE_save_(b, who);
    case 'quote.import': return QUOTE_import_(b, who);
    case 'quote.list': return QUOTE_list_(b);
    case 'quote.link': return QUOTE_link_(b, who);
    case 'quote.delete': {
      const r = byId_('견적서', b.id);
      if (r) remove_(r);      // 기록만 지움 (NAS 의 PDF 는 남겨 둠)
      return { ok: true };
    }

    /* 촬영 장비 체크 (1.24.0) */
    case 'shoot.gear': {
      const r = byId_('회차', b.id);
      if (!r) return { ok: false, error: '회차를 찾지 못했어요.' };
      const g = b.gear || {};
      const items = (Array.isArray(g.items) ? g.items : []).map((x) => String(x).slice(0, 80)).filter(Boolean).slice(0, 80);
      const ok = (Array.isArray(g.ok) ? g.ok : []).map(String).filter((x) => items.includes(x));
      patch_(r, { '장비': JSON.stringify({ items, ok, by: who.name || who.user, at: nowStr_() }) });
      return { ok: true };
    }
    case 'gear.tpl': {
      const items = (Array.isArray(b.items) ? b.items : []).map((x) => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 80);
      cfgSet_('장비템플릿', JSON.stringify(items));
      return { ok: true, items };
    }

    /* ── 프로젝트 방 2·3단계 (1.26.0) */
    case 'project.history': return projectHistory_(b, who);
    case 'history.note': {
      const t = String(b.text || '').trim();
      if (!t) return { ok: false, error: '내용을 적어 주세요.' };
      if (!byId_('프로젝트', b.projectId)) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
      hist_(b.projectId, who, '메모', t);
      return { ok: true };
    }
    case 'history.delete': {
      const r = byId_('프로젝트기록', b.id);
      if (!r) return { ok: true };
      if (String(r['종류']) !== '메모') return { ok: false, error: '메모만 지울 수 있어요.' };
      if (who.role !== 'admin' && String(r['누가']) !== String(who.name || who.user)) return { ok: false, error: '내가 쓴 메모만 지울 수 있어요.' };
      remove_(r);
      return { ok: true };
    }
    case 'budget.link': return budgetLink_(b, who);
    // 연락처(사람) 지우기는 contact.delete — 'person.delete' 는 위에서 원천징수 인력 지우기라 이름이 겹쳤음 (1.32.0 에서 바로잡음)
    case 'contact.delete': return PEOPLE.admin('person.delete', b, who);
    case 'person.save': case 'pp.link': case 'pp.save': case 'pp.unlink': case 'pp.take':
      return PEOPLE.admin(a, b, who);
    case 'project.plan': {
      const r = byId_('프로젝트', b.id);
      if (!r) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
      const plan = planIn_(b.plan);
      patch_(r, { '예산계획': JSON.stringify(plan) });
      hist_(b.id, who, '예산', `지출 계획 고침 · 합계 ${won_(plan.reduce((a, x) => a + x.amount, 0))}원`);
      return { ok: true, plan };
    }

    case 'project.add': {
      const code = normCode_(b.code);
      const id = nextId_('프로젝트');
      append_('프로젝트', [id, b.name, b.client || '', true, b.stage || '프리', b.start || '',
        b.due || '', Number(b.amount) || 0, b.owner || '', b.memo || '', nowStr_(), code, '']);
      if (b.tasks && b.tasks.length) {
        let tid = nextId_('작업');
        b.tasks.forEach((t, i) => append_('작업',
          [tid++, id, t.stage, t.title, '', '', false, i, nowStr_(), !!t.cal, '', '']));
      }
      const out = { ok: true, id, name: b.name, client: b.client || '' };
      if (b.makeFolder) {
        try {
          out.folder = FOLDER.make({ code, name: b.name, folderName: b.folderName, colorOnly: !!b.colorOnly });
          patch_(byId_('프로젝트', id), { '폴더': out.folder });
        } catch (e) { out.folderError = String(e.message || e); }
      }
      return out;
    }

    case 'folder.list': return { ok: true, ...FOLDER.list(b.year) };

    /* ── 촬영 회차 */
    case 'shoot.save': {
      const s = shootIn_(b);
      if (b.id) {
        const r = byId_('회차', b.id);
        if (!r) return { ok: false, error: '회차를 찾지 못했어요.' };
        patch_(r, s);
        return { ok: true, id: Number(b.id) };
      }
      if (!byId_('프로젝트', b.projectId)) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
      const id = nextId_('회차');
      append_('회차', Object.assign({ 'ID': id, '프로젝트ID': Number(b.projectId), '등록일': nowStr_() }, s));
      return { ok: true, id };
    }

    case 'shoot.delete': {
      (Array.isArray(b.ids) ? b.ids : [b.id]).forEach((id) => {
        const r = byId_('회차', id); if (r) remove_(r);
      });
      return { ok: true };
    }

    /* 스케줄표 붙여넣기 — 회차 번호가 같으면 고치고, 없으면 새로 만듭니다.
       붙여넣기에 없는 기존 회차는 지우지 않고 목록만 돌려줍니다 (지울지는 화면에서 묻기) */
    case 'shoot.bulk': {
      const p = byId_('프로젝트', b.projectId);
      if (!p) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
      if (b.version !== undefined) patch_(p, { '회차표': String(b.version || '') });
      const mine = rows_('회차').filter((r) => Number(r['프로젝트ID']) === Number(b.projectId));
      const byNo = {}; mine.forEach((r) => { byNo[String(r['회차'])] = r; });
      let added = 0, updated = 0;
      const seen = new Set();
      let id = nextId_('회차');
      (b.rows || []).forEach((x) => {
        const s = shootIn_(x);
        if (!s['회차']) return;
        seen.add(s['회차']);
        const r = byNo[s['회차']];
        if (r) {
          if (['날짜', '장소', '주소', '집합', '내용'].some((k) => String(r[k] || '') !== String(s[k] || ''))) {
            delete s['상태']; patch_(r, s); updated++;
          }
        } else {
          append_('회차', Object.assign({ 'ID': id++, '프로젝트ID': Number(b.projectId), '등록일': nowStr_() }, s));
          added++;
        }
      });
      const missing = mine.filter((r) => !seen.has(String(r['회차'])))
        .map((r) => ({ id: Number(r['ID']), no: String(r['회차']), date: ymd_(r['날짜']) }));
      if (added || updated) hist_(b.projectId, who, '일정', `회차표 반영 · 새 회차 ${added} · 바뀐 회차 ${updated}`);
      return { ok: true, added, updated, missing };
    }

    case 'folder.make': {
      const r = byId_('프로젝트', b.id);
      if (!r) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
      if (String(r['폴더'] || '')) return { ok: false, error: '이미 연결된 폴더가 있어요: ' + r['폴더'] };
      const folder = FOLDER.make({ code: String(r['코드'] || ''), name: String(r['이름']),
        folderName: b.folderName, colorOnly: !!b.colorOnly });
      patch_(r, { '폴더': folder });
      hist_(b.id, who, '파일', `의뢰 폴더 만듦 · ${folder}`);
      return { ok: true, folder };
    }

    case 'folder.link': {
      const r = byId_('프로젝트', b.id);
      if (!r) return { ok: false, error: '프로젝트를 찾지 못했어요.' };
      const folder = b.folder ? FOLDER.check(b.folder) : '';
      if (folder !== String(r['폴더'] || '')) hist_(b.id, who, '파일', folder ? `의뢰 폴더 연결 · ${folder}` : '의뢰 폴더 연결 끊음');
      patch_(r, { '폴더': folder });
      return { ok: true, folder };
    }

    case 'project.update': {
      const r = byId_('프로젝트', b.id);
      if (!r) return { ok: true };
      const old = { st: String(r['단계'] || '프리'), due: ymd_(r['마감일']), amt: Number(r['계약금액']) || 0, name: String(r['이름'] || '') };
      patch_(r, { '이름': b.name, '클라이언트': b.client, '단계': b.stage, '시작일': b.start,
        '마감일': b.due, '계약금액': who.role === 'admin' ? b.amount : undefined, '담당': b.owner, '메모': b.memo, '활성': b.active,
        '코드': b.code === undefined ? undefined : normCode_(b.code), '회차표': b.shootVer });
      if (b.stage !== undefined && String(b.stage) !== old.st) hist_(b.id, who, '프로젝트', `단계 ${old.st} → ${b.stage}`);
      if (b.due !== undefined && String(b.due || '') !== old.due) hist_(b.id, who, '프로젝트', `마감일 ${old.due || '없음'} → ${b.due || '없음'}`);
      if (b.amount !== undefined && who.role === 'admin' && (Number(b.amount) || 0) !== old.amt) hist_(b.id, who, '예산', `계약금액 ${won_(old.amt)} → ${won_(b.amount)}원`);
      if (b.name !== undefined && nfc_(b.name) && nfc_(b.name) !== nfc_(old.name)) {
        hist_(b.id, who, '프로젝트', `이름 '${old.name}' → '${b.name}'`);
        // 이름으로만 묶여 있던 돈 기록이 떨어지지 않게 새 이름·ID 로 고정
        ['매출', '매입', '지급'].forEach((n) => rows_(n).forEach((x) => {
          const v = Number(x['프로젝트ID']) || 0;
          if (v === Number(b.id) || (!v && nfc_(x['프로젝트']) === nfc_(old.name))) patch_(x, { '프로젝트ID': Number(b.id), '프로젝트': String(b.name) });
        }));
      }
      return { ok: true };
    }

    case 'project.delete': {
      const r = byId_('프로젝트', b.id);
      if (r) remove_(r);
      rows_('작업').filter((t) => Number(t['프로젝트ID']) === Number(b.id)).forEach(remove_);
      rows_('회차').filter((t) => Number(t['프로젝트ID']) === Number(b.id)).forEach(remove_);
      return { ok: true };
    }

    case 'task.add': {
      const id = nextId_('작업');
      append_('작업', [id, b.projectId, b.stage || '프리', b.title, b.assignee || '', b.due || '',
        false, Number(b.order) || 999, nowStr_(), !!b.cal, b.start || '', b.calName || '']);
      return { ok: true, id };
    }

    case 'task.set': {
      const r = byId_('작업', b.id);
      if (r && b.done !== undefined && !!b.done !== isTrue_(r['완료']))
        hist_(r['프로젝트ID'], who, '작업', `${b.done ? '작업 완료' : '작업 다시 열기'} · ${r['제목']}`);
      if (r) patch_(r, { '완료': b.done === undefined ? undefined : !!b.done, '제목': b.title,
        '담당': b.assignee, '마감일': b.due, '캘린더': b.cal === undefined ? undefined : !!b.cal,
        '시작일': b.start, '캘린더이름': b.calName });
      return { ok: true };
    }

    case 'task.order': {   // 작업 순서 (1.34.0) — ids 차례대로 순서 1, 2, 3… · stage 가 오면 그 단계로 옮김
      const STG = ['프리', '프로덕션', '포스트'];
      if (b.stage && !STG.includes(b.stage)) return { ok: false, error: '단계는 프리·프로덕션·포스트 중 하나예요.' };
      (b.ids || []).forEach((id, i) => {
        const r = byId_('작업', id);
        if (!r || (b.projectId && Number(r['프로젝트ID']) !== Number(b.projectId))) return;
        if (b.stage && r['단계'] !== b.stage) hist_(r['프로젝트ID'], who, '작업', `작업 단계 옮김 · ${r['제목']} (${r['단계']} → ${b.stage})`);
        patch_(r, { '순서': i + 1, '단계': b.stage || undefined });
      });
      return { ok: true };
    }

    case 'task.delete': {
      const r = byId_('작업', b.id);
      if (r) { hist_(r['프로젝트ID'], who, '작업', `작업 지움 · ${r['제목']}`); remove_(r); }
      return { ok: true };
    }

    case 'payment.add': {
      const id = nextId_('지급');
      append_('지급', [id, b.personId, b.name, String(b.payDate || ''), String(b.ym || ''),
        b.project || '', b.role || '', b.gross, b.incomeTax, b.localTax, b.net, !!b.isSmall,
        b.status || '지급완료', b.memo || '', nowStr_(), b.incomeType || 'biz', Number(b.base) || 0, pidIn_(b, null)]);
      return { ok: true, id };
    }

    case 'payment.delete': {
      const r = byId_('지급', b.id);
      if (r) remove_(r);
      return { ok: true };
    }

    case 'payment.markReported':
      // by:'pay' = 간이지급명세서처럼 지급일의 달 기준 (지급일이 비면 귀속월). 예전 화면은 귀속월로 보냄
      rows_('지급').forEach((r) => {
        const m = b.by === 'pay' ? (ymd_(r['지급일']).slice(0, 7) || ym_(r['귀속월'])) : ym_(r['귀속월']);
        if (m === String(b.ym) && String(r['상태']) !== '예정') patch_(r, { '상태': '신고완료' });
      });
      return { ok: true };

    case 'board.add': {
      const id = nextId_('게시판');
      append_('게시판', [id, b.cat || '일반', b.title, b.body || '',
        b.author || who.name || who.user, nowStr_(), '', !!b.pinned]);
      return { ok: true, id };
    }

    case 'board.delete': {
      const r = byId_('게시판', b.id);
      if (r) remove_(r);
      return { ok: true };
    }

    case 'board.pin': {
      const r = byId_('게시판', b.id);
      if (r) patch_(r, { '고정': !!b.pinned });
      return { ok: true };
    }

    case 'sales.save': {
      const row = [null, b.date, b.project || '', b.client || '', b.item || '',
        Number(b.supply) || 0, Number(b.vat) || 0, Number(b.total) || 0, b.status || '발행예정',
        b.issuedAt || '', b.paidAt || '', b.proof || '세금계산서', b.memo || '', nowStr_()];
      const r = b.id ? byId_('매출', b.id) : null;
      row[14] = pidIn_(b, r);
      row[15] = r ? (r['승인번호'] || '') : ''; row[16] = r ? (r['사업자번호'] || '') : String(b.bizNo || '');
      if (r) {
        row[0] = Number(b.id); row[13] = r['등록일'];
        Object.assign(r, obj_('매출', row)); save_(r);
        return { ok: true, id: Number(b.id) };
      }
      row[0] = nextId_('매출'); append_('매출', row);
      if (b.mailId) TAXMAIL.link(b.mailId, '매출', row[0]);
      return { ok: true, id: row[0] };
    }

    case 'sales.delete': {
      const r = byId_('매출', b.id);
      if (r) remove_(r);
      return { ok: true };
    }

    case 'purchase.save': {
      const row = [null, b.date, b.project || '', b.vendor || '', b.cat || '기타', b.item || '',
        Number(b.supply) || 0, Number(b.vat) || 0, Number(b.total) || 0,
        b.proof || '세금계산서', b.deduct || '공제', b.memo || '', nowStr_()];
      const r = b.id ? byId_('매입', b.id) : null;
      row[13] = pidIn_(b, r);
      row[14] = r ? (r['승인번호'] || '') : ''; row[15] = r ? (r['사업자번호'] || '') : String(b.bizNo || '');
      if (r) {
        row[0] = Number(b.id); row[12] = r['등록일'];
        Object.assign(r, obj_('매입', row)); save_(r);
        return { ok: true, id: Number(b.id) };
      }
      row[0] = nextId_('매입'); append_('매입', row);
      if (b.mailId) TAXMAIL.link(b.mailId, '매입', row[0]);
      return { ok: true, id: row[0] };
    }

    /* 홈택스 전자(세금)계산서 목록 엑셀 → 매출·매입 (1.28.0)
       화면이 엑셀을 읽어 줄 단위로 보냄. 승인번호가 이미 있으면 건너뜀, 수기 기록과 맞춘 줄(matchId)은 그 기록에 승인번호·금액을 채움 */
    case 'tax.import': return taxImport_(b);
    case 'taxmail.set': {
      const r = byId_('계산서메일', b.id);
      if (!r) return { ok: false, error: '알림을 찾지 못했어요.' };
      if (['새로', '무시', '등록됨'].includes(b.status)) patch_(r, { '상태': b.status, '연결ID': b.status === '새로' ? '' : r['연결ID'] });
      return { ok: true };
    }

    case 'purchase.delete': {
      const r = byId_('매입', b.id);
      if (r) remove_(r);
      return { ok: true };
    }

    case 'payroll.person.add': {
      const id = nextId_('급여자');
      append_('급여자', [id, b.name, b.kind || '직원', Number(b.baseGross) || 0, Number(b.baseTax) || 0,
        b.memo || '', true, nowStr_(), b.np !== false, b.hi !== false, b.ei === true]);
      return { ok: true, id };
    }

    case 'payroll.person.update': {
      const r = byId_('급여자', b.id);
      if (r) patch_(r, { '성명': b.name, '구분': b.kind, '기본급여': b.baseGross, '기본소득세': b.baseTax,
        '메모': b.memo, '활성': b.active, '국민연금': b.np, '건강보험': b.hi, '고용보험': b.ei });
      return { ok: true };
    }

    case 'payroll.person.delete': {
      const r = byId_('급여자', b.id);
      if (r) remove_(r);
      return { ok: true };
    }

    case 'payroll.save': {
      rows_('급여').filter((r) => ym_(r['지급연월']) === String(b.ym)).forEach(remove_);
      const list = b.rows || [];
      let id = nextId_('급여');
      list.forEach((r) => append_('급여', [id++, String(b.ym), r.personId, r.name, Number(r.gross) || 0,
        Number(r.tax) || 0, Number(r.localTax) || 0, r.memo || '', nowStr_(),
        Number(r.np) || 0, Number(r.hi) || 0, Number(r.ltc) || 0, Number(r.ei) || 0]));
      return { ok: true, count: list.length };
    }

    case 'wht.save': {
      const row = [String(b.payYm), String(b.accrualYm || b.payYm), b.bizCount, b.bizGross, b.bizTax,
        b.wageCount || 0, b.wageGross || 0, b.wageTax || 0, b.totalTax, b.localTax,
        b.hometax || '', b.wetax || '', b.memo || '', nowStr_(),
        b.otherCount || 0, b.otherGross || 0, b.otherTax || 0];
      const r = rows_('원천세').find((x) => ym_(x['지급연월']) === String(b.payYm));
      if (r) { Object.assign(r, obj_('원천세', row)); save_(r); return { ok: true, updated: true }; }
      append_('원천세', row);
      return { ok: true, updated: false };
    }

    // ── 컬러리버브 관리 (관리자)
    case 'review.project.save': {
      // 프로젝트 폴더 영상(코드/파일)이면 Web/review 바로가기가 있는지 한 번 더 확인 (1.31.0)
      if (Number(b.projectId) > 0 && /\//.test(String(b.src || '')) && !/^https?:/i.test(String(b.src))) { try { PRJF.link(Number(b.projectId)); } catch {} }
      let key = String(b.key || '').trim();
      const r = key ? rows_('리뷰프로젝트').find((x) => String(x['키']).trim() === key) : null;
      const set = { '작품명': b.title, '버전': b.ver, '영상주소': b.src, '비밀번호': b.pw, '만료일': b.until,
        'FPS': b.fps, '활성': b.active, '납품허용': b.deliver, '납품안내': b.dnote, '납품만료': b.duntil, '메모': b.memo,
        '컬러링크': b.color === undefined ? undefined : colorLink_(b.color),
        '허브프로젝트': b.projectId === undefined ? undefined : (Number(b.projectId) || '') };
      if (r) {
        const o = Number(r['허브프로젝트']) || 0, n = Number(b.projectId) || 0;
        if (b.projectId !== undefined && o !== n) {
          const t = `${r['작품명'] || ''} ${r['버전'] || ''}`.trim();
          if (n) hist_(n, who, '리뷰', `리뷰 '${t}' 연결`);
          if (o) hist_(o, who, '리뷰', `리뷰 '${t}' 떼어냄`);
        }
        // 영상을 새 버전으로 바꾸면 전 것을 남겨 묶음 리뷰에서 골라 볼 수 있게 (이름만 같은 버전은 바꿔치기로 봄)
        const oSrc = String(r['영상주소'] || '').trim(), oVer = String(r['버전'] || '').trim();
        if (oSrc && b.src !== undefined && String(b.src).trim() !== oSrc && b.ver !== undefined && String(b.ver).trim() !== oVer)
          set['이전버전'] = JSON.stringify(versOf_(r).concat({ ver: oVer, src: oSrc, at: nowStr_() }));
        patch_(r, set); return { ok: true, key, link: REVIEW_BASE + key, dlink: DELIVERY_BASE + key };
      }
      if (!key) {
        do { key = crypto.randomBytes(4).toString('base64url').replace(/[^a-z0-9]/gi, '').slice(0, 6).toLowerCase(); }
        while (key.length < 5 || rows_('리뷰프로젝트').some((x) => String(x['키']).trim() === key));
      }
      append_('리뷰프로젝트', [key, b.title || '', b.ver || '', b.src || '', b.pw || '', b.until || '',
        Number(b.fps) || 24, b.active !== false, !!b.deliver, b.dnote || '', b.duntil || '', b.memo || '', nowStr_(), colorLink_(b.color), Number(b.projectId) || '']);
      return { ok: true, key, link: REVIEW_BASE + key, dlink: DELIVERY_BASE + key };
    }
    /* 묶음 만들기·고치기. items(리뷰 키 목록)를 주면 그 목록으로 맞춤 */
    case 'review.group.save': {
      let key = String(b.key || '').trim();
      const r = key ? rows_('리뷰묶음').find((x) => String(x['키']).trim() === key) : null;
      if (key && !r) return { ok: false, error: '묶음을 찾지 못했어요.' };
      if (!r && !String(b.title || '').trim()) return { ok: false, error: '묶음 제목을 적어 주세요.' };
      if (r) patch_(r, { '제목': b.title, '비밀번호': b.pw, '만료일': b.until, '활성': b.active });
      else {
        key = crypto.randomBytes(9).toString('hex').slice(0, 10);
        append_('리뷰묶음', [key, String(b.title).trim(), b.pw || '', b.until || '', b.active !== false, Number(b.projectId) || '', nowStr_()]);
        if (Number(b.projectId)) hist_(b.projectId, who, '리뷰', `묶음 리뷰 '${b.title}' 만듦`);
      }
      if (Array.isArray(b.items)) {
        const on = new Set(b.items.map(String));
        rows_('리뷰프로젝트').forEach((x) => {
          const k = String(x['키']).trim(), mine = String(x['묶음'] || '').trim() === key;
          if (on.has(k) && !mine) patch_(x, { '묶음': key });
          else if (!on.has(k) && mine) patch_(x, { '묶음': '' });
        });
      }
      return { ok: true, key, link: GROUP_BASE + key };
    }
    case 'review.group.delete': {                       // 묶음만 없앰 — 리뷰·코멘트·영상은 그대로
      const key = String(b.key || '').trim();
      const r = rows_('리뷰묶음').find((x) => String(x['키']).trim() === key);
      if (r) { rows_('리뷰프로젝트').filter((x) => String(x['묶음'] || '').trim() === key).forEach((x) => patch_(x, { '묶음': '' })); remove_(r); }
      return { ok: true };
    }
    case 'review.project.delete': {
      const key = String(b.key || '').trim();
      const r = rows_('리뷰프로젝트').find((x) => String(x['키']).trim() === key);
      let videoRemoved = false;
      if (r && b.withVideo) {
        // 이 프로젝트만 쓰는, 리뷰 폴더 안의 파일일 때만 지웁니다
        const src = String(r['영상주소'] || '').trim();
        const others = rows_('리뷰프로젝트').filter((x) => x !== r && String(x['영상주소'] || '').trim() === src);
        if (src && !/[\/]|^https?:/i.test(src) && !others.length) {
          try { fs.unlinkSync(path.join(REVIEW_DIR, src)); videoRemoved = true; } catch {}
        }
      }
      if (r) remove_(r);
      if (b.withData) {
        ['리뷰코멘트', '납품파일', '납품기록'].forEach((n) =>
          rows_(n).filter((x) => String(x['프로젝트키']).trim() === key).forEach(remove_));
      }
      return { ok: true, videoRemoved };
    }
    case 'review.videos': {
      let project = null;
      if (Number(b.projectId) > 0) { try { project = PRJF.videos(Number(b.projectId)); } catch (e) { project = { ok: false, error: String(e.message || e), files: [] }; } }
      return { ok: true, videos: reviewFiles_(), base: VIDEO_BASE, project };
    }
    case 'review.file.save': {
      const r = b.id ? byId_('납품파일', b.id) : null;
      const set = { '프로젝트키': b.key, '파일명': b.name, '구분': b.kind, '규격': b.spec, '용량': b.size,
        '체크섬': b.hash, '링크': b.url, '활성': b.active };
      if (r) { patch_(r, set); return { ok: true, id: r.ID }; }
      const id = nextId_('납품파일');
      append_('납품파일', [id, b.key, b.name || '', b.kind || '', b.spec || '', b.size || '', b.hash || '', b.url || '', b.active !== false]);
      return { ok: true, id };
    }
    case 'review.file.delete': { const r = byId_('납품파일', b.id); if (r) remove_(r); return { ok: true }; }
    // 납품 폴더 (1.23.0): Web/delivery/<키>/ 파일 목록 · 체크섬 계산
    case 'delivery.dir': return DLV.list(b.key);
    case 'delivery.hash': return DLV.hash(b.id);
    case 'review.comment.set': {
      const r = rows_('리뷰코멘트').find((x) => String(x['코멘트ID']) === String(b.id));
      if (r) patch_(r, { '처리': b.done === undefined ? undefined : (b.done ? '완료 ' + nowStr_().slice(5) : ''), '읽음': b.read });
      return { ok: true };
    }
    case 'review.comment.delete': {
      const r = rows_('리뷰코멘트').find((x) => String(x['코멘트ID']) === String(b.id));
      if (r) remove_(r);
      return { ok: true };
    }
    case 'scripter.list': case 'scripter.save': case 'scripter.folders': case 'scripter.delete':
    case 'scripter.markRead': case 'scripter.csv': case 'scripter.member.save': case 'scripter.member.delete':
    case 'scripter.member.import': case 'scripter.log': case 'scripter.summary': case 'scripter.orphans': case 'scripter.trash': case 'scripter.member.dl':
    case 'keycut.add': case 'keycut.upload': case 'keycut.remove': case 'keycut.delver': case 'keycut.memo': case 'keycut.member':
      return SCRIPTER.admin(a, b);
    case 'review.markRead': {
      const map = { comments: '리뷰코멘트', records: '납품기록', intakes: '문진', inquiries: '문의' };
      (b.kinds || Object.keys(map)).forEach((k) => {
        if (!map[k]) return;
        rows_(map[k]).forEach((r) => {
          if (isTrue_(r['읽음']) || (b.key && String(r['프로젝트키']).trim() !== String(b.key)) || (b.who && String(r['이름'] || r['작성자']) !== String(b.who))) return;
          patch_(r, { '읽음': true });
        });
      });
      return { ok: true };
    }
    case 'intake.set': {
      const r = rows_('문진').find((x) => String(x['접수번호']) === String(b.no));
      if (r) patch_(r, { '진행 상태': b.status, '메모': b.memo, '읽음': b.read });
      return { ok: true };
    }
    case 'intake.delete': { const r = rows_('문진').find((x) => String(x['접수번호']) === String(b.no)); if (r) remove_(r); return { ok: true }; }
    case 'inquiry.set': {
      const r = rows_('문의').find((x) => String(x['접수번호']) === String(b.no));
      if (r) patch_(r, { '진행 상태': b.status, '메모': b.memo, '읽음': b.read });
      return { ok: true };
    }
    case 'inquiry.delete': { const r = rows_('문의').find((x) => String(x['접수번호']) === String(b.no)); if (r) remove_(r); return { ok: true }; }

    case 'company.set':
      if (b.company !== undefined) cfgSet_('회사명', b.company);
      ['사업자번호', '대표자', '사업장주소', '업태', '종목', '계산서이메일', '계산서안내',
       '은행', '계좌번호', '예금주', '대표전화',
       '요율_국민연금', '요율_건강보험', '요율_장기요양', '요율_고용보험'].forEach((k) => {
        if (b[k] !== undefined) cfgSet_(k, b[k]);
      });
      return { ok: true };
  }
  return { ok: false, error: 'unknown action: ' + a };
}

function lastSeen_(user) {
  const r = db.prepare("SELECT at FROM log WHERE user = ? AND action = 'login' AND ok = 1 ORDER BY rowid DESC LIMIT 1").get(user);
  return r ? r.at : '';
}

const mapPerson_ = (r) => ({ id: Number(r['ID']), name: String(r['성명']), role: String(r['역할'] || ''),
  bank: String(r['은행'] || ''), holder: String(r['예금주'] || ''), accMask: String(r['계좌표시'] || ''),
  envFileId: String(r['봉투ID'] || ''), industry: String(r['업종코드'] || '940909'),
  consentDate: fmt_(r['동의일']), incomeType: String(r['소득구분'] || 'biz'), fp: String(r['지문'] || ''),
  active: notFalse_(r['활성']) });
const mapProject_ = (r) => ({ id: Number(r['ID']), name: String(r['이름']),
  client: String(r['클라이언트'] || ''), stage: String(r['단계'] || '프리'),
  start: ymd_(r['시작일']), due: ymd_(r['마감일']), amount: Number(r['계약금액']) || 0,
  owner: String(r['담당'] || ''), memo: String(r['메모'] || ''), active: notFalse_(r['활성']),
  code: String(r['코드'] || ''), folder: String(r['폴더'] || ''), shootVer: String(r['회차표'] || ''),
  plan: json_(r['예산계획'], null) });
const mapShoot_ = (r) => ({ id: Number(r['ID']), projectId: Number(r['프로젝트ID']), no: String(r['회차'] || ''),
  date: ymd_(r['날짜']), place: String(r['장소'] || ''), addr: String(r['주소'] || ''),
  call: String(r['집합'] || ''), note: String(r['내용'] || ''), status: String(r['상태'] || ''), gear: json_(r['장비'], null) });
function json_(v, d) { try { return v ? JSON.parse(String(v)) : d; } catch { return d; } }
const mapVendor_ = (r) => ({ id: Number(r['ID']), company: String(r['상호']),
  bizNo: String(r['사업자번호'] || ''), ceo: String(r['대표자'] || ''), bizType: String(r['업태'] || ''),
  bizItem: String(r['종목'] || ''), address: String(r['주소'] || ''), manager: String(r['담당자'] || ''),
  email: String(r['이메일'] || ''), bank: String(r['은행'] || ''), holder: String(r['예금주'] || ''),
  accMask: String(r['계좌표시'] || ''), envFileId: String(r['봉투ID'] || ''),
  phone: String(r['전화'] || ''), memo: String(r['메모'] || ''), kind: String(r['구분'] || '') });
const mapQuote_ = (r) => ({ id: Number(r['ID']), projectId: Number(r['프로젝트ID']), ver: Number(r['버전']) || 1,
  date: ymd_(r['일자']), to: String(r['받는곳'] || ''), title: String(r['제목'] || ''), items: json_(r['항목'], []),
  vat: String(r['부가세'] || '별도'), note: String(r['비고'] || ''), supply: Number(r['공급가액']) || 0,
  total: Number(r['합계']) || 0, file: String(r['파일'] || ''), by: String(r['작성자'] || ''), at: String(r['등록일'] || ''),
  valid: String(r['유효기간'] || ''), layout: String(r['양식'] || 'brand'), person: String(r['담당'] || ''),
  subtitle: String(r['부제'] || ''), conditions: json_(r['조건'], []), no: String(r['원래번호'] || '') || undefined });
const GEAR_DEFAULT = ['DIT 카트', '모니터 (17인치)', '스코프 모니터', 'LUT 박스', '노트북 + 충전기', 'SSD 백업 드라이브 ×2',
  '카드 리더기 (CFexpress)', 'SDI 케이블 세트', 'V마운트 배터리 + 충전기', '멀티탭 · 릴선', '헤드셋 · 무전기', '테이프 · 라벨'];
const gearTpl_ = () => { const v = cfgGet_('장비템플릿'); return v ? json_(v, GEAR_DEFAULT) : GEAR_DEFAULT; };
const mapPay_ = (r) => ({ id: Number(r['ID']), personId: Number(r['인력ID']), name: String(r['성명']),
  payDate: ymd_(r['지급일']), ym: ym_(r['귀속월']), project: String(r['프로젝트'] || ''),
  role: String(r['역할'] || ''), gross: Number(r['지급액']) || 0, incomeTax: Number(r['소득세']) || 0,
  localTax: Number(r['지방소득세']) || 0, net: Number(r['실지급']) || 0,
  status: String(r['상태'] || '지급완료'), memo: String(r['메모'] || ''),
  incomeType: String(r['소득구분'] || 'biz'), fp: String(r['지문'] || ''), base: Number(r['소득금액']) || 0 });
const mapTask_ = (r) => ({ id: Number(r['ID']), projectId: Number(r['프로젝트ID']),
  stage: String(r['단계'] || '프리'), title: String(r['제목'] || ''), assignee: String(r['담당'] || ''),
  due: ymd_(r['마감일']), done: isTrue_(r['완료']), order: Number(r['순서']) || 0, cal: isTrue_(r['캘린더']),
  start: ymd_(r['시작일']), calName: String(r['캘린더이름'] || '') });
const mapBoard_ = (r) => ({ id: Number(r['ID']), cat: String(r['분류'] || '일반'),
  title: String(r['제목'] || ''), body: String(r['내용'] || ''), author: String(r['작성자'] || ''),
  createdAt: fmt_(r['작성일']), pinned: isTrue_(r['고정']) });

function bootstrapAdmin_(who) {
  const pidOf = pidMapper_();
  return { ok: true,
    submissions: rows_('제출함').filter((r) => String(r['상태']) !== '삭제됨').map((r) => ({
      id: String(r['제출ID']), at: fmt_(r['수신시각']), kind: String(r['구분']),
      label: String(r['라벨'] || ''), fileId: String(r['파일ID']),
      size: Number(r['크기']) || 0, status: String(r['상태']) })),
    invites: rows_('초대').map((r) => ({ token: String(r['토큰']), label: String(r['라벨'] || ''),
      role: String(r['역할'] || ''), expires: fmt_(r['만료']), used: fmt_(r['사용']),
      // 화면이 정원·제출 수·닫힘으로 상태를 그림 (1.10.1 전에는 빠져 있어서 모두 '1회용·열림'으로 보였음)
      cap: Number(r['정원']) || 1, closed: isTrue_(r['차단']),
      count: Number(r['제출수']) || (r['사용'] ? (Number(r['정원']) || 1) : 0) })),
    people: rows_('인력').map(mapPerson_),
    vendors: rows_('거래처').map(mapVendor_),
    persons: PEOPLE.list(),
    gcontacts: GCONTACTS.status(),
    projPeople: PEOPLE.links(),
    uploads: INBOX.admin('upload.links', {}, who),
    quotes: rows_('견적서').map(mapQuote_),
    gearTpl: gearTpl_(),
    projects: rows_('프로젝트').map(mapProject_),
    payments: rows_('지급').map((r) => Object.assign(mapPay_(r), { projectId: pidOf(r) })),
    sales: rows_('매출').map((r) => ({ id: Number(r['ID']), date: ymd_(r['일자']), projectId: pidOf(r),
      project: String(r['프로젝트'] || ''), client: String(r['거래처'] || ''), item: String(r['항목'] || ''),
      supply: Number(r['공급가액']) || 0, vat: Number(r['부가세']) || 0, total: Number(r['합계']) || 0,
      status: String(r['발행상태'] || '발행예정'), issuedAt: ymd_(r['발행일']), paidAt: ymd_(r['입금일']),
      proof: String(r['증빙'] || '세금계산서'), memo: String(r['메모'] || ''),
      nts: String(r['승인번호'] || ''), bizNo: String(r['사업자번호'] || '') })),
    purchases: rows_('매입').map((r) => ({ id: Number(r['ID']), date: ymd_(r['일자']), projectId: pidOf(r),
      project: String(r['프로젝트'] || ''), vendor: String(r['거래처'] || ''), cat: String(r['분류'] || '기타'),
      item: String(r['항목'] || ''), supply: Number(r['공급가액']) || 0, vat: Number(r['부가세']) || 0,
      total: Number(r['합계']) || 0, proof: String(r['증빙'] || '세금계산서'),
      deduct: String(r['공제여부'] || '공제'), memo: String(r['메모'] || ''),
      nts: String(r['승인번호'] || ''), bizNo: String(r['사업자번호'] || '') })),
    taxMails: TAXMAIL.list(), taxMail: TAXMAIL.status(),
    vault: rows_('금고').map((r) => ({ id: Number(r['ID']), cat: String(r['분류'] || '기타'),
      name: String(r['이름'] || ''), envFileId: String(r['봉투ID'] || ''), memo: String(r['메모'] || ''),
      updatedAt: fmt_(r['수정일']) })),
    payrollPeople: rows_('급여자').map((r) => ({ id: Number(r['ID']), name: String(r['성명']),
      kind: String(r['구분'] || '직원'), baseGross: Number(r['기본급여']) || 0,
      baseTax: Number(r['기본소득세']) || 0, memo: String(r['메모'] || ''),
      np: notFalse_(r['국민연금']), hi: notFalse_(r['건강보험']), ei: isTrue_(r['고용보험']),
      active: notFalse_(r['활성']) })),
    payroll: rows_('급여').map((r) => ({ id: Number(r['ID']), ym: ym_(r['지급연월']),
      personId: Number(r['급여자ID']), name: String(r['성명']), gross: Number(r['지급액']) || 0,
      tax: Number(r['소득세']) || 0, localTax: Number(r['지방소득세']) || 0, memo: String(r['메모'] || ''),
      np: Number(r['국민연금료']) || 0, hi: Number(r['건강보험료']) || 0,
      ltc: Number(r['장기요양료']) || 0, ei: Number(r['고용보험료']) || 0 })),
    board: rows_('게시판').map(mapBoard_),
    tasks: rows_('작업').map(mapTask_),
    shoots: rows_('회차').map(mapShoot_),
    wht: rows_('원천세').map((r) => ({ payYm: ym_(r['지급연월']), accrualYm: ym_(r['귀속연월']),
      bizCount: Number(r['사업소득인원']) || 0, bizGross: Number(r['사업소득지급액']) || 0,
      bizTax: Number(r['사업소득세']) || 0, wageCount: Number(r['근로소득인원']) || 0,
      wageGross: Number(r['근로소득지급액']) || 0, wageTax: Number(r['근로소득세']) || 0,
      totalTax: Number(r['소득세합계']) || 0, localTax: Number(r['지방소득세']) || 0,
      hometax: fmt_(r['홈택스신고일']), wetax: fmt_(r['위택스신고일']), memo: String(r['메모'] || '') })),
    reviews: reviewsBundle_(),
    proposals: PROP.bundle(),
    scripter: SCRIPTER.bundle(),
    company: cfgGet_('회사명') || COMPANY_DEFAULT['회사명'],
    companyInfo: companyInfo_(),
    rates: rates_(),
    role: 'admin',
    me: { name: who.name || who.user, userId: who.user } };
}

function reviewsBundle_() {
  const projects = rows_('리뷰프로젝트').map((r) => ({ key: String(r['키']).trim(), title: String(r['작품명'] || ''),
    ver: String(r['버전'] || ''), src: String(r['영상주소'] || ''), srcFull: resolveSrc_(r['영상주소']),
    pw: String(r['비밀번호'] || ''), until: ymd_(r['만료일']), fps: Number(r['FPS']) || 24, active: isOn_(r['활성']),
    deliver: isOn_(r['납품허용']), dnote: String(r['납품안내'] || ''), duntil: ymd_(r['납품만료']),
    memo: String(r['메모'] || ''), createdAt: fmt_(r['등록일']), color: colorLink_(r['컬러링크']),
    projectId: Number(r['허브프로젝트']) || null, group: String(r['묶음'] || '').trim(), vers: versOf_(r).map((v) => ({ ver: String(v.ver || ''), src: String(v.src || '') })),
    newFiles: Number(r['허브프로젝트']) && isOn_(r['활성']) ? dlvUnlinked_(String(r['키']).trim()) : [],
    link: REVIEW_BASE + String(r['키']).trim(), dlink: DELIVERY_BASE + String(r['키']).trim() }));
  const comments = rows_('리뷰코멘트').map((r) => ({ id: String(r['코멘트ID'] || ''), at: fmt_(r['접수시각']),
    key: String(r['프로젝트키'] || '').trim(), title: String(r['작품명'] || ''), ver: String(r['버전'] || ''),
    tc: String(r['타임코드'] || ''), sec: r['초'], who: String(r['작성자'] || ''), txt: String(r['내용'] || ''),
    done: doneOf_(r), edited: String(r['처리'] || '').startsWith('수정됨'), read: isTrue_(r['읽음']) }));
  const groups = rows_('리뷰묶음').map((r) => ({ key: String(r['키']).trim(), title: String(r['제목'] || ''), pw: String(r['비밀번호'] || ''),
    until: ymd_(r['만료일']), active: isOn_(r['활성']), projectId: Number(r['허브프로젝트']) || null, link: GROUP_BASE + String(r['키']).trim() }));
  const files = rows_('납품파일').map((r) => ({ id: Number(r['ID']), key: String(r['프로젝트키'] || '').trim(),
    name: String(r['파일명'] || ''), kind: String(r['구분'] || ''), spec: String(r['규격'] || ''), size: String(r['용량'] || ''),
    hash: String(r['체크섬'] || ''), url: String(r['링크'] || ''), active: isOn_(r['활성']) }));
  const records = rows_('납품기록').map((r) => ({ at: fmt_(r['최근수령']), key: String(r['프로젝트키'] || '').trim(),
    title: String(r['작품명'] || ''), who: String(r['이름'] || ''), org: String(r['소속'] || ''),
    files: String(r['받은파일'] || ''), count: Number(r['횟수']) || 0, first: fmt_(r['최초수령']), read: isTrue_(r['읽음']) }));
  const intakes = rows_('문진').map((r) => { const o = {}; SHEETS['문진'].forEach((h) => { o[h] = r[h] == null ? '' : r[h]; });
    o['읽음'] = isTrue_(r['읽음']); return o; });
  const inquiries = rows_('문의').map((r) => { const o = {}; SHEETS['문의'].forEach((h) => { o[h] = r[h] == null ? '' : r[h]; });
    o['읽음'] = isTrue_(r['읽음']); return o; });
  return { projects, groups, comments, files, records, intakes, inquiries,
    unread: { comments: comments.filter((c) => !c.read).length, records: records.filter((c) => !c.read).length,
              intakes: intakes.filter((c) => !c['읽음']).length, inquiries: inquiries.filter((c) => !c['읽음']).length } };
}

function bootstrapPd_(who) {
  return { ok: true, role: 'pd', me: { name: who.name || who.user, userId: who.user }, mustChange: false,
    projects: rows_('프로젝트').map(mapProject_).map((p) => { p.amount = 0; p.plan = null; return p; }),
    tasks: rows_('작업').map(mapTask_),
    shoots: rows_('회차').map(mapShoot_),
    board: rows_('게시판').map(mapBoard_),
    gearTpl: gearTpl_(), quotes: [],
    company: cfgGet_('회사명') || COMPANY_DEFAULT['회사명'],
    submissions: [], invites: [], people: [], vendors: [], payments: [], sales: [], purchases: [],
    payroll: [], payrollPeople: [], wht: [], vault: [], companyInfo: {}, rates: {} };
}

// ══════════════════════════════════════════ 구글 시트 → NAS 이사 (관리자, 한 번)
/* 이사 도구(migrate.html)가 보냅니다.
   sheets   : { 탭이름: [ {열이름: 값, ...}, ... ] }   ← 기존 시트 그대로
   files    : { 드라이브파일ID: 봉투객체 }
   keystore : { pub, pkcs8 }                            ← 관리자 비밀번호로 연 개인키
   gasAuth  : 예전 관리자 토큰 (캘린더 연동을 앱스스크립트로 계속 보내기 위해)
   replace  : true 면 그 탭을 비우고 새로 넣음 */
function import_(b) {
  if (!b._who || roleOf_(b._who.user) !== 'admin') return { ok: false, error: '관리자만 할 수 있습니다.' };
  return tx_(() => {
    const done = {};
    Object.keys(b.sheets || {}).forEach((name) => {
      if (!SHEETS[name]) return;
      if (b.replace) Q.wipe.run(name);
      const keep = name === '설정'
        ? ['회사명', ...Object.keys(COMPANY_DEFAULT), ...Object.keys(RATE_DEFAULT)] : null;
      let n = 0;
      (b.sheets[name] || []).forEach((r) => {
        const o = {};
        Object.keys(r).forEach((k) => { if (k !== '_row') o[k] = r[k]; });
        if (keep && !keep.includes(String(o['키']))) return;   // 비밀번호 관련 값은 옮기지 않음
        if (name === '설정') { cfgSet_(String(o['키']), o['값']); n++; return; }
        append_(name, o); n++;
      });
      done[name] = n;
    });
    let files = 0;
    Object.keys(b.files || {}).forEach((id) => {
      if (!ID_RE.test(id) || !b.files[id]) return;
      fs.writeFileSync(path.join(DATA, 'files', id + '.json'), JSON.stringify(b.files[id]));
      files++;
    });
    if (b.keystore && b.keystore.pub && b.keystore.pkcs8) {
      cfgSet_('pub', b.keystore.pub);
      cfgSet_('privSealed', seal_(b.keystore.pkcs8));
    }
    if (b.gasAuth) cfgSet_('gasAuth', b.gasAuth);
    log_(b._who.user, 'admin', 'import', b._ip, true);
    return { ok: true, sheets: done, files, keystore: !!(b.keystore && b.keystore.pkcs8) };
  });
}

/** 처음부터 새로 시작할 때 (이사할 자료가 없으면): 관리자 브라우저가 만든 열쇠쌍 등록 */
function initKeys_(b) {
  if (!b._who || roleOf_(b._who.user) !== 'admin') return { ok: false, error: '관리자만 할 수 있습니다.' };
  if (cfgGet_('pub')) return { ok: false, error: '이미 열쇠가 있습니다.' };
  if (!b.pub || !b.pkcs8) return { ok: false, error: '열쇠 정보가 부족합니다.' };
  return tx_(() => { cfgSet_('pub', b.pub); cfgSet_('privSealed', seal_(b.pkcs8)); return { ok: true }; });
}

// ══════════════════════════════════════════ 엑셀(CSV) 내보내기
function exportCsv_(name) {
  if (!SHEETS[name]) throw new Error('없는 탭입니다.');
  const head = SHEETS[name];
  const HIDE = ['pub', 'privSealed', 'gasAuth'];   // 열쇠 관련 값은 내보내지 않음
  const list = rows_(name).filter((r) => !(name === '설정' && HIDE.includes(String(r['키']))));
  const q = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '﻿' + [head.join(','), ...rows_(name).map((r) => head.map((h) => q(r[h])).join(','))].join('\n');
}

// ══════════════════════════════════════════ 매일 백업 (30일 보관)
function backup_() {
  const day = kst_().slice(0, 10);
  const dst = path.join(DATA, '백업', `hub-${day}.db`);
  if (fs.existsSync(dst)) return;
  try {
    db.exec(`VACUUM INTO '${dst.replace(/'/g, "''")}'`);
    const old = fs.readdirSync(path.join(DATA, '백업')).filter((f) => /^hub-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
    old.slice(0, Math.max(0, old.length - 30)).forEach((f) => fs.unlinkSync(path.join(DATA, '백업', f)));
    console.log('백업 완료:', dst);
  } catch (e) { console.error('백업 실패:', e.message); }
}
setInterval(backup_, 60 * 60e3); setTimeout(backup_, 10e3);

// ══════════════════════════════════════════ 리뷰 영상 올리기 (조각 업로드)
/* Cloudflare 는 한 번에 100MB 까지만 받으므로 브라우저가 조각(약 50MB)으로 나눠 보냅니다.
   start → chunk(여러 번, offset 순서대로) → finish. 끊겨도 같은 offset 부터 다시 보내면 이어집니다. */
const UPLOADS = new Map();                      // id → { name, size, part, at }
function safeName_(n) {
  const ext = (String(n).match(/\.[A-Za-z0-9]{1,6}$/) || [''])[0].toLowerCase();
  let base = String(n).slice(0, String(n).length - ext.length)
    .normalize('NFC').replace(/[\\/:*?"<>|#%&{}$!'`@+=]+/g, '').replace(/\s+/g, '_').replace(/^\.+/, '');
  base = base.slice(0, 80) || 'review';
  return base + ext;
}
function freeName_(n) {
  let name = safeName_(n), i = 1;
  const ext = path.extname(name), base = name.slice(0, name.length - ext.length);
  while (fs.existsSync(path.join(REVIEW_DIR, name)) || [...UPLOADS.values()].some((u) => u.name === name)) {
    name = `${base}_${++i}${ext}`;
  }
  return name;
}
const VIDEO_EXT = ['.mp4', '.mov', '.m4v', '.webm'];
async function upload_(req, res, url, who) {
  if (roleOf_(who.user || '') !== 'admin') return send(res, 403, { ok: false, error: '관리자만 할 수 있습니다.' });
  const op = url.searchParams.get('op');
  const now = Date.now();
  for (const [k, u] of UPLOADS) if (now - u.at > 6 * 3600e3) { try { fs.unlinkSync(u.part); } catch {} UPLOADS.delete(k); }

  if (op === 'start') {
    const name = url.searchParams.get('name') || '';
    const size = Number(url.searchParams.get('size') || 0);
    if (!VIDEO_EXT.includes(path.extname(name).toLowerCase())) {
      return send(res, 200, { ok: false, error: 'mp4 · mov · m4v · webm 영상만 올릴 수 있어요.' });
    }
    if (!(size > 0)) return send(res, 200, { ok: false, error: '파일 크기를 알 수 없어요.' });
    try { fs.mkdirSync(REVIEW_DIR, { recursive: true }); fs.accessSync(REVIEW_DIR, fs.constants.W_OK); }
    catch { return send(res, 200, { ok: false, error: `NAS 영상 폴더(${REVIEW_DIR})에 쓸 수 없어요. 컨테이너 설정을 확인해 주세요.` }); }
    const id = crypto.randomBytes(9).toString('hex');
    const fname = freeName_(name);
    const part = path.join(REVIEW_DIR, `.${id}.part`);
    fs.writeFileSync(part, '');
    UPLOADS.set(id, { name: fname, size, part, at: now });
    return send(res, 200, { ok: true, id, name: fname });
  }
  const id = url.searchParams.get('id') || '';
  const u = UPLOADS.get(id);
  if (!u) return send(res, 200, { ok: false, error: '올리기가 끊겼어요. 처음부터 다시 올려 주세요.' });
  u.at = now;

  if (op === 'chunk') {
    const offset = Number(url.searchParams.get('offset') || 0);
    const have = fs.statSync(u.part).size;
    if (offset > have) return send(res, 200, { ok: false, error: 'offset', have });
    if (offset < have) fs.truncateSync(u.part, offset);
    await new Promise((resolve, reject) => {
      const ws = fs.createWriteStream(u.part, { flags: 'a' });
      let n = 0;
      req.on('data', (c) => { n += c.length; if (n > 96 * 1024 * 1024) { req.destroy(); reject(new Error('조각이 너무 큽니다')); } });
      req.pipe(ws);
      ws.on('finish', resolve); ws.on('error', reject); req.on('error', reject);
    });
    return send(res, 200, { ok: true, have: fs.statSync(u.part).size });
  }
  if (op === 'finish') {
    const have = fs.statSync(u.part).size;
    if (have !== u.size) return send(res, 200, { ok: false, error: `크기가 맞지 않아요 (${have} / ${u.size})`, have });
    const dst = path.join(REVIEW_DIR, u.name);
    fs.renameSync(u.part, dst);
    try { fs.chmodSync(dst, 0o644); } catch {}
    UPLOADS.delete(id);
    console.log(`[upload] ${who.user} → ${dst} (${(have / 1048576).toFixed(1)}MB)`);
    return send(res, 200, { ok: true, name: u.name, url: VIDEO_BASE + encodeURI(u.name) });
  }
  if (op === 'cancel') {
    try { fs.unlinkSync(u.part); } catch {}
    UPLOADS.delete(id);
    return send(res, 200, { ok: true });
  }
  return send(res, 400, { ok: false, error: 'op' });
}
/** 리뷰 폴더의 영상 목록 (관리 화면에서 고르기용) */
function reviewFiles_() {
  try {
    return fs.readdirSync(REVIEW_DIR).filter((n) => !n.startsWith('.') && VIDEO_EXT.includes(path.extname(n).toLowerCase()))
      .map((n) => { const st = fs.statSync(path.join(REVIEW_DIR, n)); return { name: n, size: st.size, at: st.mtimeMs }; })
      .sort((a, b) => b.at - a.at);
  } catch { return []; }
}

// ══════════════════════════════════════════ HTTP
function okToken(req) {
  const a = Buffer.from(String(req.headers['x-store-token'] || ''));
  const b = Buffer.from(TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function send(res, code, obj, type) {
  const body = typeof obj === 'string' ? obj : JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => { n += c.length; if (n > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/* 요청 처리 중 하나가 실패해도 서버는 계속 돕니다 */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/health') return send(res, 200, { ok: true, v: VERSION,
      folder: FOLDER.ready(), nas: NASF.ready(), scripter: SCRIPTER.ready(), calendar: GCAL.ready() ? 'direct' : (GAS_URL ? 'gas' : 'off') });
    if (!okToken(req)) return send(res, 401, { ok: false, error: 'unauthorized' });

    if (req.method === 'GET' && url.pathname === '/export') {
      const who = JSON.parse(String(req.headers['x-hub-who'] || '{}'));
      if (roleOf_(who.user || '') !== 'admin') return send(res, 403, { ok: false, error: '관리자만' });
      return send(res, 200, exportCsv_(url.searchParams.get('sheet') || ''), 'text/csv; charset=utf-8');
    }
    // NAS 파일 1회용 주소 (Worker 가 hub.mgrm.kr/u/<토큰>, /f/<토큰> 을 이리로 넘김)
    if (url.pathname === '/xfer/up' || url.pathname === '/xfer/down') return await NASF.http(req, res, url);
    // 자료 받기 조각 (Worker 가 hub.mgrm.kr/up/<토큰>/x 를 이리로 넘김)
    if (url.pathname === '/inbox/up') return await INBOX.http(req, res, url);
    // 컬러 다이어리 연동 (1.18.0)
    if (req.method === 'GET' && url.pathname === '/diary/projects') return send(res, 200, DIARY.projects());
    if (req.method === 'GET' && url.pathname === '/diary/sources') return send(res, 200, await DIARY.sources(url.searchParams.get('id')));
    if (req.method === 'GET' && url.pathname === '/diary/file') return await DIARY.file(req, res, url);
    if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method' });
    if (url.pathname === '/upload') {
      return await upload_(req, res, url, JSON.parse(String(req.headers['x-hub-who'] || '{}')));
    }

    const limit = url.pathname === '/import' ? 400 * 1024 * 1024 : url.pathname === '/diary/pdf' ? 80 * 1024 * 1024 : 12 * 1024 * 1024;
    const b = JSON.parse(await readBody(req, limit) || '{}');
    let out;
    if (url.pathname === '/auth') out = await auth_(b);
    else if (url.pathname === '/public') out = await public_(b);
    else if (url.pathname === '/rpc') out = await rpc_(b);
    else if (url.pathname === '/import') out = import_(b);
    else if (url.pathname === '/initkeys') out = initKeys_(b);
    else if (url.pathname === '/diary/pdf') out = DIARY.pdf(b);
    else return send(res, 404, { ok: false, error: 'not found' });
    send(res, 200, out);
  } catch (e) {
    console.error(url.pathname, e);
    send(res, 200, { ok: false, error: String(e.message || e) });
  }
});
server.listen(PORT, () => {
  const gf = GROUP_FILES.find((p) => { try { fs.accessSync(p); return true; } catch { return false; } });
  let rv = '(없음!)';
  try { fs.accessSync(REVIEW_DIR, fs.constants.W_OK); rv = REVIEW_DIR; } catch {}
  console.log(`${VERSION} — :${PORT}, 데이터 ${DATA}, QNAP ${QNAP_URL || '(미설정)'}, 그룹 파일 ${gf || '(없음!)'}, 리뷰 영상 폴더 ${rv}`);
  console.log(`테이크 체크 영상 폴더 ${SCRIPTER.ready() ? SCRIPTER.DIR : '(쓸 수 없음!) ' + SCRIPTER.DIR} → ${SCRIPTER.BASE}`);
  console.log(`NAS 파일(Claude) ${NASF.ready() ? NASF.shares().map((x) => x.name).join(', ') : '(공유 폴더 연결 안 됨 — docker-compose 에 "/share:/share" 추가)'}`);
  console.log(`의뢰 폴더 ${FOLDER.ready() ? FOLDER.ROOT : '(연결 안 됨)'}, 캘린더 ${GCAL.ready() ? '직접 연동' : (GAS_URL ? '앱스스크립트 경유' : '(미설정)')}`);
});
