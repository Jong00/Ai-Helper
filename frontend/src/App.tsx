import { useEffect, useRef, useState } from 'react'

import ModeSelector from './components/ModeSelector'
import DocumentPanel from './components/DocumentPanel'
import ChatPanel from './components/ChatPanel'
import ConversationTabs from './components/ConversationTabs'

import {
  sendMessage,
  getDocuments,
  uploadDocument,
  generateTitle
} from './api/client'

import type {
  ChatMode,
  ConversationTab,
  DocumentInfo
} from './types'

import './App.css'


// 신규 대화 생성

function createTab(id: number): ConversationTab {

  return {
    id,
    title: '새 대화',
    mode: 'rag',
    messages: [],
    loading: false,
    error: ''
  }
}


export default function App() {

  // 대화 탭 관리

  const [tabs, setTabs] = useState<ConversationTab[]>([
    createTab(1)
  ])

  const [activeId, setActiveId] = useState(1)

  const nextId = useRef(2)

  const activeTab =
    tabs.find(tab => tab.id === activeId) ?? tabs[0]


  // 문서 관리

  const [documents, setDocuments] =
    useState<DocumentInfo[]>([])

  const [uploading, setUploading] = useState(false)

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')


  // 최초 문서 목록 조회

  useEffect(() => {

    getDocuments()
      .then(setDocuments)
      .catch(() => {
        setError('문서 목록을 불러오지 못했습니다.')
      })

  }, [])


  // 특정 대화 탭 상태 변경

  function updateTab(
    id: number,
    updater: (tab: ConversationTab) => ConversationTab
  ) {

    setTabs(prev =>
      prev.map(tab =>
        tab.id === id ? updater(tab) : tab
      )
    )
  }


  // 신규 대화 탭 생성

  function handleNewChat() {

    const id = nextId.current++

    setTabs(prev => [
      ...prev,
      createTab(id)
    ])

    setActiveId(id)
  }


  // 대화 탭 닫기

  function handleCloseTab(id: number) {

    const target = tabs.find(tab => tab.id === id)

    if (!target || target.loading) return

    const remaining = tabs.filter(
      tab => tab.id !== id
    )

    // 마지막 탭을 닫으면 새 대화 생성

    if (remaining.length === 0) {

      const newId = nextId.current++

      setTabs([createTab(newId)])
      setActiveId(newId)

      return
    }

    setTabs(remaining)

    // 현재 탭을 닫으면 인접한 탭 선택

    if (activeId === id) {

      const index = tabs.findIndex(
        tab => tab.id === id
      )

      const nextTab =
        remaining[Math.min(index, remaining.length - 1)]

      setActiveId(nextTab.id)
    }
  }


  // 현재 탭의 AI 모드 변경

  function handleModeChange(mode: ChatMode) {

    updateTab(activeTab.id, tab => ({
      ...tab,
      mode
    }))
  }


  // 문서 목록 새로고침

  async function refreshDocuments() {

    try {

      setError('')
      setDocuments(await getDocuments())

    } catch {

      setError('문서 목록 조회에 실패했습니다.')

    }
  }


  // AI 채팅 요청

  async function handleSend(
    tabId: number,
    message: string
  ) {

    const target = tabs.find(
      tab => tab.id === tabId
    )

    if (!target || target.loading) return

    message = message.trim()

    if (!message) return

    const id = `${tabId}-${Date.now()}`

    const isFirstMessage =
      target.messages.length === 0


    // 사용자 메시지 등록

    updateTab(tabId, tab => ({
      ...tab,
      loading: true,
      error: '',
      title: isFirstMessage
        ? message.slice(0, 20)
        : tab.title,
      messages: [
        ...tab.messages,
        {
          id: `${id}-user`,
          role: 'user',
          content: message
        }
      ]
    }))


    try {

      const result = await sendMessage(
        message,
        target.mode
      )


      // AI 답변 등록

      updateTab(tabId, tab => ({
        ...tab,
        messages: [
          ...tab.messages,
          {
            id: `${id}-assistant`,
            role: 'assistant',
            content: result.answer,
            sources: result.sources,
            used_tools: result.used_tools
          }
        ]
      }))


      // 최초 질문에 대해서만 제목 생성

      if (isFirstMessage) {

        void generateTitle(message)
          .then(result => {

            if (!result.title.trim()) return

            updateTab(tabId, tab => ({
              ...tab,
              title: result.title
            }))

          })
          .catch(() => {
            // 제목 생성 실패 시 기존 제목 유지
          })
      }

    } catch (error) {

      updateTab(tabId, tab => ({
        ...tab,
        error:
          error instanceof Error
            ? error.message
            : 'AI 답변 생성에 실패했습니다.'
      }))

    } finally {

      updateTab(tabId, tab => ({
        ...tab,
        loading: false
      }))

    }
  }


  // PDF 파일 첨부

  async function handleUpload(file: File) {

    setError('')
    setNotice('')

    if (!file.name.toLowerCase().endsWith('.pdf')) {

      setError('PDF 파일만 첨부할 수 있습니다.')
      return
    }

    if (file.size > 20 * 1024 * 1024) {

      setError('최대 파일 크기는 20MB입니다.')
      return
    }

    setUploading(true)

    try {

      const result = await uploadDocument(file)

      setNotice(
        `${result.filename} 등록 완료 (${result.chunks}개 청크)`
      )

      await refreshDocuments()

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : '파일 등록에 실패했습니다.'
      )

    } finally {

      setUploading(false)

    }
  }


  return (

    <div className="app">

      <header className="app-header">

        <div className="brand">

          <div className="brand-icon">AI</div>

          <div>
            <h1>AI Helper</h1>
            <p>사내 업무 지원 AI</p>
          </div>

        </div>

      </header>


      <div className="workspace">

        <DocumentPanel
          documents={documents}
          uploading={uploading}
          onUpload={handleUpload}
          onRefresh={refreshDocuments}
        />


        <main className="main-panel">

          <div className="toolbar">

            <button
              className="clear-button"
              onClick={handleNewChat}
            >
              + 새 대화
            </button>

            <ModeSelector
              mode={activeTab.mode}
              onChange={handleModeChange}
              disabled={activeTab.loading}
            />

          </div>


          {/* 대화 탭 영역 */}

          <ConversationTabs
            tabs={tabs}
            activeId={activeId}
            onSelect={setActiveId}
            onClose={handleCloseTab}
          />


          {/* 공통 알림 */}

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          {notice && (
            <div className="success-message" role="status">
              {notice}
            </div>
          )}


          {/* 대화별 채팅 화면 */}

          {tabs.map(tab => (

            <div
              key={tab.id}
              className="conversation-view"
              hidden={tab.id !== activeId}
            >

              {tab.error && (
                <div
                  className="error-message"
                  role="alert"
                >
                  {tab.error}
                </div>
              )}

              <ChatPanel
                mode={tab.mode}
                messages={tab.messages}
                loading={tab.loading}
                onSend={message =>
                  handleSend(tab.id, message)
                }
              />

            </div>

          ))}

        </main>

      </div>

    </div>
  )
}