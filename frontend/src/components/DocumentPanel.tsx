import { useRef } from 'react'
import type { DocumentInfo } from '../types'

interface Props {
  documents: DocumentInfo[]
  uploading: boolean
  onUpload: (file: File) => void
  onRefresh: () => void
}

export default function DocumentPanel({
  documents,
  uploading,
  onUpload,
  onRefresh
}: Props) {

  const fileInput = useRef<HTMLInputElement>(null)

  return (
    <aside className="document-panel">

      <h2>문서 관리</h2>

      <input
        ref={fileInput}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={event => {
          const file = event.target.files?.[0]

          if (file) {
            onUpload(file)
          }

          event.target.value = ''
        }}
      />

      <button
        className="upload-button"
        disabled={uploading}
        onClick={() => fileInput.current?.click()}
      >
        {uploading ? '문서 등록 중...' : '+ PDF 파일 첨부'}
      </button>

      <p className="hint">
        PDF 파일만 지원 · 최대 20MB
      </p>

      <div className="document-header">
        <h3>등록된 문서 ({documents.length})</h3>

        <button
          className="refresh-button"
          onClick={onRefresh}
          disabled={uploading}
        >
          새로고침
        </button>
      </div>

      <div className="document-list">

        {documents.length === 0 && (
          <p className="hint">등록된 문서가 없습니다.</p>
        )}

        {documents.map(doc => (
          <div className="document-item" key={doc.filename}>
            <span className="file-icon">PDF</span>

            <div>
              <div className="document-name">
                {doc.filename}
              </div>

              <small>
                {(doc.size / 1024).toFixed(1)} KB
              </small>
            </div>
          </div>
        ))}

      </div>

    </aside>
  )
}