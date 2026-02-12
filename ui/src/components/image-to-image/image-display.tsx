'use client'

import { useEffect, useRef, useState } from 'react'
import type { ImageToImageGeneration } from '@/types/image-to-image'
import {
  Download,
  Trash2,
  RefreshCw,
  Calendar,
  Copy
} from 'lucide-react'
import { useTranslation } from '@/hooks/useI18n'

interface ImageDisplayProps {
  generations: ImageToImageGeneration[]
  isLoading: boolean
  onRetryGeneration?: (generation: ImageToImageGeneration) => Promise<void>
  onDeleteGeneration?: (generationId: string) => Promise<void>
  onImageLoadProgress?: (loaded: number, total: number) => void
}

type ImageType = 'source' | 'result'

export function ImageDisplay({
  generations,
  isLoading,
  onRetryGeneration,
  onDeleteGeneration,
  onImageLoadProgress
}: ImageDisplayProps) {
  const { t } = useTranslation()
  const [showAllPrompts, setShowAllPrompts] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [currentGeneration, setCurrentGeneration] = useState<ImageToImageGeneration | null>(null)
  const [currentImageType, setCurrentImageType] = useState<ImageType>('result')
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({})
  const lastLoadProgressRef = useRef({ loaded: -1, total: -1 })

  const handleDownload = async (imageData: string, filename: string) => {
    try {
      let blob: Blob
      
      // Check if it's a base64 data URL
      if (imageData.startsWith('data:')) {
        // Convert base64 data URL to blob
        const response = await fetch(imageData)
        blob = await response.blob()
      } else {
        // Fetch the image as a blob to ensure it downloads instead of opening
        // This is important for cross-origin images
        const response = await fetch(imageData, {
          mode: 'cors',
          credentials: 'omit'
        })
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.status}`)
        }
        blob = await response.blob()
      }
      
      // Create a blob URL
      const blobUrl = URL.createObjectURL(blob)
      
      // Create download link
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      // Clean up the blob URL after a short delay
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl)
      }, 100)
    } catch (error) {
      console.error('Failed to download image:', error)
      // Fallback: try direct download (may open in new tab for cross-origin)
      const link = document.createElement('a')
      link.href = imageData
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  const handleCopyImage = async (imageData: string) => {
    try {
      const response = await fetch(imageData)
      const blob = await response.blob()
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob })
      ])
    } catch (error) {
      console.error('Failed to copy image:', error)
    }
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString()
  }

  // Function to handle image selection for preview
  const handleImageSelect = (image: string, generation: ImageToImageGeneration, imageType: ImageType) => {
    setSelectedImage(image)
    setCurrentGeneration(generation)
    setCurrentImageType(imageType)
  }

  const handleImageLoad = (key: string) => {
    setLoadedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }))
  }

  // Close modal and reset context
  const closeModal = () => {
    setSelectedImage(null)
    setCurrentGeneration(null)
    setCurrentImageType('result')
  }

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedImage) return

      if (e.key === 'Escape') {
        closeModal()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedImage])

  // Filter out invalid generations (those without valid status)
  const validGenerations = generations.filter(gen => 
    gen.status === 'success' || 
    gen.status === 'running' || 
    gen.status === 'pending' || 
    gen.status === 'failed' || 
    gen.status === 'cancelled'
  )

  const completedGenerations = validGenerations.filter(gen =>
    gen.status === 'success' && !!gen.resultImage
  )

  useEffect(() => {
    if (!onImageLoadProgress) return

    const totalImages = completedGenerations.length

    const loadedImagesCount = completedGenerations.reduce((sum, generation) => {
      const imageKey = `${generation.id}-result`
      return sum + (loadedImages[imageKey] ? 1 : 0)
    }, 0)

    if (
      lastLoadProgressRef.current.loaded !== loadedImagesCount ||
      lastLoadProgressRef.current.total !== totalImages
    ) {
      lastLoadProgressRef.current = { loaded: loadedImagesCount, total: totalImages }
      onImageLoadProgress(loadedImagesCount, totalImages)
    }
  }, [completedGenerations, loadedImages, onImageLoadProgress])

  if (validGenerations.length === 0 && !isLoading) {
    return (
      <div className="border border-border rounded-lg bg-card p-8 text-center">
        <div className="text-muted-foreground">
          <p className="text-lg mb-2">{t('imageToImage.display.empty.title')}</p>
          <p className="text-sm">{t('imageToImage.display.empty.description')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Loading State */}
      {isLoading && (
        <div className="border border-border rounded-lg bg-card p-8 text-center">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <div>
              <p className="text-lg font-medium text-foreground">{t('imageToImage.display.loading.title')}</p>
              <p className="text-sm text-muted-foreground">{t('imageToImage.display.loading.description')}</p>
            </div>
          </div>
        </div>
      )}

      {/* Transformations List */}
      {validGenerations.map((generation) => {
        const sourceImageSrc = generation.sourceImage?.startsWith('http')
          ? generation.sourceImage
          : (generation.sourceImage && generation.sourceImage.length > 100)
            ? `data:image/png;base64,${generation.sourceImage}`
            : 'https://placehold.co/600x600?text=Source+Image'
        const sourceKey = `${generation.id}-source`
        const resultKey = `${generation.id}-result`
        const isSourceLoaded = !!loadedImages[sourceKey]
        const isResultLoaded = !!loadedImages[resultKey]

        return (
        <div key={generation.id} className="border border-border rounded-lg bg-card overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-border bg-muted/30">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <h3 className="font-medium text-foreground">{t('imageToImage.display.transformation.title')}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    generation.status === 'success'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      : generation.status === 'running' || generation.status === 'pending'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                      : generation.status === 'failed' || generation.status === 'cancelled'
                      ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                  }`}>
                    {generation.status === 'success' ? t('imageToImage.display.status.success') :
                     generation.status === 'running' || generation.status === 'pending' ? t('imageToImage.display.status.generating') :
                     generation.status === 'failed' || generation.status === 'cancelled' ? t('imageToImage.display.status.failed') :
                     'Unknown'}
                  </span>
                </div>

                {/* Prompt */}
                <div className="text-sm">
                  <p className="text-muted-foreground">
                    <span className="font-medium">{t('imageToImage.display.prompt')}:</span> {generation.prompt}
                  </p>
                  {generation.negativePrompt && (
                    <p className="text-muted-foreground">
                      <span className="font-medium">{t('imageToImage.display.negativePrompt')}:</span> {generation.negativePrompt}
                    </p>
                  )}
                </div>

                {/* Timestamp */}
                <div className="flex items-center space-x-1 mt-2 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  <span>{formatDate(generation.timestamp)}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-2 ml-4">
                {generation.status === 'success' && (
                  <>
                    <button
                      className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground"
                      onClick={() => handleDownload(generation.resultImage, `transformed_${generation.id}.png`)}
                      title={t('imageToImage.display.actions.download')}
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground"
                      onClick={() => handleCopyImage(generation.resultImage)}
                      title={t('imageToImage.display.actions.copy')}
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </>
                )}
                {generation.status === 'failed' && (
                  <button
                    className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground"
                    onClick={() => onRetryGeneration?.(generation)}
                    title={t('imageToImage.display.actions.retry')}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                )}
                <button
                  className="p-1 hover:bg-muted rounded text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => onDeleteGeneration?.(generation.id)}
                  title={t('imageToImage.display.actions.delete')}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Error Display */}
            {generation.status === 'failed' && generation.error && (
              <div className="mt-2 p-2 bg-destructive/10 border border-destructive/20 rounded text-xs text-destructive">
                {t('imageToImage.display.error')}: {generation.error}
              </div>
            )}
          </div>

          {/* Images */}
          <div className="p-4">
            {generation.status === 'success' ? (
              <div className="grid md:grid-cols-2 gap-4">
                {/* Source Image */}
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Original Image</h4>
                  <div className="relative group">
                    <div className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted/20">
                      <div
                        className={`absolute inset-0 rounded-lg bg-gradient-to-br from-muted/60 via-muted/30 to-muted/50 transition-opacity duration-700 ${
                          isSourceLoaded ? 'opacity-0' : 'opacity-100'
                        }`}
                      />
                      <img
                        src={sourceImageSrc}
                        alt="Original image"
                        className={`relative z-10 w-full h-full object-cover cursor-pointer transition-transform duration-700 ease-out group-hover:scale-105 ${
                          isSourceLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
                        }`}
                        onClick={() => handleImageSelect(sourceImageSrc, generation, 'source')}
                        onLoad={() => handleImageLoad(sourceKey)}
                        onError={() => handleImageLoad(sourceKey)}
                        loading="lazy"
                      />
                    </div>
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleImageSelect(`data:image/png;base64,${generation.sourceImage}`, generation, 'source')}
                        className="bg-white/90 text-black p-2 rounded-full hover:bg-white transition-colors"
                        title="View full size"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDownload(`data:image/png;base64,${generation.sourceImage}`, `original_${generation.id}.png`)}
                        className="bg-white/90 text-black p-2 rounded-full hover:bg-white transition-colors"
                        title="Download image"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Result Image */}
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Transformed Image</h4>
                  <div className="relative group">
                    <div className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted/20">
                      <div
                        className={`absolute inset-0 rounded-lg bg-gradient-to-br from-muted/60 via-muted/30 to-muted/50 transition-opacity duration-700 ${
                          isResultLoaded ? 'opacity-0' : 'opacity-100'
                        }`}
                      />
                      <img
                        src={generation.resultImage}
                        alt="Transformed image"
                        className={`relative z-10 w-full h-full object-cover cursor-pointer transition-transform duration-700 ease-out group-hover:scale-105 ${
                          isResultLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
                        }`}
                        onClick={() => handleImageSelect(generation.resultImage, generation, 'result')}
                        onLoad={() => handleImageLoad(resultKey)}
                        onError={() => handleImageLoad(resultKey)}
                        loading="lazy"
                      />
                    </div>
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleImageSelect(generation.resultImage, generation, 'result')}
                        className="bg-white/90 text-black p-2 rounded-full hover:bg-white transition-colors"
                        title="View full size"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDownload(generation.resultImage, `transformed_${generation.id}.png`)}
                        className="bg-white/90 text-black p-2 rounded-full hover:bg-white transition-colors"
                        title="Download image"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : generation.status === 'running' || generation.status === 'pending' ? (
              <div className="grid md:grid-cols-2 gap-4">
                {/* Source Image */}
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Original Image</h4>
                  <img
                    src={
                      generation.sourceImage?.startsWith('http')
                        ? generation.sourceImage
                        : (generation.sourceImage && generation.sourceImage.length > 100) // 判断是否为长字符串(Base64)
                          ? `data:image/png;base64,${generation.sourceImage}`
                          : 'https://placehold.co/600x600?text=Source+Image' // 如果是文件名，显示占位符
                    }
                    alt="Original image"
                    className="w-full h-64 object-cover rounded-lg border border-border"
                  />
                </div>

                {/* Loading Placeholder */}
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Loading...</h4>
                  <div className="w-full h-64 bg-muted rounded-lg border border-border flex items-center justify-center">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                      <p className="text-sm text-muted-foreground">loading...</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Failed State */
              <div className="grid md:grid-cols-2 gap-4">
                {/* Source Image */}
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Original Image</h4>
                  <img
                    src={
                      generation.sourceImage?.startsWith('http')
                        ? generation.sourceImage
                        : `data:image/png;base64,${generation.sourceImage}`
                    }
                    alt="Original image"
                    className="w-full h-64 object-cover rounded-lg border border-border opacity-75"
                  />
                </div>

                {/* Failed Placeholder */}
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Transformation Failed</h4>
                  <div className="w-full h-64 bg-destructive/10 rounded-lg border border-destructive/20 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-destructive mb-2">
                        <RefreshCw className="h-8 w-8 mx-auto" />
                      </div>
                      <p className="text-sm text-destructive font-medium">Failed to transform</p>
                      <button
                        className="mt-2 px-3 py-1 border border-destructive/20 text-destructive rounded hover:bg-destructive/10"
                        onClick={() => onRetryGeneration?.(generation)}
                      >
                        <RefreshCw className="h-4 w-4 mr-2 inline" />
                        Retry
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        )
      })}

      {/* Clear All Button */}
      {validGenerations.length > 0 && (
        <div className="flex justify-center">
          <button
            className="px-4 py-2 border border-destructive/20 text-destructive rounded hover:bg-destructive/10"
            onClick={() => {
              if (confirm('Are you sure you want to clear all transformations?')) {
                // Implement clear all functionality
                window.location.reload()
              }
            }}
          >
            <Trash2 className="h-4 w-4 mr-2 inline" />
            Clear All Transformations
          </button>
        </div>
      )}

      {/* Full Image Modal */}
      {selectedImage && currentGeneration && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4"
          onClick={closeModal}
        >
          {/* Main Image Container */}
          <div className="relative max-w-7xl max-h-full">
            <img
              src={selectedImage}
              alt={currentImageType === 'source' ? 'Original image' : 'Transformed image'}
              className="max-w-full max-h-full object-contain"
              onClick={(e) => e.stopPropagation()}
            />

            {/* Image Info Overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
              <div className="text-white">
                <h3 className="text-lg font-medium line-clamp-2 mb-1">
                  {currentImageType === 'source' ? 'Original Image' : 'Transformed Image'}
                </h3>
                <p className="text-sm text-white/80 line-clamp-1 mb-2">
                  {currentGeneration.prompt}
                </p>
                {currentGeneration.negativePrompt && (
                  <p className="text-sm text-white/80 line-clamp-1 mb-2">
                    Negative: {currentGeneration.negativePrompt}
                  </p>
                )}
                <div className="flex items-center justify-between">
                  <div className="text-sm text-white/70">
                    {formatDate(currentGeneration.timestamp)}
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Download Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        const filename = currentImageType === 'source' 
                          ? `original_${currentGeneration.id}.png`
                          : `transformed_${currentGeneration.id}.png`
                        handleDownload(selectedImage, filename)
                      }}
                      className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-full transition-colors"
                      title="Download image"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </button>
                    {/* Close Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        closeModal()
                      }}
                      className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-full transition-colors"
                      title="Close (Escape)"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Keyboard Navigation Hint */}
          <div className="absolute top-4 left-4 text-white/60 text-xs bg-black/50 px-3 py-2 rounded-lg">
            <span>ESC Close</span>
          </div>
        </div>
      )}
    </div>
  )
}
