'use client'

import { useRef, useEffect } from 'react'
import { MessageBubble } from './message-bubble'
import { ChatMessage } from '@/types/chat'
import { useChat } from '@/contexts/chat-context'
import { Skeleton } from '@/components/ui/skeleton'
import { useTranslation } from '@/hooks/useI18n'

interface MessageListProps {
  messages?: ChatMessage[]
  sessionId?: string
  isLoading?: boolean
  className?: string
  providerFilter?: string // Filter messages by modelId (kept name for backward compatibility, but now uses modelId)
}

export function MessageList({
  messages: propMessages,
  sessionId,
  isLoading = false,
  className,
  providerFilter
}: MessageListProps) {
  const { t } = useTranslation()
  // Get streaming messages from ChatContext
  const { streamingMessages } = useChat()
  
  // Ref for scrolling to bottom
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Get messages based on provided props
  const storedMessages = propMessages || []

  // Convert streaming messages Map to array and combine with stored messages
  const streamingArray = Array.from(streamingMessages.values())
  const allMessages = [...storedMessages, ...streamingArray]

  // Auto-scroll to bottom when messages change or streaming updates
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom()
  }, [allMessages.length, streamingMessages.size])

  // Also scroll when streaming content updates (for smooth scrolling during streaming)
  useEffect(() => {
    // Get total content length of streaming messages
    const streamingContentLength = streamingArray.reduce((acc, msg) => acc + (msg.content?.length || 0), 0)
    if (streamingContentLength > 0) {
      scrollToBottom()
    }
  }, [streamingArray.map(m => m.content?.length || 0).join(',')])

  // Helper function to safely get timestamp as number
  const getTimestamp = (timestamp: Date | string | undefined): number => {
    if (!timestamp) return 0
    if (timestamp instanceof Date) return timestamp.getTime()
    if (typeof timestamp === 'string') return new Date(timestamp).getTime()
    return 0
  }

  // Sort messages by timestamp to maintain proper conversation order
  const sortedMessages = allMessages.sort((a, b) => getTimestamp(a.timestamp) - getTimestamp(b.timestamp))

  // Filter messages by modelId if specified (providerFilter now contains modelId)
  const filteredMessages = providerFilter
    ? sortedMessages.filter(message => {
        // Always show user messages (they should appear in all panels)
        if (message.role === 'user') {
          return true
        }
        // For single messages, filter by modelId (preferred) or providerId (fallback)
        if (message.modelId) {
          return message.modelId === providerFilter
        }
        // Fallback to providerId for backward compatibility
        if (message.providerId) {
          return message.providerId === providerFilter
        }
        // For comparison messages, filter aiResponses by modelId (preferred) or providerId (fallback)
        if ((message as any).aiResponses) {
          return (message as any).aiResponses.some((response: any) =>
            response.modelId === providerFilter || response.providerId === providerFilter
          )
        }
        return false
      })
    : sortedMessages

  // Ensure messages is an array before mapping
  if (!Array.isArray(filteredMessages)) {
    console.warn('MessageList: messages is not an array', filteredMessages)
    return (
      <div className={className}>
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <p>{t('chat.message.list.empty')}</p>
        </div>
      </div>
    )
  }

  // For filtered view in dual provider mode, we need to transform comparison messages
  // modelFilter now contains modelId instead of providerId
  const transformMessagesForProvider = (message: any, modelFilter: string) => {
    // If it's a comparison message, convert to single message format
    if (message.userMessage && message.aiResponses) {
      // First try to find by modelId (preferred), then fallback to providerId
      const aiResponse = message.aiResponses.find((response: any) =>
        response.modelId === modelFilter || response.providerId === modelFilter
      )

      if (aiResponse) {
        return {
          id: `${message.id}-${aiResponse.modelId || aiResponse.providerId}`,
          role: 'assistant',
          content: aiResponse.content,
          timestamp: aiResponse.timestamp,
          providerId: aiResponse.providerId,
          modelId: aiResponse.modelId || `${aiResponse.providerId}::${aiResponse.model}`,
          model: aiResponse.model,
          providerName: aiResponse.providerName,
          isStreaming: aiResponse.isStreaming,
          streamingText: aiResponse.streamingText
        }
      }
    }

    return message
  }

  const displayMessages = providerFilter
    ? filteredMessages.map(message => transformMessagesForProvider(message, providerFilter))
    : filteredMessages

  return (
    <div ref={containerRef} className={`${className} overflow-y-auto`}>
      {isLoading && displayMessages.length === 0 ? (
        // 加载骨架屏
        <div className="space-y-4 p-4 pb-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex space-x-4">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-16 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : displayMessages.length === 0 ? (
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <p>
            {providerFilter
              ? t('chat.message.list.empty.filtered')
              : t('chat.message.list.empty.start')
            }
          </p>
        </div>
      ) : (
        <div className="space-y-4 p-4 pb-8">
          {displayMessages.map((message, index) => {
            // For dual provider mode, we need to show user messages only once
            if (providerFilter && message.role === 'user') {
              // Check if this is a duplicate user message
              const isDuplicateUserMessage = index > 0 &&
                displayMessages[index - 1].role === 'user' &&
                displayMessages[index - 1].content === message.content

              if (isDuplicateUserMessage) {
                return null
              }
            }

            return (
              <MessageBubble
                key={message.id}
                message={message}
                isUser={message.role === 'user'}
              />
            )
          })}
          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>
      )}
    </div>
  )
}
