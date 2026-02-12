'use client'

import React, { useRef, useState } from 'react'
import type { TextToImageGeneration } from '@/types/text-to-image'
import { useTranslation } from '@/hooks/useI18n'

interface ImageDisplayProps {
  generations: TextToImageGeneration[]
  isLoading: boolean
  onDelete?: (id: string) => void // 修改👈【新增】定义这个参数
  onImageLoadProgress?: (loaded: number, total: number) => void
}

export function ImageDisplay({
  generations,
  isLoading,
  onDelete,
  onImageLoadProgress
}: ImageDisplayProps) {
  const { t } = useTranslation()
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0)
  const [currentGeneration, setCurrentGeneration] = useState<TextToImageGeneration | null>(null)
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({})
  const lastLoadProgressRef = useRef({ loaded: -1, total: -1 })

  const downloadImage = (imageData: string, filename: string) => {
    const link = document.createElement('a')
    link.href = imageData
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString(t('textToImage.display.locale') === 'zh' ? 'zh-CN' : 'en-US')
  }

  // 修改👇👇👇【新增开始】插入这段代码 👇👇👇
  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation() 
    // 简单的确认框，防止手滑
    if (confirm('Are you sure you want to delete this generation?')) {
      onDelete?.(id)
    }
  }
  // 👆👆👆【新增结束】👆👆👆

  // Function to handle image selection with context
  const handleImageSelect = (image: string, generation: TextToImageGeneration, imageIndex: number) => {
    setSelectedImage(image)
    setCurrentGeneration(generation)
    setCurrentImageIndex(imageIndex)
  }

  const handleImageLoad = (key: string) => {
    setLoadedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }))
  }

  // Navigation functions
  const goToPreviousImage = () => {
    if (!currentGeneration || !currentGeneration.images) return
    const newIndex = currentImageIndex === 0 ? currentGeneration.images.length - 1 : currentImageIndex - 1
    setCurrentImageIndex(newIndex)
    setSelectedImage(currentGeneration.images[newIndex])
  }

  const goToNextImage = () => {
    if (!currentGeneration || !currentGeneration.images) return
    const newIndex = currentImageIndex === currentGeneration.images.length - 1 ? 0 : currentImageIndex + 1
    setCurrentImageIndex(newIndex)
    setSelectedImage(currentGeneration.images[newIndex])
  }

  // Close modal and reset context
  const closeModal = () => {
    setSelectedImage(null)
    setCurrentGeneration(null)
    setCurrentImageIndex(0)
  }

  // Keyboard navigation
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedImage) return

      switch(e.key) {
        case 'Escape':
          closeModal()
          break
        case 'ArrowLeft':
          goToPreviousImage()
          break
        case 'ArrowRight':
          goToNextImage()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedImage, currentImageIndex, currentGeneration])

  // Filter completed/success generations with images
  const completedGenerations = generations.filter(gen =>
    gen.status === 'success' && gen.images && gen.images.length > 0
  )
  const failedGenerations = generations.filter(gen => gen.status === 'failed')
  const completedWithoutImages = generations.filter(gen =>
    gen.status === 'success' && (!gen.images || gen.images.length === 0)
  )

  React.useEffect(() => {
    if (!onImageLoadProgress) return

    const totalImages = completedGenerations.reduce((sum, generation) => {
      return sum + (generation.images?.length || 0)
    }, 0)

    const loadedImagesCount = completedGenerations.reduce((sum, generation) => {
      const count = generation.images?.reduce((imageSum, _, imageIndex) => {
        const imageKey = `${generation.id}-${imageIndex}`
        return imageSum + (loadedImages[imageKey] ? 1 : 0)
      }, 0) || 0
      return sum + count
    }, 0)

    if (
      lastLoadProgressRef.current.loaded !== loadedImagesCount ||
      lastLoadProgressRef.current.total !== totalImages
    ) {
      lastLoadProgressRef.current = { loaded: loadedImagesCount, total: totalImages }
      onImageLoadProgress(loadedImagesCount, totalImages)
    }
  }, [completedGenerations, loadedImages, onImageLoadProgress])

  // Debug logging
  console.log(`[ImageDisplay] Generations data:`, {
    totalGenerations: generations.length,
    completedGenerations: completedGenerations.length,
    failedGenerations: failedGenerations.length,
    completedWithoutImages: completedWithoutImages.length,
    allGenerations: generations.map(gen => ({
      id: gen.id,
      status: gen.status,
      hasImages: !!gen.images,
      imageCount: gen.images?.length || 0,
      images: gen.images || []
    }))
  })

  // Display error toast for failed generations
  React.useEffect(() => {
    const latestFailed = failedGenerations[failedGenerations.length - 1]
    if (latestFailed && latestFailed.error) {
      const errorDiv = document.createElement('div')
      errorDiv.className = 'fixed top-4 right-4 bg-red-500 text-white px-4 py-3 rounded-lg shadow-lg z-50 flex items-center space-x-2 max-w-md'
      errorDiv.innerHTML = `
        <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"></path>
        </svg>
        <span class="text-sm">Image generation failed: ${latestFailed.error}</span>
      `
      document.body.appendChild(errorDiv)

      // Auto remove after 5 seconds
      setTimeout(() => {
        if (document.body.contains(errorDiv)) {
          document.body.removeChild(errorDiv)
        }
      }, 5000)
    }
  }, [failedGenerations])

  // Display warning toast for completed generations without images
  React.useEffect(() => {
    const latestWithoutImages = completedWithoutImages[completedWithoutImages.length - 1]
    if (latestWithoutImages) {
      const warningDiv = document.createElement('div')
      warningDiv.className = 'fixed top-4 right-4 bg-yellow-500 text-white px-4 py-3 rounded-lg shadow-lg z-50 flex items-center space-x-2 max-w-md'
      warningDiv.innerHTML = `
        <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path>
        </svg>
        <span class="text-sm">Image generation completed successfully, but no images were returned. Please try adjusting your prompt or parameters and try again.</span>
      `
      document.body.appendChild(warningDiv)

      // Auto remove after 8 seconds
      setTimeout(() => {
        if (document.body.contains(warningDiv)) {
          document.body.removeChild(warningDiv)
        }
      }, 8000)
    }
  }, [completedWithoutImages])

  if (completedGenerations.length === 0 && !isLoading) {
    // Check if there are completed generations without images
    const hasCompletedWithoutImages = completedWithoutImages.length > 0

    return (
      <div className="border border-border rounded-lg bg-card p-8 text-center">
        <div className="text-muted-foreground">
          <div className="text-4xl mb-2">{hasCompletedWithoutImages ? '⚠️' : '🎨'}</div>
          <p>{hasCompletedWithoutImages ? 'No images to display' : 'No images generated yet'}</p>
          <p className="text-sm">
            {hasCompletedWithoutImages
              ? 'Generation completed but no images were returned. Try adjusting your prompt or parameters and try again.'
              : 'Configure API and enter prompts to start generating'
            }
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <h3 className="text-lg font-semibold text-foreground mb-4">{t('textToImage.display.title')}</h3>

      {/* Loading state */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center p-8 space-y-4">
          <div className="relative">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <div className="absolute inset-0 rounded-full h-12 w-12 border-2 border-primary/20"></div>
          </div>
          <div className="text-center space-y-2">
            <p className="text-lg font-medium text-foreground">{t('textToImage.display.generating')}</p>
            <p className="text-sm text-muted-foreground">{t('textToImage.display.pleaseWait')}</p>
            <div className="flex justify-center space-x-1">
              <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
              <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
            </div>
          </div>
        </div>
      )}

      {/* Image Grid */}
      <div className="space-y-6">
        {completedGenerations.map((generation) => (
          // 👇【修改】在 className 后面加上 "relative group" (这是为了让删除按钮能定位和悬停显示)
          <div key={generation.id} className="border border-border rounded-lg bg-card overflow-hidden relative group">
            {/* 👇👇👇【新增开始】插入这个删除按钮代码 👇👇👇 */}
            {onDelete && (
              <button
                onClick={(e) => handleDelete(e, generation.id)}
                className="absolute top-2 right-2 z-10 bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                title="Delete"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
            {/* 👆👆👆【新增结束】👆👆👆 */}
            
            {/* Generation Info Header */}
            <div className="p-4 bg-muted/30 border-b border-border">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="text-sm text-foreground font-medium line-clamp-2 mb-1">
                    {generation.prompt}
                  </p>
                  {generation.negativePrompt && (
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      Negative: {generation.negativePrompt}
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                    <span>{formatDate(generation.timestamp)}</span>
                    <span>{generation.images?.length || 0} {t('textToImage.display.imagesCount')}</span>
                    {generation.batchSize && generation.batchSize > 1 && (
                      <span>{t('textToImage.display.batchSize')}: {generation.batchSize}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Images Grid */}
            <div className="p-4">
              {generation.images && generation.images.length > 0 ? (
                <div className={`grid gap-3 ${
                  generation.images.length === 1 ? 'grid-cols-1 max-w-md mx-auto' :
                  generation.images.length === 2 ? 'grid-cols-1 sm:grid-cols-2' :
                  generation.images.length === 3 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' :
                  'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                }`}>
                  {generation.images.map((image, imageIndex) => {
                    const imageKey = `${generation.id}-${imageIndex}`
                    const isImageLoaded = !!loadedImages[imageKey]
                    return (
                    <div key={imageIndex} className="space-y-2">
                      {/* Image Container */}
                      <div className="relative group">
                        <div className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted/20">
                          <div
                            className={`absolute inset-0 rounded-lg bg-gradient-to-br from-muted/60 via-muted/30 to-muted/50 transition-opacity duration-700 ${
                              isImageLoaded ? 'opacity-0' : 'opacity-100'
                            }`}
                          />
                          <img
                            src={image}
                            alt={`${generation.prompt} - Image ${imageIndex + 1}`}
                            className={`relative z-10 w-full h-full object-cover cursor-pointer transition-transform duration-700 ease-out group-hover:scale-105 ${
                              isImageLoaded ? 'opacity-100 blur-0' : 'opacity-0 blur-sm'
                            }`}
                            onClick={() => handleImageSelect(image, generation, imageIndex)}
                            onError={(e) => {
                              console.error(`Failed to load image: ${image}`, e)
                              e.currentTarget.style.backgroundColor = '#f87171'
                              e.currentTarget.alt = `Failed to load: ${image}`
                              handleImageLoad(imageKey)
                            }}
                            onLoad={() => {
                              console.log(`Successfully loaded image: ${image}`)
                              handleImageLoad(imageKey)
                            }}
                            loading="lazy"
                          />
                        </div>
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleImageSelect(image, generation, imageIndex)}
                            className="bg-white/90 text-black p-2 rounded-full hover:bg-white transition-colors"
                            title="View full size"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => downloadImage(image, `image_${generation.id}_${imageIndex + 1}.png`)}
                            className="bg-white/90 text-black p-2 rounded-full hover:bg-white transition-colors"
                            title="Download image"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                          </button>
                        </div>
                        <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                          {imageIndex + 1}/{generation.images!.length}
                        </div>
                      </div>

                      {/* Image URL Display */}
                      <div className="bg-muted/50 rounded-lg p-2">
                        <div className="text-xs font-mono text-muted-foreground break-all">
                          <div className="font-semibold mb-1">URL:</div>
                          <div className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 cursor-pointer"
                               onClick={() => navigator.clipboard.writeText(image)}
                               title="Click to copy URL">
                            {image}
                          </div>
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          <div>Index: {imageIndex + 1}/{generation.images!.length}</div>
                        </div>
                      </div>
                    </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="text-4xl mb-2">🖼️</div>
                  <p>No images available</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Full Image Modal */}
      {selectedImage && currentGeneration && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4"
          onClick={closeModal}
        >
          {/* Navigation Arrows - Only show if there are multiple images */}
          {currentGeneration.images && currentGeneration.images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  goToPreviousImage()
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full transition-colors"
                title="Previous image (Left arrow)"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  goToNextImage()
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full transition-colors"
                title="Next image (Right arrow)"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}

          {/* Main Image Container */}
          <div className="relative max-w-7xl max-h-full">
            <img
              src={selectedImage}
              alt={`Full size image - ${currentGeneration.prompt}`}
              className="max-w-full max-h-full object-contain"
              onClick={(e) => e.stopPropagation()}
            />

            {/* Image Info Overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
              <div className="text-white">
                <h3 className="text-lg font-medium line-clamp-2 mb-1">
                  {currentGeneration.prompt}
                </h3>
                {currentGeneration.negativePrompt && (
                  <p className="text-sm text-white/80 line-clamp-1 mb-2">
                    Negative: {currentGeneration.negativePrompt}
                  </p>
                )}
                <div className="flex items-center justify-between">
                  <div className="text-sm text-white/70">
                    {formatDate(currentGeneration.timestamp)}
                    {currentGeneration.images && currentGeneration.images.length > 1 && (
                      <span className="ml-3">
                        {currentImageIndex + 1} / {currentGeneration.images.length}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Download Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        downloadImage(selectedImage, `image_${currentGeneration.id}_${currentImageIndex + 1}.png`)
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

          {/* Image Indicators - Only show if there are multiple images */}
          {currentGeneration.images && currentGeneration.images.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {currentGeneration.images.map((_, index) => (
                <button
                  key={index}
                  onClick={(e) => {
                    e.stopPropagation()
                    setCurrentImageIndex(index)
                    setSelectedImage(currentGeneration.images![index])
                  }}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentImageIndex
                      ? 'bg-white w-8'
                      : 'bg-white/50 hover:bg-white/70'
                  }`}
                  title={`Go to image ${index + 1}`}
                />
              ))}
            </div>
          )}

          {/* Keyboard Navigation Hint */}
          <div className="absolute top-4 left-4 text-white/60 text-xs bg-black/50 px-3 py-2 rounded-lg">
            {currentGeneration.images && currentGeneration.images.length > 1 ? (
              <div className="flex flex-col gap-1">
                <span>← → Navigate images</span>
                <span>ESC Close</span>
              </div>
            ) : (
              <span>ESC Close</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
