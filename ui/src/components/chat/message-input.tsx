'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { StopButton } from './stop-button'
import { Send, Paperclip, X, XCircle } from 'lucide-react'
import { useTranslation } from '@/hooks/useI18n'

interface ImagePreview {
  url: string
  filename: string
  file?: File
}

interface MessageInputProps {
  disabled?: boolean
  isLoading?: boolean
  className?: string
  sessionId?: string
  placeholder?: string
  onSend?: (message: string, images?: File[]) => void
}

export function MessageInput({
  disabled = false,
  isLoading = false,
  className,
  sessionId,
  placeholder,
  onSend,
}: MessageInputProps) {
  const { t } = useTranslation()
  const [message, setMessage] = useState('')
  const [images, setImages] = useState<ImagePreview[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
    }
  }, [message, images])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if ((!message.trim() && images.length === 0) || isLoading || disabled) return

    try {
      // 传递文件对象而不是 URL
      const imageFiles = images.filter(img => img.file).map(img => img.file!)
      await onSend?.(message.trim(), imageFiles.length > 0 ? imageFiles : undefined)
      setMessage('')
      setImages([])
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  const handleFileUpload = useCallback(async (file: File) => {
    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      alert('只支持图片文件')
      return
    }

    // 验证文件大小（最大10MB）
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      alert('文件大小不能超过10MB')
      return
    }

    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/chat/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || '上传失败')
      }

      const data = await response.json()
      
      // 添加图片预览
      setImages(prev => [...prev, {
        url: data.url,
        filename: data.filename,
        file: file,
      }])
    } catch (error) {
      console.error('Failed to upload file:', error)
      
      // 提供更友好的错误提示
      let errorMessage = '上传失败'
      if (error instanceof Error) {
        if (error.message.includes('Connection refused') || error.message.includes('ECONNREFUSED')) {
          errorMessage = '无法连接到后端服务器。请确保后端服务器已启动（默认端口：9101）'
        } else if (error.message.includes('timeout')) {
          errorMessage = '上传超时，请稍后重试'
        } else {
          errorMessage = error.message
        }
      }
      
      alert(errorMessage)
    } finally {
      setIsUploading(false)
    }
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleFileUpload(file)
    }
    // 重置input，允许选择同一文件
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData.items
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item.type.indexOf('image') !== -1) {
        e.preventDefault()
        const file = item.getAsFile()
        if (file) {
          handleFileUpload(file)
        }
        break
      }
    }
  }, [handleFileUpload])

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e as any)
    }
  }

  const getButtonText = () => {
    if (isLoading) {
      return t('chat.input.sending.single')
    }
    return t('chat.input.send')
  }

  return (
    <div className={`p-4 ${className}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* Stop Button */}
        {isLoading && (
          <div className="flex justify-center">
            <StopButton sessionId={sessionId} />
          </div>
        )}

        {/* Image Previews */}
        {images.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {images.map((img, index) => (
              <div key={index} className="relative group">
                <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                  <img
                    src={img.url}
                    alt={img.filename}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute top-1 right-1 p-1 bg-black/50 hover:bg-black/70 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    disabled={isLoading || disabled}
                  >
                    <X className="h-3 w-3 text-white" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Input Area */}
        <div className="relative">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder || t('chat.input.placeholder')}
            disabled={disabled}
            className="min-h-[60px] max-h-[200px] resize-none pr-12"
            rows={1}
          />

          {/* Action Buttons */}
          <div className="absolute bottom-2 right-2 flex items-center space-x-1">
            {message && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setMessage('')
                  setImages([])
                }}
                disabled={isLoading}
                className="h-8 w-8 p-0 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                title="清除内容"
              >
                <XCircle className="h-4 w-4" />
              </Button>
            )}

            <Button
              type="submit"
              disabled={(!message.trim() && images.length === 0) || isLoading || disabled}
              size="sm"
              className="h-8 w-8 p-0"
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center space-x-4">
            <div className="relative group">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
                disabled={disabled || isUploading}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || isUploading}
                className="flex items-center space-x-1 hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="上传图片（需要多模态模型支持）"
              >
                {isUploading ? (
                  <div className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <Paperclip className="h-3 w-3" />
                )}
                <span>{t('chat.input.attach')}</span>
              </button>
            </div>
            <span className="text-slate-400 dark:text-slate-500 text-[10px]">
              支持上传图片，需选择多模态模型
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <kbd className="px-2 py-1 bg-muted rounded text-xs">
              Enter
            </kbd>
            <span>{t('chat.input.enter.send')}</span>
            <kbd className="px-2 py-1 bg-muted rounded text-xs">
              Shift+Enter
            </kbd>
            <span>{t('chat.input.shift.enter.newline')}</span>
          </div>
        </div>
      </form>
    </div>
  )
}