// AI 채팅 모드 정의
export type ChatMode = 'chat' | 'rag' | 'agent'

// 업로드된 문서 정보
export interface DocumentInfo {
  filename: string
  size: number
}

// RAG 답변에 사용된 출처 정보
export interface SourceInfo {
  file: string
  page: number
  distance: number
}

// 백엔드 채팅 API 응답 데이터
export interface ChatResponse {
  answer: string
  sources?: SourceInfo[]
  used_tools?: string[]
}

// 백엔드 문서 업로드 API 응답 데이터
export interface UploadResponse {
  status: string
  filename: string
  pages: number
  chunks: number
}

// 프론트엔드 채팅 메시지 데이터
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: SourceInfo[]
  used_tools?: string[]
}

// 대화 탭 정보
export interface ConversationTab {
  id: number
  title: string
  mode: ChatMode
  messages: ChatMessage[]
  loading: boolean
  error: string
}

// 대화 제목 생성 응답
export interface TitleResponse {
  title: string
}