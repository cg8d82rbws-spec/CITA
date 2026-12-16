# CITA

한 Next.js App Router 프로젝트에서 강서·발산·마곡 소개팅 신청, 승인, 참가자 카드, 호감 선택과 관리자 도구를 제공합니다.

|경로|용도|
|---|---|
| / | 일정 선택, 신청, 내 신청 확인 |
| /admin | 관리자 로그인과 실제 회차 관리 |
| /admin/test | 모의 회차와 가상 신청자 |
| /api | POST 신청 및 관리 요청 |
| /api/posters/[id] | 공개 포스터만 조회 |

## 로컬 개발

Node.js 24와 npm을 사용합니다. 새로 내려받은 경우 .env.example을 .env.local로 복사하고 ADMIN_SECRET을 20자 이상의 새 무작위 비밀번호로 채우세요. 기존 설정은 덮어쓰지 마세요.

    npm ci
    npm run dev

http://localhost:3000 에서 확인합니다. 개발 전용 file:local.db는 첫 API 호출에 초기화됩니다. 테스트는 별도 메모리 DB에서 실행합니다.

    npm test
    npm run typecheck
    npm run build

## Vercel과 Turso

1. [Turso](https://app.turso.tech/)에서 빈 데이터베이스를 만들고 해당 DB의 URL과 쓰기 가능한 인증 토큰을 준비합니다.
2. [Vercel Import](https://vercel.com/new)에서 GitHub 저장소를 선택합니다. 루트는 저장소 최상위, 프레임워크는 Next.js, 운영 브랜치는 main입니다.
3. Vercel 프로젝트의 Production 환경에 아래 세 값을 등록하고 Deploy를 실행합니다. 토큰과 관리자 비밀번호는 Sensitive로 설정합니다. 미리보기에는 운영 DB나 운영 비밀번호를 연결하지 마세요.
4. /admin/test에서 가상 신청자와 승인 절차를 확인한 뒤 /admin에서 실제 일정을 등록합니다. 이전 서비스와 로컬 DB의 기록은 자동 이전되지 않습니다. 기존 접수 자료를 이전하려면 별도 백업과 대조가 필요합니다.
5. 이후 main 변경 시 Vercel Git 연동이 빌드와 배포를 수행합니다. GitHub Actions는 테스트와 빌드를 독립적으로 검증합니다. 환경 변수 변경 시 재배포해야 합니다.

|변수|운영 값|
|---|---|
|TURSO_DATABASE_URL|Turso에서 발급된 libsql 형식의 URL|
|TURSO_AUTH_TOKEN|해당 DB로 범위를 제한한 토큰|
|ADMIN_SECRET|관리자 전용 무작위 비밀번호 20자 이상|

[Vercel 이용약관 제4조](https://vercel.com/legal/terms)에 따라 Hobby는 개인 또는 비상업 용도에 한합니다. 유료 행사의 영업용 서비스는 상업 이용이 허용된 요금제에서 운영하세요. 실제 자료를 수집하기 전에 DB 저장 지역, 개인정보 보관 및 국외 이전 고지, 용량 한도를 확인하세요. 가입 플랜별 제공량은 바뀔 수 있습니다.

## 데이터와 운영

- lib/database.ts에서 개발용 파일 DB와 운영용 HTTPS libSQL 연결을 구분합니다. 배포 시 로컬 파일로 대체하지 않습니다. 빈 DB에 최초 한 번 스키마를 생성합니다. 이후 변경은 별도 버전의 마이그레이션이 필요합니다.
- 신청 사진은 브라우저에서 축소하고 DB에 본문과 함께 트랜잭션으로 저장합니다. 공개 포스터와 신청자 사진의 경로를 분리합니다. 이미지와 백업을 Git에 넣지 마세요.
- 단일 조회는 1행, 목록은 기본 500행, 공개 일정은 120행, 사진은 최대 8개 조각으로 제한합니다. 대량 운영 전에는 관리자 목록과 내보내기에 페이지 처리를 추가하세요. 집계는 LIMIT과 별개로 조건에 맞는 여러 행을 읽습니다.
- 일정은 화면이 보일 때 60초마다 갱신합니다. 요청은 최대 10초로 설정했습니다. 만료 자료는 API 요청 시 묶음 단위로 삭제되며 예약 작업은 없습니다.
- React + TypeScript 및 Tailwind로 메인 화면과 달력을 구현했습니다. 기존 신청서, 관리자 인터랙션 및 백업 기능은 public/forms.js에 유지합니다. 매칭 결과는 관리자 인증 후에만 반환합니다.
