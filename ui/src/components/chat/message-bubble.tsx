'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MarkdownRenderer } from './markdown-renderer'
import { useMessageEvaluation } from '@/hooks/useMessageEvaluation'
import { useToast } from '@/hooks/use-toast'
import {
  Star,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Bookmark,
  MoreHorizontal,
  User,
  Bot
} from 'lucide-react'

interface MessageBubbleProps {
  message: any
  isUser?: boolean
  isLatest?: boolean
}

export function MessageBubble({ message, isUser, isLatest }: MessageBubbleProps) {
  const {
    getRating,
    isFavoriteLocal,
    saveEvaluation,
    toggleFavorite
  } = useMessageEvaluation()
  const { toast } = useToast()

  // Debug: log message details
  useEffect(() => {
    if (!message.id) {
      console.warn('[MessageBubble] Message missing ID:', message)
    }
    if (!message.role) {
      console.warn('[MessageBubble] Message missing role:', message)
    }
    if (message.role === 'assistant' && !message.content) {
      console.warn('[MessageBubble] Assistant message missing content:', message)
    }
  }, [message])

  // Get the message ID
  const getMessageId = () => {
    return message.id
  }

  const messageId = getMessageId()
  
  // Auto-detect user message if isUser prop is not provided
  const actualIsUser = isUser !== undefined ? isUser : message.role === 'user'
  const [localRating, setLocalRating] = useState(0)
  const [isFavorited, setIsFavorited] = useState(false)

  // Load rating and favorite status
  useEffect(() => {
    const savedRating = getRating(messageId)
    const favoriteStatus = isFavoriteLocal(messageId)
    setLocalRating(savedRating || 0)
    setIsFavorited(favoriteStatus)
  }, [messageId, getRating, isFavoriteLocal])

  // Handle rating change
  const handleRatingChange = async (newRating: number) => {
    setLocalRating(newRating)
    await saveEvaluation(messageId, newRating)
  }

  // Handle favorite toggle
  const handleFavoriteToggle = async () => {
    const success = await toggleFavorite(messageId)
    if (success) {
      setIsFavorited(!isFavorited)
    }
  }

  // Copy message content
  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      toast({
        title: '已复制',
        description: '消息内容已复制到剪贴板',
      })
    } catch (err) {
      console.error('Failed to copy:', err)
      toast({
        title: '复制失败',
        description: '无法复制到剪贴板',
        variant: 'destructive',
      })
    }
  }

  // Auto-detect message type: if message has userMessage and aiResponses, it's comparison mode
  const isComparisonMessage = message.userMessage && message.aiResponses

  // If it's a comparison message, render comparison layout
  if (isComparisonMessage) {
    const responseCount = message.aiResponses.length
    // Determine grid columns based on number of AI providers
    const gridCols = responseCount === 1 ? 'grid-cols-1' :
                     responseCount === 2 ? 'grid-cols-1 md:grid-cols-2' :
                     responseCount === 3 ? 'grid-cols-1 md:grid-cols-3' :
                     'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'

    // Comparison mode message
    return (
      <div className="mb-10">
        {/* User Message */}
        <div className="flex justify-end mb-6">
          {/* User Avatar */}
          <div className="flex-shrink-0 mx-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/80 text-primary-foreground flex items-center justify-center shadow-md">
              <User className="w-5 h-5" />
            </div>
          </div>

          <div className="max-w-3xl my-4">
            <div className="bg-primary text-primary-foreground rounded-lg px-6 py-4">
              <div className="space-y-2">
                {typeof message.userMessage === 'object' && message.userMessage.images && message.userMessage.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {message.userMessage.images.map((imageUrl: string, index: number) => (
                      <div key={index} className="relative group">
                        <div className="bg-white dark:bg-slate-800 rounded-lg p-1 border border-primary-foreground/20">
                          <img
                            src={imageUrl}
                            alt={`Uploaded image ${index + 1}`}
                            className="max-w-xs max-h-48 rounded-lg object-cover"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {typeof message.userMessage === 'object' ? (
                  message.userMessage.content && (
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.userMessage.content}</p>
                  )
                ) : (
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.userMessage}</p>
                )}
              </div>
            </div>
            <div className="text-xs text-muted-foreground mt-2 text-right">
              {typeof message.userMessage === 'object' && message.userMessage.timestamp
                ? new Date(message.userMessage.timestamp).toLocaleTimeString()
                : new Date(message.timestamp).toLocaleTimeString()}
            </div>
          </div>
        </div>

        {/* AI Responses - Responsive Grid */}
        <div className={`grid ${gridCols} gap-6`}>
          {message.aiResponses.map((response: any, index: number) => (
            <ResponseCard
              key={response.id}
              response={response}
              userMessageId={message.userMessage?.id}
            />
          ))}
        </div>
      </div>
    )
  }

  // Single AI mode message
  return (
    <div className={`flex ${actualIsUser ? 'justify-end' : 'justify-start'} mb-8 group`}>
      {/* Message Content Container */}
      <div className={`max-w-3xl ${actualIsUser ? 'order-2' : 'order-1'} my-4`}>
        {/* Header with Avatar */}
        <div className={`flex items-start ${actualIsUser ? 'justify-end' : ''} mb-4`}>
          {/* Avatar */}
          {!actualIsUser && (
            <div className="flex-shrink-0 mx-4">
              <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-md`}>
                <Bot className="w-5 h-5 text-white" />
              </div>
            </div>
          )}

          <div className="flex-1">
            <div
              className={`rounded-lg px-6 py-4 ${
                actualIsUser
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted'
              }`}
            >
              <div className="flex-1">
                {actualIsUser ? (
                  <div className="space-y-2">
                    {message.images && message.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {message.images.map((imageUrl: string, index: number) => (
                          <div key={index} className="relative group">
                            <div className="bg-white dark:bg-slate-800 rounded-lg p-1 border border-slate-200 dark:border-slate-700">
                              <img
                                src={imageUrl}
                                alt={`Uploaded image ${index + 1}`}
                                className="max-w-xs max-h-48 rounded-lg object-cover"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {message.content && (
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                    )}
                  </div>
                ) : (
                  message.content ? (
                    <MarkdownRenderer
                      content={message.content}
                      isStreaming={message.isStreaming}
                      streamingText={message.streamingText || ''}
                      className="text-sm leading-relaxed"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground italic">AI正在思考...</p>
                  )
                )}
                {!actualIsUser && (
                  <div className="mt-3 flex items-center space-x-2">
                    <Badge variant="outline" className="text-xs">
                      {message.providerName || 'AI Assistant'}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* User Avatar */}
          {actualIsUser && (
            <div className="flex-shrink-0 mx-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/80 text-primary-foreground flex items-center justify-center shadow-md">
                <User className="w-5 h-5" />
              </div>
            </div>
          )}
        </div>

        {/* Message Actions - 只在悬浮时显示（桌面端） */}
        {!actualIsUser && (
          <div className="mt-2 flex items-center justify-end space-x-1 opacity-0 group-hover:opacity-100 md:opacity-0 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCopy(message.content)}
              title="复制"
              className="h-8 w-8 p-0"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleFavoriteToggle}
              title={isFavorited ? "取消收藏" : "收藏"}
              className="h-8 w-8 p-0"
            >
              <Bookmark className={`h-4 w-4 ${isFavorited ? 'fill-current text-yellow-500' : ''}`} />
            </Button>
            <Button variant="ghost" size="sm" title="更多" className="h-8 w-8 p-0">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

// Response Card Component for comparison mode
interface ResponseCardProps {
  response: any
  userMessageId?: string
}

function ResponseCard({ response, userMessageId }: ResponseCardProps) {
  const {
    getRating,
    isFavoriteLocal,
    saveEvaluation,
    toggleFavorite
  } = useMessageEvaluation()

  const responseId = `${userMessageId}-${response.id}`
  const [localRating, setLocalRating] = useState(0)
  const [isFavorited, setIsFavorited] = useState(false)

  // Load rating and favorite status
  useEffect(() => {
    const savedRating = getRating(responseId)
    const favoriteStatus = isFavoriteLocal(responseId)
    setLocalRating(savedRating || 0)
    setIsFavorited(favoriteStatus)
  }, [responseId, getRating, isFavoriteLocal])

  // Handle rating change
  const handleRatingChange = async (newRating: number) => {
    setLocalRating(newRating)
    await saveEvaluation(responseId, newRating)
  }

  // Handle favorite toggle
  const handleFavoriteToggle = async () => {
    const success = await toggleFavorite(responseId)
    if (success) {
      setIsFavorited(!isFavorited)
    }
  }

  const { toast } = useToast()
  
  // Copy response content
  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      toast({
        title: '已复制',
        description: '消息内容已复制到剪贴板',
      })
    } catch (err) {
      console.error('Failed to copy:', err)
      toast({
        title: '复制失败',
        description: '无法复制到剪贴板',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="space-y-3 group">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {/* AI Avatar */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-md">
            <Bot className="w-4 h-4 text-white" />
          </div>

          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="text-xs">
              {response.providerName}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {response.model}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          {/* Rating Stars */}
          <div className="flex items-center space-x-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => handleRatingChange(star)}
                className="hover:scale-110 transition-transform"
                title={`评分 ${star} 星`}
              >
                {star <= localRating ? (
                  <Star className="h-3 w-3 fill-current text-yellow-500" />
                ) : (
                  <Star className="h-3 w-3 text-muted-foreground" />
                )}
              </button>
            ))}
          </div>
          {/* Favorite Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleFavoriteToggle}
            title={isFavorited ? "取消收藏" : "收藏"}
          >
            <Bookmark className={`h-3 w-3 ${isFavorited ? 'fill-current text-yellow-500' : ''}`} />
          </Button>
        </div>
      </div>

      <div className="bg-muted rounded-lg p-5">
        <MarkdownRenderer
          content={response.content}
          isStreaming={response.isStreaming}
          streamingText={response.streamingText || ''}
          className="text-sm leading-relaxed"
        />
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-muted-foreground">
            {new Date(response.timestamp).toLocaleTimeString()}
          </span>
          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 md:opacity-0 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCopy(response.content)}
              title="复制"
              className="h-8 w-8 p-0"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" title="赞" className="h-8 w-8 p-0">
              <ThumbsUp className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" title="踩" className="h-8 w-8 p-0">
              <ThumbsDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}