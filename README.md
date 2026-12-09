# 내 주변 날씨 아키텍처와 배포

[내 주변 날씨](https://nearby-weather-kr.pages.dev/)는 휴대폰 브라우저에서 현재 위치의 날씨를 보여주는 정적 웹사이트예요. 소스는 공개 깃허브 저장소에 있고, GitHub Actions가 Cloudflare Pages에 자동으로 배포해요.

| 항목 | 현재 구성 |
| --- | --- |
| 사이트 주소 | [nearby-weather-kr.pages.dev](https://nearby-weather-kr.pages.dev/) |
| 소스 저장소 | [ryan041621/nearby-weather-kr](https://github.com/ryan041621/nearby-weather-kr) · 공개 |
| 운영 브랜치 | `main` |
| Cloudflare Pages 프로젝트 | `nearby-weather-kr` |
| 배포 설정 | [`.github/workflows/deploy.yml`](https://github.com/ryan041621/nearby-weather-kr/blob/main/.github/workflows/deploy.yml) |
| 확인한 자동 배포 | [테스트 커밋으로 실행된 GitHub Actions](https://github.com/ryan041621/nearby-weather-kr/actions/runs/48252877670) · 성공 |

## 1. 화면과 날씨 데이터 구조

```text
갤럭시 브라우저
  ├─ Cloudflare Pages에서 HTML·JavaScript와 행정구역 경계 파일을 내려받음
  ├─ ‘내 위치 날씨 보기’를 누르면 브라우저가 위치 권한을 요청함
  ├─ 받은 좌표를 경계 데이터와 비교해 시·구·동을 찾음
  └─ Open-Meteo에 좌표를 보내 날씨를 받고 화면에 표시함
```

- **Cloudflare Pages**는 화면 코드와 행정구역 경계 파일을 HTTPS로 제공해요.
- **휴대폰 브라우저**는 위도·경도를 받아 행정동을 계산해요. 읍·면 지역이면 읍·면 이름이 나와요. 행정구역을 찾지 못하면 위치 이름을 `현재 위치`로 표시해요.
- **Open-Meteo**는 현재 기온·체감온도·습도, 오늘 최고·최저 기온과 강수확률, 시간별 예보를 제공해요. 날씨 요청에는 위도·경도를 소수점 셋째 자리로 반올림해 보내요. [Open-Meteo API 문서](https://open-meteo.com/en/docs)

행정구역 경계는 배포에 포함된 JSON 파일이에요. 사이트에 연결된 데이터베이스는 없고, 위치 이름은 브라우저에서 계산해요.

## 2. 깃허브 소스 구성

| 파일 | 하는 일 |
| --- | --- |
| `index.html` | 날씨 카드, 도시 선택, 버튼, 배경 등 화면 구성 |
| `weather.js` | 위치 권한 요청, 날씨 API 호출, 기온·예보와 아이콘 표시 |
| `districts.js` | 좌표와 행정구역 경계를 비교해 시·구·동 찾기 |
| `districts-202610/` | 조회 위치 근처의 경계만 읽을 수 있게 구역별로 나눈 JSON 파일 |
| `district-data-license.txt` | 행정구역 데이터 출처와 라이선스 |
| `.github/workflows/deploy.yml` | `main` 변경 시 실행되는 Cloudflare 자동 배포 설정 |

공개 저장소는 로그인 없이 볼 수 있고, **Code → Download ZIP**으로 전체 파일을 내려받을 수 있어요. VS Code에서 직접 수정하고 깃허브에 다시 올리려면 **저장소를 복제(clone)**해서 작업하면 돼요. 이 저장소에 푸시하려면 쓰기 권한이 있는 깃허브 계정이 필요해요.

```powershell
git clone https://github.com/ryan041621/nearby-weather-kr.git
cd nearby-weather-kr
```

## 3. 수정한 파일이 사이트에 반영되는 과정

```text
VS Code에서 수정 → GitHub main에 푸시
                 → GitHub Actions가 배포 파일을 dist/에 모음
                 → Wrangler가 Cloudflare Pages의 운영 환경에 업로드
                 → 같은 pages.dev 주소에 새 버전이 표시됨
```

예를 들어 `index.html`을 수정했다면 복제한 저장소의 터미널에서 다음 명령을 실행해요.

```powershell
git add index.html
git commit -m "Update weather page"
git push origin main
```

GitHub Actions는 `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`을 **저장소의 Actions Secrets**에서 읽어요. 이 값은 소스 파일에 넣지 않아요. 배포가 끝나면 [GitHub Actions 탭](https://github.com/ryan041621/nearby-weather-kr/actions)에서 결과를 확인하고 사이트를 새로고침하세요. [Cloudflare Pages 자동 배포 문서](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)

## 4. Cloudflare 주소 생성과 개인 도메인 연결

**현재 주소**인 `nearby-weather-kr.pages.dev`는 Cloudflare Pages 프로젝트를 만들 때 받은 기본 HTTPS 주소예요. 이 주소만 쓴다면 도메인을 따로 구매할 필요가 없어요.

**개인 도메인**을 쓰고 싶다면, 예를 들어 이미 보유한 `example.com`의 하위 주소를 붙일 수 있어요. 아래 `weather.example.com`은 설정 예시예요.

1. Cloudflare 대시보드에서 **Workers 및 Pages → nearby-weather-kr → 사용자 설정 도메인(Custom domains)**으로 들어가요.
2. **Set up a custom domain**을 누르고 `weather.example.com`을 입력해요.
3. Cloudflare가 해당 도메인의 DNS를 관리하면 안내에 따라 연결해요. 외부 업체가 DNS를 관리한다면 그 업체 설정에서 `weather`의 **CNAME** 대상을 `nearby-weather-kr.pages.dev`로 지정해요.
4. 상태가 **Active**로 바뀌면 새 HTTPS 주소를 열어 날씨와 휴대폰 위치 권한을 확인해요.

`example.com` 자체를 연결할 때는 해당 도메인을 Cloudflare에 추가하고 등록업체에서 네임서버를 Cloudflare로 지정해야 해요. [Cloudflare Pages 사용자 설정 도메인 안내](https://developers.cloudflare.com/pages/configuration/custom-domains/)
