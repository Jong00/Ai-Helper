# AI Helper
사내 업무 지원을 위한 RAG 기반 AI 챗봇 프로토타입

## 주요 기능
- 일반 AI Chat
- PDF 문서 등록 및 RAG 검색
- AI Agent 기반 도구 호출

## 실행 환경
- Git
- Docker
- Docker Compose V2

## 테스트 환경
- OS : Ubuntu 24.04 LTS (VirtualBox)
- CPU : 6 vCPU
- RAM : 12GB
- GPU : 가상 머신 환경의 제약으로 미사용 (CPU 기반 추론)

## 설치 및 실행
1. 프로젝트 다운로드

```
git clone https://github.com/Jong00/Ai-Helper.git
cd Ai-Helper
```

2. Docker 컨테이너 실행

```
docker compose up -d --build
```
## 서비스 접속
- 로컬 환경 : http://localhost:8080
- 서버 환경 : http://서버IP:8080

## 참고 사항
 - 최초 실행 시 Ollama 및 필요한 AI 모델이 자동으로 설치됩니다.
 - 최초 실행 시 인터넷 연결이 필요하며 모델 다운로드로 인해 초기 실행 시간이 다소 소요될 수 있습니다.
 - CPU 기반 추론 환경에서 테스트하였으며 GPU 가속 여부에 따라 응답 속도가 달라질 수 있습니다.
