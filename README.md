# ProTalks

**Small하게 시작하는 비즈니스 커뮤니케이션 체험 서비스**

사회초년생·신입사원을 위한 AI 기반 비즈니스 커뮤니케이션 시뮬레이션 서비스입니다. 실제 업무 상황(메일, 채팅)을 가정한 시나리오에 답변을 작성하면 AI가 평가하고 피드백을 제공합니다.

> ProTalks는 팀 프로젝트였던 [ProTalkAll](#)을 1인 프로젝트로 재설계한 버전입니다. 부가 기능은 덜어내고, AI 시뮬레이션 경험과 AWS 활용에 집중했습니다.

## 핵심 기능

- **메일 시뮬레이션** — 업무 상황에 맞는 이메일 작성 연습 및 AI 평가
- **채팅 시뮬레이션** — 실제 업무 메신저와 유사한 대화형 시뮬레이션
- **개인화 단어장** — 시뮬레이션 과정에서 발견한 표현을 자동으로 정리해주는 개인 단어장
- **단어장 퀴즈** — 저장한 표현을 짧은 퀴즈로 복습
  메일 1회 + 채팅 1회를 모두 완료하면 종합 평가 리포트가 생성됩니다.

## 기술 스택

**Frontend**

- React + TypeScript, Vite
- React Router
- TanStack Query
- Tailwind CSS
  **인증**
- AWS Cognito (`amazon-cognito-identity-js`)
  **인프라 / 배포**
- S3 + CloudFront (정적 호스팅)
- AWS CodePipeline + CodeBuild + CodeConnections (CI/CD)
  **백엔드 (별도 레포 예정)**
- AWS Lambda, API Gateway (HTTP API)
- Amazon Aurora Serverless v2 (PostgreSQL, pgvector)
- Amazon Bedrock (LLM 평가, RAG)

## 실행 방법

```bash
npm install
npm run dev
```

```bash
npm run build
```

## 배포

`main` 브랜치에 push되면 CodePipeline이 자동으로 빌드 → S3 업로드 → CloudFront 캐시 무효화까지 처리합니다.
