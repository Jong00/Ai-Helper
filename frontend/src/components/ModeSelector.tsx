import type { ChatMode } from '../types'

interface Props {
  mode: ChatMode
  onChange: (mode: ChatMode) => void
  disabled: boolean
}

export default function ModeSelector({
  mode,
  onChange,
  disabled
}: Props) {

  return (
    <div className="mode-selector">

      <label htmlFor="chat-mode">
        AI 모드
      </label>

      <select
        id="chat-mode"
        value={mode}
        disabled={disabled}
        onChange={event =>
          onChange(event.target.value as ChatMode)
        }
      >
        <option value="chat">일반 Chat</option>
        <option value="rag">RAG 검색</option>
        <option value="agent">AI Agent</option>
      </select>

    </div>
  )
}