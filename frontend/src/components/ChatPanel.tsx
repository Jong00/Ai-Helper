import { useState, useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import type { ChatMessage, ChatMode } from '../types'

interface Props {
  mode: ChatMode
  messages: ChatMessage[]
  loading: boolean
  onSend: (message: string) => void
}

const modeInfo = {
  chat: {
    title: '무엇을 도와드릴까요?',
    description: '일반적인 질문이나 업무 관련 내용을 자유롭게 질문해 보세요.',
    placeholder: 'AI에게 질문하세요.'
  },
  rag: {
    title: '문서에서 답을 찾아드립니다.',
    description: '등록된 사내 문서를 검색하여 근거 기반 답변을 제공합니다.',
    placeholder: '등록된 문서에 대해 질문하세요.'
  },
  agent: {
    title: 'AI Agent에게 무엇을 맡길까요?',
    description: '질문에 필요한 도구를 선택하고 실행하여 답변합니다.',
    placeholder: 'AI Agent에게 요청하세요.'
  }
}

export default function ChatPanel({
  mode,
  messages,
  loading,
  onSend
}: Props) {

  const [input, setInput] = useState('')
  const messageRef = useRef<HTMLDivElement>(null)

  const currentMode = modeInfo[mode]

  useEffect(() => {

    if (messageRef.current) {
      messageRef.current.scrollTop =
        messageRef.current.scrollHeight
    }

  }, [messages, loading])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {

    event.preventDefault()

    if (!input.trim() || loading) {
      return
    }

    onSend(input.trim())
    setInput('')
  }

  return (
    <section className="chat-panel">

      <div className="messages" ref={messageRef}>

        {messages.length === 0 && (
          <div className="welcome">
            <h1>{currentMode.title}</h1>
            <p>{currentMode.description}</p>
          </div>
        )}

        {messages.map(message => (
          <div
            key={message.id}
            className={`message ${message.role}`}
          >

            <div className="message-label">
              {message.role === 'user' ? '사용자' : 'AI Helper'}
            </div>

            <div className="message-content">
              {message.content}
            </div>

            {!!message.sources?.length && (
              <div className="sources">

                <strong>검색된 참고 문서</strong>

                {message.sources.map((source, index) => (
                  <div key={index} className="source-item">
                    {source.file} · {source.page}페이지
                  </div>
                ))}

              </div>
            )}

            {!!message.used_tools?.length && (
              <div className="tools">

                <strong>사용된 AI 도구</strong>

                {message.used_tools.map((tool, index) => (
                  <span className="tool-tag" key={index}>
                    {tool}
                  </span>
                ))}

              </div>
            )}

          </div>
        ))}

        {loading && (
          <div className="loading-message">
            AI가 답변을 생성하고 있습니다...
          </div>
        )}

      </div>

      <form className="chat-input" onSubmit={handleSubmit}>

        <textarea
          value={input}
          onChange={event => setInput(event.target.value)}
          placeholder={currentMode.placeholder}
          rows={2}
          disabled={loading}
          onKeyDown={event => {

            if (
              event.key === 'Enter' &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }

          }}
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
        >
          전송
        </button>

      </form>

    </section>
  )
}