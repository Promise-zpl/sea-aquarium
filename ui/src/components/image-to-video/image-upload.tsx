'use client'

import { useCallback, useRef } from 'react'
import { Upload, X, Image as ImageIcon } from 'lucide-react'
import type { ImageUploadData } from '@/types/image-to-video'
import { useTranslation } from '@/hooks/useI18n'

interface ImageUploadProps {
  startFrame: ImageUploadData | null
  endFrame: ImageUploadData | null
  onStartFrameUpload: (file: File) => Promise<void>
  onEndFrameUpload: (file: File) => Promise<void>
  onClearStartFrame: () => void
  onClearEndFrame: () => void
  isLoadingStartFrame: boolean
  isLoadingEndFrame: boolean
}

type ImageUploadLabelKey = 'imageToVideo.upload.startFrame' | 'imageToVideo.upload.endFrame'

export function ImageUpload({
  startFrame,
  endFrame,
  onStartFrameUpload,
  onEndFrameUpload,
  onClearStartFrame,
  onClearEndFrame,
  isLoadingStartFrame,
  isLoadingEndFrame
}: ImageUploadProps) {
  const { t } = useTranslation()
  const startFrameInputRef = useRef<HTMLInputElement>(null)
  const endFrameInputRef = useRef<HTMLInputElement>(null)

  const handleStartFrameSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      await onStartFrameUpload(file)
    }
    if (startFrameInputRef.current) {
      startFrameInputRef.current.value = ''
    }
  }, [onStartFrameUpload])

  const handleEndFrameSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      await onEndFrameUpload(file)
    }
    if (endFrameInputRef.current) {
      endFrameInputRef.current.value = ''
    }
  }, [onEndFrameUpload])

  const handleStartFrameDrop = useCallback(async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const file = event.dataTransfer.files[0]
    if (file) {
      await onStartFrameUpload(file)
    }
  }, [onStartFrameUpload])

  const handleEndFrameDrop = useCallback(async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const file = event.dataTransfer.files[0]
    if (file) {
      await onEndFrameUpload(file)
    }
  }, [onEndFrameUpload])

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }, [])

  const renderUploadArea = (
    frame: ImageUploadData | null,
    labelKey: ImageUploadLabelKey,
    inputRef: React.RefObject<HTMLInputElement>,
    onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void,
    onDrop: (e: React.DragEvent<HTMLDivElement>) => void,
    onClear: () => void,
    isLoading: boolean
  ) => {
    return (
      <div className="border border-border rounded-lg bg-card p-4">
        <h4 className="text-md font-semibold text-foreground mb-4">{t(labelKey)}</h4>

        {frame ? (
          <div className="space-y-4">
            <div className="relative group">
              <div className="w-full aspect-video bg-muted/20 rounded-lg border border-border overflow-hidden flex items-center justify-center">
                <img
                  src={frame.preview}
                  alt={t('imageToVideo.upload.alt')}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
              <button
                onClick={onClear}
                disabled={isLoading}
                className="absolute top-2 right-2 p-2 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="text-sm text-muted-foreground">
              <p>{t('imageToVideo.upload.file')}: {frame.file.name}</p>
              <p>{t('imageToVideo.upload.size')}: {(frame.file.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>

            <button
              onClick={() => inputRef.current?.click()}
              disabled={isLoading}
              className="w-full px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('imageToVideo.upload.change')}
            </button>
          </div>
        ) : (
          <div
            onDrop={onDrop}
            onDragOver={handleDragOver}
            onClick={() => inputRef.current?.click()}
            className={`
              border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer
              hover:border-primary hover:bg-primary/5 transition-colors
              ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={onFileSelect}
              className="hidden"
              disabled={isLoading}
            />

            <div className="space-y-3 pointer-events-none">
              <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                {isLoading ? (
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                ) : (
                  <Upload className="h-6 w-6 text-muted-foreground" />
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-foreground">
                  {isLoading ? t('imageToVideo.upload.uploading') : t('imageToVideo.upload.dragDrop')}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t('imageToVideo.upload.formats')}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {renderUploadArea(
        startFrame,
        'imageToVideo.upload.startFrame',
        startFrameInputRef,
        handleStartFrameSelect,
        handleStartFrameDrop,
        onClearStartFrame,
        isLoadingStartFrame
      )}

      {renderUploadArea(
        endFrame,
        'imageToVideo.upload.endFrame',
        endFrameInputRef,
        handleEndFrameSelect,
        handleEndFrameDrop,
        onClearEndFrame,
        isLoadingEndFrame
      )}

      <div className="p-3 bg-muted/50 rounded-lg">
        <p className="text-xs text-muted-foreground">
          <strong>{t('imageToVideo.upload.tip.title')}：</strong> {t('imageToVideo.upload.tip.description')}
        </p>
      </div>
    </div>
  )
}
