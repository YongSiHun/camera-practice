# Camera Practice

브라우저에서 카메라 광학과 촬영을 연습하는 한국어 학습 플랫폼입니다. React, TypeScript, Zustand, Canvas, Vite를 사용합니다. 학습 진도와 프리셋은 LocalStorage, 촬영한 가상 사진은 IndexedDB에 저장합니다. 사용자 사진 보정은 메모리에서 수행합니다.

## 실행과 검증

Node 22와 Yarn Classic 환경에서 `yarn install --frozen-lockfile`, `yarn dev` 순서로 실행하고 출력된 주소의 /camera-practice/ 경로를 엽니다. `yarn lint`, `yarn test`, `yarn build`로 검사합니다. `yarn preview`는 dist를 제공합니다. GitHub Pages의 Source를 GitHub Actions로 선택하면 main 푸시 후 워크플로가 검사하고 dist를 배포합니다.

## 화면과 구조

대시보드, 15개 학습 과정, 주제별 인터랙티브 실습, 16개 장면의 가상 카메라, 비교 실험실, 촬영 갤러리, 미션 10개, 계산기 20개, 사진 보정실, 용어 사전과 학습 기록 화면을 제공합니다. 해시 라우팅으로 직접 접근과 새로고침을 지원합니다.

src/content.mjs의 lessons에 고유 ID, 이론, 사례, 용어, 퀴즈를 작성합니다. src/labs.mjs에서 같은 순서에 실습을 연결합니다. 계산기는 calculators.mjs, 평가 기준은 missions.ts에 추가합니다. domain.ts가 노출 및 광학 계산, render.mjs가 절차적 장면, image.mjs가 픽셀 편집과 EXIF 해석을 담당합니다. 테스트는 tests에 있습니다.

## 모델과 이미지 출처

센서 광량은 장면 휘도 × 셔터 시간 ÷ F값²에 비례합니다. ND는 광량을 줄이고 ISO는 출력 이득을 변경합니다. 심도는 얇은 렌즈와 센서 대각선에 비례한 허용 착란원에 기반합니다. 원근감은 촬영 위치를 기준으로 계산합니다. 장면은 직접 작성한 다층 일러스트이며 흐림, 손떨림, 측광 가중치, 화이트밸런스와 노이즈는 교육용 근사입니다. 외부 이미지나 제조사 RAW 디코더를 사용하지 않습니다. 개별 장비의 노출과 색을 예측하는 도구로 사용하기에는 한계가 있습니다.

프로덕션 빌드 후 yarn test:e2e로 브라우저 흐름을 검사합니다. Windows에서는 설치된 Edge를 사용하고, 다른 환경에서는 BROWSER_PATH를 Chromium 실행 파일 경로로 설정합니다. 기능별 범위와 미구현 항목은 IMPLEMENTATION_PLAN.md를 참고하세요.
