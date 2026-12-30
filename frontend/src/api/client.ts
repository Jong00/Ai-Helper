import type {
  ChatMode,
  ChatResponse,
  DocumentInfo,
  UploadResponse,
  TitleResponse
} from '../types'

// 백엔드 API 기본 경로
const API_BASE = '/api'

// 공통 API 요청 및 응답 처리
async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {

  const response = await fetch(
    `${API_BASE}${path}`,
    options
  )

  // API 요청 실패 시 오류 처리
  if (!response.ok) {
    const detail = await response.text()

    throw new Error(
      `API 오류 (${response.status}): ${detail}`
    )
  }
  
  // JSON 응답 반환
  return response.json() as Promise<T>
}

// AI 채팅 요청
export function sendMessage(
  message: string,
  mode: ChatMode
): Promise<ChatResponse> {

  // 채팅 모드별 API 경로 정의
  const endpoints = {
    chat: '/chat',
    rag: '/rag/chat',
    agent: '/agent/chat'
  }

  return request<ChatResponse>(endpoints[mode], {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ message })
  })
}

// 문서 목록 조회
export function getDocuments(): Promise<DocumentInfo[]> {

  return request<DocumentInfo[]>('/documents')
}

// PDF 업로드
export function uploadDocument(
  file: File
): Promise<UploadResponse> {

  const formData = new FormData()

  formData.append('file', file)

  return request<UploadResponse>('/documents/upload', {
    method: 'POST',
    body: formData
  })
}

// 대화 제목 자동 생성
export function generateTitle(
  message: string
): Promise<TitleResponse> {

  return request<TitleResponse>('/chat/title', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ message })
  })
}