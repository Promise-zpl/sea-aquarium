'use client'

import { useCallback, useRef } from 'react'
import { Upload, X, Image as ImageIcon } from 'lucide-react'
import { useTranslation } from '@/hooks/useI18n'
import type { ImageUploadData } from '@/types/image-to-image'

interface ImageUploadProps {
  uploadedImage: ImageUploadData | null
  onImageUpload: (file: File) => Promise<void>
  onClearImage: () => void
  isLoading: boolean
}

export function ImageUpload({ uploadedImage, onImageUpload, onClearImage, isLoading }: ImageUploadProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      await onImageUpload(file)
    }
    // Reset input value to allow selecting the same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [onImageUpload])

  const handleDrop = useCallback(async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const file = event.dataTransfer.files[0]
    if (file) {
      await onImageUpload(file)
    }
  }, [onImageUpload])

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }, [])

  const handleClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <h3 className="text-lg font-semibold text-foreground mb-4">{t('imageToImage.upload.title')}</h3>

      {uploadedImage ? (
        <div className="space-y-4">
          {/* Image Preview */}
          <div className="relative group">
            <img
              src={uploadedImage.preview}
              alt={t('imageToImage.upload.alt')}
              className="w-full h-64 object-cover rounded-lg border border-border"
            />

            {/* Clear Button */}
            <button
              onClick={onClearImage}
              disabled={isLoading}
              className="absolute top-2 right-2 p-2 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* File Info */}
          <div className="text-sm text-muted-foreground">
            <p>{t('imageToImage.upload.file')}: {uploadedImage.file.name}</p>
            <p>{t('imageToImage.upload.size')}: {(uploadedImage.file.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>

          {/* Change Image Button */}
          <button
            onClick={handleClick}
            disabled={isLoading}
            className="w-full px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t('imageToImage.upload.change')}
          </button>
        </div>
      ) : (
        /* Upload Area */
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={handleClick}
          className={`
            border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer
            hover:border-primary hover:bg-primary/5 transition-colors
            ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            disabled={isLoading}
          />

          <div className="space-y-4 pointer-events-none">
            <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center">
              {isLoading ? (
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              ) : (
                <Upload className="h-8 w-8 text-muted-foreground" />
              )}
            </div>

            <div>
              <p className="text-lg font-medium text-foreground">
                {isLoading ? t('imageToImage.upload.uploading') : t('imageToImage.upload.dragDrop')}
              </p>
              <p className="text-sm text-muted-foreground">
                {t('imageToImage.upload.formats')}
              </p>
            </div>

            <div className="flex items-center justify-center space-x-2 text-xs text-muted-foreground">
              <ImageIcon className="h-4 w-4" />
              <span>{t('imageToImage.upload.supports')}</span>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="mt-4 p-3 bg-muted/50 rounded-lg">
        <p className="text-xs text-muted-foreground">
          <strong>{t('imageToImage.upload.tip.title')}:</strong> {t('imageToImage.upload.tip.description')}
        </p>
      </div>
    </div>
  )
}