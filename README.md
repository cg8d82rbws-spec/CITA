# CITA · GitHub에서 Cloudflare로 배포하기

신청 페이지, 관리자 화면, 모의 테스트를 한 개의 Cloudflare Worker에서 실행합니다. GitHub에는 코드와 배포 설정만 보관합니다. GitHub Pages만으로는 신청서 저장과 관리자 인증을 처리할 수 없습니다.

## 1. GitHub 준비

[GitHub에서 새 저장소 만들기](https://github.com/new)에서 `cita`라는 **Private** 저장소를 만듭니다. 초기 파일을 만들지 않고 기본 브랜치는 `main`으로 둡니다. 저장소 주소를 작업 대화에 알려 주세요. 비밀번호나 토큰은 채팅에 보내지 마세요.

직접 업로드하는 경우 ZIP을 풀고 **.github/workflows/deploy.yml을 포함한** 프로젝트 내용이 저장소 루트에 오게 올립니다. ZIP 파일 자체나 상위 폴더를 올리면 Actions가 실행되지 않습니다. Git이 설치된 컴퓨터에서 새로 압축을 푼 폴더를 열고 아래 명령을 실행할 수도 있습니다. OWNER는 본인 GitHub 아이디로 바꿉니다.

```sh
git init -b main
git add .
git commit -m "Set up CITA"
git remote add origin https://github.com/OWNER/cita.git
git push -u origin main
```

첫 푸시에서는 Actions의 CITA → verify만 실행됩니다. 테스트에 실패하면 배포하지 않습니다.

## 2. Cloudflare 무료 계정 준비

1. [Cloudflare 대시보드](https://dash.cloudflare.com/)에서 Workers & Pages를 열고 무료 요금제와 workers.dev 하위 도메인을 설정합니다. 기존에 사용 중이면 그대로 두세요.
2. 계정 ID(Account ID)를 확인합니다. 사이트의 Zone ID와 다릅니다.
3. [API 토큰](https://dash.cloudflare.com/profile/api-tokens)에서 Custom Token을 만듭니다. 해당 계정만 선택하고 계정 권한 **Workers Scripts – Edit**, **D1 – Edit**를 부여합니다. 이 구성에는 DNS 변경 권한과 Global API Key가 필요 없습니다.
4. 기존에 같은 이름의 Worker 또는 D1이 없는지 확인합니다. 이름이 겹치면 첫 실행 전에 wrangler.json의 name과 database_name을 고유하게 변경합니다. 기본값은 cita-dating, cita-dating-db입니다. 배포 후 DB 이름을 바꾸면 기존 자료와 연결이 끊깁니다.

## 3. GitHub에 비밀값 등록

저장소 Settings → Secrets and variables → Actions → Secrets → New repository secret에서 다음 세 개를 각각 등록합니다.

| 이름 | 값 |
|---|---|
| CLOUDFLARE_ACCOUNT_ID | 계정 ID |
| CLOUDFLARE_API_TOKEN | 위에서 만든 제한된 토큰 |
| ADMIN_SECRET | 새 관리자 비밀번호. 20자 이상 무작위 문자열 권장 |

이 값들은 저장소 파일에 기록하지 마세요. ADMIN_SECRET을 변경하면 다음 배포에서 새 비밀번호가 적용됩니다. main 브랜치와 워크플로 수정 권한은 신뢰하는 운영자에게만 허용하세요.

## 4. 최초 배포

저장소 Actions → CITA → Run workflow에서 main을 선택합니다. verify가 성공하면 deploy가 전용 D1 데이터베이스를 찾아 없으면 생성하고, 미적용 SQL을 순서대로 실행한 뒤 Worker와 관리자 비밀값을 배포합니다. 공개 URL, 일정 API, 비로그인 관리자 접근 차단을 확인한 후 실행 요약에 링크가 표시됩니다.

- 신청 페이지는 `https://cita-dating.내하위도메인.workers.dev/`
- 관리자 화면은 `/admin`
- 가상 신청자 테스트는 `/admin/test`
- 인스타그램용 주소는 `/?utm_source=instagram`

실제 모집을 열기 전에 테스트 관리자에서 가상 신청자를 만들고 승인과 매칭을 확인하세요. 기존 사이트는 별도로 계속 운영됩니다. 현재 사이트와 새 사이트의 로그인, 통계, 행사, 신청자, 포스터 저장소는 독립적입니다. 기존 명단과 사진은 자동으로 복사되지 않습니다. 기존 17명은 코드에 들어 있는 기존 집계 기준이며 새 DB의 실제 접수 기록과 별개입니다.

## 5. 운영 전환과 자동 배포

- 기존 관리자에서 전체 회차 ZIP과 엑셀을 백업하고, 필요 시 사진 포함을 선택합니다. 개인정보가 담긴 자료는 GitHub에 올리지 마세요. ZIP은 자동 복원 파일이 아닙니다. 기존 진행 회차를 마치거나 별도 이전을 검증하고 새 링크로 전환하세요.
- 진행 중인 회차가 있으면 기존 참가자의 조회와 투표는 기존 주소를 유지합니다. 새 주소에서 일정과 포스터를 확인한 뒤 인스타 링크를 바꿉니다.
- 자동 배포를 원하면 GitHub Settings → Secrets and variables → Actions → Variables에서 `CITA_AUTO_DEPLOY` 값을 `true`로 등록합니다. 그때부터 main 푸시마다 검증 성공 후 배포됩니다. 수동 운영은 이 변수를 비워 둡니다.
- 배포 문제가 생기면 Actions 로그의 실패 단계를 먼저 확인합니다. DB 변경은 이미 반영됐을 수 있습니다. 기존 SQL을 수정하지 말고 새 파일을 drizzle/에 순번대로 추가합니다. 이전 앱으로 돌릴 때는 Cloudflare Worker의 Deployments에서 DB와 호환되는 버전을 선택하세요. 앱 롤백으로 DB가 복원되지는 않습니다.

## 비용과 보안

소규모 사용을 위해 별도의 R2 가입 없이 사진과 포스터를 D1에 나누어 저장합니다. 이미지 인코딩 때문에 저장 공간이 원본보다 커집니다. 무료 한도에 도달하면 접수나 조회가 중단될 수 있으니 D1 용량, Worker 요청량과 CPU, GitHub Actions 분을 확인하세요. 별도 도메인은 선택 사항입니다. 유료 플랜이나 결제 설정을 자동으로 켜지 않습니다.

[Workers 요금](https://developers.cloudflare.com/workers/platform/pricing/) · [D1 한도](https://developers.cloudflare.com/d1/platform/limits/) · [GitHub Actions 과금](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

## 로컬 검증

Node.js 24와 npm으로 실행합니다. `npm ci --ignore-scripts` 후 `npm run check`를 실행합니다. Linux에서 `node scripts/smoke.mjs`는 임시 DB를 만들고 로컬 Worker에서 가상 신청서, 이미지 권한 및 파기를 검사한 뒤 임시 파일을 정리합니다. 직접 개발할 경우 Git에서 제외된 .dev.vars에 로컬 전용 ADMIN_SECRET을 지정하고 `npm run dev`를 실행합니다.
