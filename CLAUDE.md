# CLAUDE.md

이 파일은 Claude Code (claude.ai/code)가 이 저장소에서 작업할 때 참고할 가이드를 제공합니다.

## 프로젝트 개요

VibeCoding Module 1 프로젝트는 바닐라 JavaScript, HTML5, CSS3로 구현된 독립적인 웹 애플리케이션 모음입니다. 프로젝트들은 브라우저 기반으로 동작하며 빌드 단계가 필요 없습니다. 단, 주식 분석 시스템은 Node.js/Express 백엔드를 사용합니다.

## 프로젝트 구조

### 1. 관리자 대시보드 (`index.html`)
- 인라인 JavaScript를 포함한 독립형 단일 페이지 애플리케이션
- 로그인 시스템 (고정 계정: admin / admin1234)
- 시스템 모니터링 대시보드 및 활동 로그
- 모든 로직, 스타일, 마크업이 하나의 파일에 포함

### 2. 테트리스 게임
- **기본 테트리스** (`tetris.html`): HTML5 Canvas API를 사용한 클래식 테트리스 구현
- **테트리스 이펙트** (`tetris-effect.html`): 향상된 버전으로 다음 기능 포함:
  - 별도 캔버스(`#bgCanvas`)에 렌더링되는 3D 배경 효과
  - 시각 효과를 위한 파티클 시스템 (`#particleCanvas`)
  - 레벨에 따라 변경되는 10가지 테마 시스템
  - 점수 기반 진행 (1000점마다 레벨 업)
  - 부드러운 애니메이션을 위한 성능 최적화
  - 다중 캔버스 레이어: 배경(z-index: 0), 게임(z-index: 1), 파티클(z-index: 10)

### 3. 주식 분석 시스템
- **프론트엔드** (`stock-analysis-3d.html`):
  - 3D 차트 시각화를 위해 Plotly.js 사용 (CDN: https://cdn.plot.ly/plotly-2.27.0.min.js)
  - PER, PBR, ROE, 부채비율을 기반으로 주식 분석
  - 신뢰도 점수와 함께 매수/보유/매도 추천 제공
  - 한국 주요 기업 9곳 지원

- **백엔드** (`server.js`):
  - CORS가 활성화된 Express 서버
  - 네이버 금융 API에서 실시간 주식 데이터 가져오기 (`https://m.stock.naver.com/api/stock/{code}/basic`)
  - `analyzeStock()` 함수에 커스텀 분석 로직 구현
  - `financialData` 객체에 더미 재무 데이터 저장 (PER, PBR, ROE, 부채비율)
  - `stockCodes` 객체에 종목 코드 매핑 (기업명 → 종목코드)

#### 주식 분석 로직
분석 알고리즘은 다음 기준으로 주식을 평가합니다:
- **매수 추천**: PER < 15 AND PBR < 1.5 AND ROE > 8 AND 부채비율 < 50%, 또는 PBR < 1.0, 또는 PER < 10 (낮은 부채비율과 함께)
- **보유 추천**: PER < 20 AND PBR < 2.0
- **매도 추천**: PER > 30 OR PBR > 3.0
- 추가 고려 사항: 최근 가격 모멘텀, ROE 품질, 부채비율 수준

## 개발 명령어

### 주식 분석 서버 실행
```bash
npm start
# http://localhost:3000 에서 Express 서버 시작
```

### 의존성 설치
```bash
npm install
# express, cors, axios 설치
```

### HTML 애플리케이션 실행
게임과 관리자 대시보드는 서버가 필요 없습니다. `.html` 파일을 브라우저에서 직접 열면 됩니다.

## 주요 기술 패턴

### 캔버스 기반 게임
- HTML5 Canvas API와 requestAnimationFrame을 사용하여 부드러운 렌더링 구현
- 테트리스 이펙트는 관심사 분리를 위해 다중 레이어 캔버스 사용:
  - 3D 효과용 배경 캔버스
  - 테트리스 그리드용 메인 게임 캔버스
  - 효과용 파티클 캔버스
- 성능 중요 코드에서 불필요한 DOM 조작 회피

### 독립형 아키텍처
각 HTML 파일은 완전히 독립적으로 구성:
- `<style>` 태그에 모든 CSS 포함
- `<script>` 태그에 모든 JavaScript 포함
- Plotly.js(주식 분석만 해당)를 제외하고 외부 의존성 없음

### API 통합
주식 분석 프론트엔드는 백엔드 API와 통신:
- `GET /api/stock/:name` - 특정 기업의 분석 데이터 가져오기
- `GET /api/stocks` - 지원하는 모든 기업 목록
- 백엔드가 네이버 금융으로의 요청을 프록시하여 CORS 문제 해결

## 주식 분석 시스템 수정

### 새 기업 추가
1. `server.js`의 `stockCodes` 객체에 기업명과 종목코드 추가
2. `financialData` 객체에 해당 기업의 재무 데이터 추가 (PER, PBR, ROE, 부채비율)

### 분석 기준 조정
`server.js`의 `analyzeStock()` 함수를 수정합니다. 이 함수는 다음을 반환:
- `recommendation`: 'buy', 'hold', 또는 'sell'
- `confidence`: 백분율 (0-100)
- `reasons`: 추천 이유를 설명하는 문자열 배열

### 테마 진행 속도 변경
`tetris-effect.html`에서 테마는 `themes` 배열에 정의되어 있으며 레벨에 따라 전환됩니다. 테마 데이터나 레벨 계산 로직(`Math.floor(score / 1000)`)을 수정하여 진행 속도를 조정할 수 있습니다.
