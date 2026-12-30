import type { ConversationTab } from '../types'

interface Props {
  tabs: ConversationTab[]
  activeId: number
  onSelect: (id: number) => void
  onClose: (id: number) => void
}

export default function ConversationTabs({
  tabs,
  activeId,
  onSelect,
  onClose
}: Props) {

  return (
    <div
      className="conversation-tabs"
      aria-label="대화 목록"
    >

      {tabs.map(tab => (

        <div
          key={tab.id}
          className={
            `conversation-tab ${
              tab.id === activeId ? 'active' : ''
            }`
          }
        >

          <button
            className="tab-select"
            title={tab.title}
            aria-pressed={tab.id === activeId}
            onClick={() => onSelect(tab.id)}
          >
            {tab.title}
          </button>

          {tab.loading && (
            <span
              className="tab-loading"
              aria-label="답변 생성 중"
            />
          )}

          <button
            className="tab-close"
            aria-label={`${tab.title} 닫기`}
            disabled={tab.loading}
            onClick={() => onClose(tab.id)}
          >
            ×
          </button>

        </div>

      ))}

    </div>
  )
}