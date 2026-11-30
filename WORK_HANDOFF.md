# History Nexus / Mind Map — WORK 개발 인수인계
기준: v0.8. 기존 v0.7을 직접 수정한 보수적 업데이트. 최초 작성 당시에는 저장소 미배포였으며, 이후 상태는 아래 최신 기록을 따름.

## 최신 수정 — MIND MAP 업로드 적용 버튼
- 사용자 보고: 마인드맵 JSON 선택 후 `로컬에 적용` 비활성. 최근 7장 추출 JSON으로 재현: 공개 샘플 `m_feudal`과 파일의 `wnf_feudal`이 같은 이름이어서 `동일 개념 후보` 오류 → 신규 개념을 건너뜀 → `rel_wnf_feudal_serfdom`의 연결 끝점까지 누락되어 관계 오류가 연쇄 발생.
- 수정: `mergeMind`에서 다른 ID의 이름 일치는 경고로 바꾸고 두 개념 및 연결을 모두 보존. 기존 미리보기에 두 ID와 자동 병합하지 않는다는 경고 표시. 같은 ID의 핵심 필드 충돌, 실제 끊어진 연결, 중복 연결, 위험한 JSON 키 차단 유지. 역사 탭 병합 규칙 변경 없음.
- `sw.js` 캐시를 `history-nexus-v08-3`로 갱신하여 새 코드 수신 유도. DB명·저장 키·스키마·프롬프트 키는 그대로. 기본 데이터 JSON 3개는 변경하지 않음. 개인 책 JSON은 디버깅 입력으로만 사용하며 공개 저장소에 포함하지 않음.
- 회귀 검사 추가: `tests/import.mjs`가 실제 앱 병합 함수 및 최종 미리보기 함수를 실행. 동명/다른 ID 추가 및 경고/버튼 활성화, 원본 불변, 재추가 무변경, 추가 해석 보존, 같은 ID 충돌, 잘못된 끝점·중복 연결·위험 키 거절 검사 통과.
- 개인 JSON 검증: 개념 144개·관계 215개가 모두 유지되고 적용 미리보기 활성화. 기본 검사 `node tests/check.mjs` 통과.
- HTTPS 브라우저 검증: 원본 7장 JSON 파일 선택 후 활성화 및 경고 표시, 로컬 적용 성공, IndexedDB 파일 목록의 144개 항목/215개 관계 확인. 새로고침 후 파일 유지, 통합 마인드맵 151개 노드/221개 연결 확인. 로컬 파일은 GitHub에 올리지 않음.
- 추가 발견 및 수정: 새로고침 직후 비동기 초기화 완료 전에 MIND MAP으로 이동하면 `init07`이 로컬 데이터를 복원한 뒤 역사 화면만 갱신하여 마인드맵이 기존 샘플 7개에 머무름. 탭을 다시 왕복하면 151개가 표시되므로 데이터 손실은 아니었음. 초기화 완료 시 활성 마인드맵의 노드·상세·카메라까지 갱신하도록 수정. 비동기 완료 전에 탭을 바꾸는 회귀 테스트가 수정 전 실패/수정 후 통과.
- 배포: 최초 기준 커밋 `d75c356`, 동명 개념 업로드 수정 `a73c731`, 초기화 화면 갱신 수정 `5f4c9b9` 모두 GitHub Pages 빌드/배포 success 확인. 초기화 수정 배포 작업: `https://github.com/narpheus-cpu/history-nexus/actions/runs/46347830983`.
- 최종 HTTPS 확인: 새로고침 직후 MIND MAP으로 전환해도 별도 왕복 없이 로컬 포함 151개 노드/221개 연결 렌더링, 브라우저 error 로그 없음. 역사 탭 47/47 사건·44 관계 유지, 관계 해설 열기/상세 복귀/5점 중요도 표시 재확인. 적용에 사용한 원본 JSON은 현재 Edge의 이 사이트 IndexedDB에만 저장되어 있으며, 원본 파일과 기존 저장소는 삭제하지 않음.
- 작업 사본은 공개 원격 커밋과 파일/트리/커밋 해시를 대조한 얕은 Git 체크아웃으로 연결함(`main`, `origin/main`). 터미널 네트워크/인증 제한 때문에 GitHub 도구로 커밋 및 배포했고, 이후 일반 Git 통신은 인증·네트워크가 복구된 뒤 사용. 기존 데스크톱 원본 폴더는 보존되어 있으므로 최신 수정은 작업 사본 또는 GitHub에서 이어갈 것.
- 브라우저 파일 선택 자동 API는 확장 프로그램의 file URL 접근 설정 때문에 실패하여, 보안 설정 변경 없이 일반 Windows 파일 선택 창을 사용해 검증. 기존 전체 smoke.py, 다중 탭, 장애 주입 및 실제 휴대폰 검증은 아직 미실시.

## 최초 인수 및 배포 기록 — 2026-11-30
- 사용자가 지정한 `History_Nexus_v0.8` 폴더의 WORK_HANDOFF.md, README.md와 실제 코드를 읽고 인수. 원본 폴더는 그대로 보존했고, 작업 사본은 `C:\workspace\history-nexus`.
- 사용자 지정 배포 대상: `narpheus-cpu/history-nexus` 신규 공개 저장소, `main` 브랜치. 실행 주소는 `https://narpheus-cpu.github.io/history-nexus/`, Pages 소스는 `main` / 루트(`/`)이며 HTTPS 사용. 최초 앱 업로드 후 실제 주소 실행 확인.
- 이번 변경은 배포 및 유지보수 기반 정리만 포함. `index.html`, `sw.js`, `manifest.json`, 두 아이콘, 3개 JSON 데이터, 기존 `tests/smoke.py`는 원본과 바이트 단위 동일. 사용자 데이터·역사 내용·UI·앱 동작·저장소 키 변경 없음.
- 추가: `tests/check.mjs`(외부 의존성 없는 문법/샘플 일치/ID·연결/PWA 자원/저장소 키 검사), `AGENTS.md`(지속 유지보수 원칙), `.gitignore`(로컬 백업·비밀정보·생성물 제외), `.nojekyll`(정적 배포), README 최신 실행·검사·데이터 이동 안내.
- 확인: `node tests/check.mjs --compare-source <원본 폴더>` 통과. 공개/내장 샘플 일치: 사건 47, 역사 관계 44, 개념 7, 지도자 재위 20. 앱 및 데이터 원본 동일성 확인.
- 최초 HTTPS 화면 검사: 사건 47/47·관계 44 표시, 5점 중요도 접근성 설명, N건 표시, 관계 해설과 상세보기 복귀, HISTORY↔MIND 상호 연결, 추출 프롬프트, 데이터 관리의 IndexedDB 준비 상태 확인. 이는 전체 영속성/오프라인 검증이 아님.
- 환경 제한: `rg` 미설치. PC GitHub CLI 인증 만료, 터미널의 GitHub DNS 및 로컬 HTTP 소켓 접근 차단. 저장소 생성/Pages 설정은 로그인된 브라우저, 파일 업로드는 연결된 GitHub 도구로 처리. Python Playwright 미설치로 기존 smoke.py 실행 불가. 이 제한을 앱 결함이나 검증 성공으로 기록하지 말 것.
- 저장 영역 이전: 기존 file URL/다른 브라우저의 로컬 파일은 Pages에 자동 이전되지 않음. 기존 앱에서 전체 로컬 백업 후 새 주소에서 복원. 원본과 기존 저장 영역 유지. 관리용 PAT는 계속 메모리에만 보관.
- 기존 P0/P1/P2 항목은 아직 미해결. 다음 변경은 데이터 보호와 관련 회귀 검사부터 진행하며, 가변 시공간 배치 개선 시 서→동 고정 지역 계층, 밀도에 따른 폭/축척, 축척 표시, 줌별 세분화 및 충돌 방지 요구를 함께 반영.

## 1. 목적 및 변경 금지 원칙
- HISTORY NEXUS: 가로축은 지리, 세로축은 시간(위 과거, 아래 미래). 프레지식 이동과 시맨틱 줌, 인과관계 집중 모드.
- MIND MAP: 과학·철학·문학 등 책의 권말 색인에 들어갈 만한 개념의 관계. 독립 그래프/데이터이나 명시적 ID 및 정확한 명칭·별칭으로 역사 탭과 연결.
- 강한 제목 타이포그래피, 진한 네이비, 흰 바탕, 주황 포인트. 상세보기 중요도는 별점, 관계 수는 N건.
- 상세보기 순서: 핵심사건 → 사건 개요 → 원인 및 배경 → 결과 및 영향 → 관련 지도자 → 동시기의 한반도 → 자료 근거 → 근거 위치 → MIND MAP 관련 개념. 관계해설에서 돌아가기 및 스크롤·모바일 패널 상태 복원.
- 온라인 기본 데이터와 로컬 파일의 분리. 온라인 업로드는 선택한 패치만 저장, 로컬 데이터 자동 공개 금지. PAT를 코드, 로그, JSON, 백업, 깃 이력에 남기지 말 것.
- 책 기반 데이터는 출처와 위치 보존. 사실·해석·추론 및 관계 유형 구별. 역사 데이터의 임의 수정이나 대량 생성 금지. 지도자 데이터는 아직 샘플.
- [AI도움] 사용자 지정 기본 템플릿, 연필 편집, 클립보드 기능 유지. [프롬프트+JSON] 탭별 지침/예시/ID 색인 유지. Mind Map은 책의 성격과 집필 의도를 고려하여 권말 인덱스에 들어갈 만한 개념 추출.
- 기존 사용자의 로컬 데이터 보존을 최우선. 저장소 키를 임의로 변경하거나 전체 초기화하지 말 것. 마이그레이션 시 사본 확보, 실패 시 원본 보존.

## 2. 파일 구성 및 소스
- index.html: 현재 UI, CSS, 내장 샘플, 전체 JS를 한 파일에 포함. 초기 버전의 함수와 후속 버전에서 덮어쓴 함수/이벤트 핸들러가 공존. 특히 showEvent, showRelation, renderRulers, 업로드 핸들러의 최종 할당에 주의.
- data/database.json: schema_version 1, events/relations/sources (47/44/1). 지역 열거형 regionNames, fullRegionOrder. 사건 날짜는 date, start_year, end_year; 일부 기존 start_year 소수점은 배치용 값. 중요도 정수 1~5.
- data/mindmap.json: schema_version 1, kind mindmap, concepts/relations. history_id/concept_id 선택. 관계 from/to/type/description.
- data/rulers.json: 재위 구간별 id, name, group, dynasty, start, end, aliases/epithet/person_id/dynasty_parent 선택. 20개 샘플; 연표의 완전성이나 사실 검증을 보장하지 않음.
- manifest.json, sw.js, icon-192.png, icon-512.png: PWA. 캐시 버전 history-nexus-v08-3. 앱 scope/id 유지.
- README.md: 실행과 배포, 이전 버전 변경사항. 이 문서가 최신 유지보수 기준.
- tests/smoke.py: Chromium 직접 HTML 로딩과 모의 localStorage의 회귀 테스트. Python playwright 및 Chromium 필요. 실제 원격 접근은 테스트하지 않음.

## 3. 중요 함수 및 데이터 흐름
- 초기화: init07 → init06 → loadPublished, 저장소 로드 → collect07 → installHistory. 기존 v0.4/v0.6 데이터 마이그레이션 포함.
- 병합: validate, merge, mergeMind, keepVariant, diffData, collect07. 데이터 원본 파일 목록 shelf를 보관하며 현재 localH/localM을 계산. dataFor/parts로 온라인/로컬/통합 뷰 조회.
- 그래프: buildScale, layout, draw, updateCamera, focus, fit, focusNodes, ensureIndex. Mind Map: drawMind, mindFlight, mindFit, mindTransform, selectMind, linkHistory.
- 상세보기: showEvent, showRelation, returnToDetail, variantsAfter, renderRulers. showEvent는 후속 버전에서 래핑됨.
- 입출력: preview06, targetChanged, remote06, validatedRemote, extractionGuide, FIELDS, xlsx, zipStore. Github 원격 contents API는 GET 후 sha를 포함해 PUT하는 방식.
- 프롬프트: DEFAULT_PROMPT, templateError, makePrompt, relationText, sourceText, copyPrompt.
- 저장소: IndexedDB DB history-nexus-local, object store snapshots, key nexus-v07-shelf (변경 금지). 대체 localStorage 동일 키. shelf.version=1. 사용자 프롬프트 nexus-ai-help-template-v2, GitHub 저장소/브랜치 nexus-repo. 인증 토큰 메모리만. 새 버전 번호와 데이터 저장 스키마 버전은 별개.

## 4. v0.8에서 수정한 문제
1. UI 별점 및 N건. 0건도 명시. 수치는 내부 JSON/XLSX에서 유지.
2. 연도 0/비정상 값과 지역·관계 유형의 상속 프로퍼티 이름, 위험한 JSON 키 거절. 소수점 배치 연도 호환성 유지.
3. Mind Map의 동일 방향/동일 관계 유형/동일 끝점 중복 차단.
4. 탐색 기록의 삭제된 사건 정리, 빈 데이터의 관계 화면 정리, 출처 변경 시 관계해설 초기화.
5. 비동기 파일 읽기의 낡은 결과 방지, 읽기 중 적용 차단, 마지막 선택 JSON은 검증 통과 후 기록.
6. 초기화/읽기/검증 실패 시 로컬 변경 및 빈 백업 차단. IndexedDB 읽기 실패를 조용히 무시하지 않음. 대체 스냅샷의 기본 이관 지원.
7. 전체 보기 범위 계산에서 대형 배열 전개 제거, 작은 뷰포트 보호. PWA 캐시 버전 갱신.

## 5. 다음 개발 우선순위 — 정적 코드 검토로 발굴한 위험 (아직 미해결)
### P0 데이터 보호/원격 배포
- IndexedDB와 localStorage 양쪽에 서로 다른 스냅샷이 존재하면 우선순위만으로 선택되는 문제. 두 저장소의 revision/updated_at/해시 및 복구 화면 구현. 브라우저 탭 두 개가 같은 shelf를 읽고 동시에 저장하면 마지막 쓰기가 앞선 변경을 덮을 위험. IndexedDB 트랜잭션 안에서 버전 비교 및 충돌 해결, BroadcastChannel 등을 사용.
- checkShelf07은 활성/비활성 파일 전체를 한 번에 병합 검사함. 별도로는 정상인 상충 자료가 비활성 상태로 공존할 수 없는 구조. 개별 패치 구조 검증과 활성 조합 검증을 분리하고 의존성 그래프를 표시.
- 원격 업데이트 이후 localH/localM의 델타가 이전 공개 버전에 기반해 남을 수 있음. 원본 shelf의 패치로 재계산하고 충돌 시 로컬 원본 보존/격리. 공개 데이터 수신 실패 시 loadPublished가 내장 샘플로 조용히 돌아감. 실제 로딩 출처(원격/캐시/내장)와 revision, 오류를 지속 표시. 잘못된 내장 데이터 기반으로 업데이트 판단하지 않도록 방어.
- GitHub Contents API의 SHA 충돌은 저장 실패 후 재확인만 안내함. 원격 새 버전 읽기/차이 미리보기/충돌 재검토/재시도/버전 복원 기능 필요. 토큰 절대로 저장하거나 출력하지 말 것. 원격 파일이 커질 때 분할 데이터와 manifest 인덱스, 원자적 커밋 설계.
- 전체 스냅샷 백업 외에 원본 패치별 체크섬, 검증 실패 복구 UI, 저장 용량 사전 경고 및 안전한 마이그레이션 테스트.
### P1 역사 정확성 및 데이터 규격
- start_year 소수점(월이나 배치용 순서)과 display date 혼재. 연도/기간/날짜 정밀도/배치 기준을 독립 필드로 설계. BCE/CE 경계의 연도 0 미사용과 시각적 시간축 규칙을 함께 검증.
- 가변 연도 간격이 불연속적으로 압축되어 실제 시간 차를 오해할 수 있음. 축척 전환 표시, 같은 연도 묶음, 광역/기간 사건, 안정적인 지역 계층 및 고정 순서. 지역은 현재 정적 열거형이라 새로운 세부 지역이 늘어날 때 제약.
- 현재 관계는 direct/indirect/background 위주. 포함/동시대/대조/피드백 관계를 인과 경로에서 제외할 별도 타입으로 정의. 시간역행 검사는 장기 과정/상호작용에 별도 규칙 필요.
- 병합 후 interpretations/evidence_records의 개별 출처를 보여주지만 현재 출처 필터는 주로 사건/관계의 sources 배열만 검사함. AI도움 makePrompt/sourceText도 기본 설명 중심이라 선택 출처 및 추가 해석과 불일치 가능. 출처별 주장/해석을 선택한 필터와 UI/AI/XLSX에 일관되게 반영.
- 추출 프롬프트는 전체 색인을 담음. 수만 사건에서 지나치게 긴 복사본이 될 위험. 범위별 색인, ID 사전 별도 파일, 중복 판정 보류 목록, 명시적인 cross-reference와 단순 제목 일치 구분.
- 지도자 샘플에는 중간 공백이 있으므로 완전한 연표로 오해할 수 있음. UI의 관련 지도자 제목에서 '샘플'은 제거한 사용자 요청을 지키되 팝업 자체에는 데이터 범위와 공백을 고지. 공동통치/복위/대립교황/동명이인을 실제 모델로 확장, 텍스트 이름 탐지의 오탐 방지.
### P2 성능/UI/유지보수
- draw는 노드·엣지·미니맵 전체를 다시 만들고 updateCamera는 매 프레임 전체 DOM을 순회. 레이아웃/공간 인덱스 캐시, 화면 주변 렌더링, 시맨틱 줌 그룹, Web Worker, 벤치마크(500/5,000/50,000)부터. 단순히 50,000개 지원이라고 주장하지 말 것.
- Mind Map은 m_war 또는 첫 노드 중심으로 원형 링을 배치하므로 연결 강도나 군집과 무관하고, ID가 추가될 때 위치가 이동. 연결 구조 기반 클러스터, 좌표 안정화 및 저장, 원형 링 간 충돌 방지. 방향성이 있는/없는 관계 시각적 구분.
- 작은 화면에서 패널이 캔버스를 가리고 터치 타깃이 작아지는 경우, 안전 영역/회전/키보드/터치 입력/초점 및 접근성 테스트. 카메라 애니메이션 중 모드 전환, 팝업 ESC, 브라우저 뒤로가기 검증.
- XLSX: 지금은 모든 셀을 inlineStr 텍스트로 저장. 숫자 연도/중요도의 정렬·계산이 필요하면 숫자형 열과 날짜 표시를 분리. 자료 근거 열이 실제 책 제목이 아닌 evidence(위치)인 문제 수정. 내보내기 범위 및 사용 중인 필터가 일치하는지 검증. 긴 셀 텍스트 절단 경고 필요.
- 한 파일에 CSS/JS와 오래된 핸들러가 중복되어 유지보수 난이도 높음. 모듈 분리(source)와 단일 HTML 오프라인 빌드(output) 이원화 권장. 바로 대형 리팩터링하지 말고 먼저 회귀 테스트를 확보한 뒤 단계별 분리.
- 서비스워커 캐시 업데이트 및 오프라인/온라인 전환, 데이터 버전 일관성, 캐시 갱신 실패 시 메시지 검증. 파일 경로/도메인 변경 시 저장소가 달라지는 점 안내.

## 6. 회귀 테스트 계약
- 샘플 47개 사건/44개 관계, 데이터 JSON과 내장 샘플이 동일하고 기본 데이터 유효.
- 1/3/5점 별점, 0/1/N건, 상세 순서, 관계 해설 복귀 후 기존 선택과 스크롤 유지. 검색, 필터, 확대, 집중 모드, 이전/다음.
- 역사↔마인드맵 상호 링크, 지도자 팝업, AI 프롬프트 편집/복사, 추출 프롬프트에 탭별 예제/권말 인덱스 문구, 사용자 정의 XLSX.
- 신규 로컬 파일·중복·충돌·삭제·비활성·백업 복원·재접속·저장 실패·다중 탭. 온라인 저장 시 로컬 데이터 전송 0건, 원격 SHA 충돌 재현.
- PC, 모바일 뷰포트, 실제 Android/iOS, GitHub Pages의 HTTPS PWA. 데이터 규모별 성능 수치 기록.
- 현재 테스트는 실제 Chromium HTML 직접 로딩 및 모의 localStorage. localhost가 관리자 정책으로 차단되어 실제 IndexedDB/PWA/GitHub/OS 클립보드/휴대폰은 미검증. 보안 경고를 회피하지 않고 실제 대상 환경에서 검증할 것.
