'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { chatStorage } from '@/lib/storage/chat-storage'
import { useChat } from '@/contexts/chat-context'
import { useToast } from '@/hooks/use-toast'
import { useConfirm } from '@/hooks/use-confirm'
import { useTranslation } from '@/hooks/useI18n'
import {
  Plus,
  Bot,
  X,
  MessageSquare,
  History,
  Settings,
  Trash2,
  MoreHorizontal
} from 'lucide-react'

interface SidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessions?: any[]
  currentSessionId?: string | null
  onSessionSelect?: (sessionId: string) => void
  onNewSession?: () => void
  isOpen?: boolean
}

export function Sidebar({ open, onOpenChange, sessions, currentSessionId, onSessionSelect, onNewSession, isOpen }: SidebarProps) {
  const { t } = useTranslation()
  const [chatSessions, setChatSessions] = useState<any[]>([])
  const [allChatSessions, setAllChatSessions] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const { setCurrentSession, stopAllStreaming } = useChat()
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const prevSessionIdRef = React.useRef<string | null | undefined>(currentSessionId)

  const loadChatSessions = async () => {
    try {
      setLoading(true)
      // Get both single and comparison sessions
      const singleSessions = await chatStorage.getChatSessions()
      const comparisonSessions = await chatStorage.getComparisonSessions()

      // Combine sessions and sort by updatedAt
      const allSessions = [
        ...singleSessions.map(s => ({ ...s, type: 'single' })),
        ...comparisonSessions.map(s => ({ ...s, type: 'comparison' }))
      ].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

      setAllChatSessions(allSessions)
      // Take only the latest 10 sessions for display
      setChatSessions(allSessions.slice(0, 10))
    } catch (error) {
      console.error('Failed to load chat sessions:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadChatSessions()
  }, [])

  // Reload sessions when a new session is created (currentSessionId changes from null/undefined to a value)
  useEffect(() => {
    const prevSessionId = prevSessionIdRef.current
    const newSessionCreated = (prevSessionId === null || prevSessionId === undefined) && 
                              currentSessionId !== null && 
                              currentSessionId !== undefined
    
    if (newSessionCreated) {
      // New session was created, reload the session list after a short delay to ensure storage is updated
      setTimeout(() => {
        loadChatSessions()
      }, 200)
    }
    
    // Update ref
    prevSessionIdRef.current = currentSessionId
  }, [currentSessionId])

  // Handle delete chat session
  const handleDeleteChat = async (e: React.MouseEvent, sessionId: string, sessionType: 'single' | 'comparison') => {
    e.preventDefault()
    e.stopPropagation()

    const confirmed = await confirm({
      title: t('chat.sidebar.delete.confirm.title'),
      description: t('chat.sidebar.delete.confirm.desc'),
      confirmText: t('chat.sidebar.delete.confirm.btn'),
      cancelText: t('common.cancel'),
      variant: 'destructive'
    })

    if (!confirmed) {
      return
    }

    try {
      setLoading(true)
      let success = false

      if (sessionType === 'single') {
        success = await chatStorage.deleteChatSession(sessionId)
      } else {
        success = await chatStorage.deleteComparisonSession(sessionId)
      }

      if (success) {
        // If current session is deleted, clear it
        const urlParams = new URLSearchParams(window.location.search)
        const currentSessionId = urlParams.get('session')
        if (currentSessionId === sessionId) {
          setCurrentSession(null)
          router.replace('/chat')
        }

        // Reload sessions
        await loadChatSessions()

        // Show success toast
        toast({
          title: t('chat.sidebar.delete.success'),
          description: t('chat.sidebar.delete.success.desc'),
        })
      } else {
        toast({
          variant: "destructive",
          title: t('chat.sidebar.delete.failed'),
          description: t('chat.sidebar.delete.failed.desc'),
        })
      }
    } catch (error) {
      console.error('Failed to delete chat session:', error)
      toast({
        variant: "destructive",
        title: t('chat.sidebar.delete.failed'),
        description: t('chat.sidebar.delete.failed.desc'),
      })
    } finally {
      setLoading(false)
    }
  }

  // Handle New Chat click
  const handleNewChat = () => {
    // Stop any ongoing streaming and clear streaming messages
    stopAllStreaming()

    // Clear current session
    setCurrentSession(null)

    // If we're already on chat page, just remove session parameter
    if (pathname === '/chat') {
      router.replace('/chat')
    } else {
      router.push('/chat')
    }

    // Close sidebar on mobile only (not on desktop)
    if (window.innerWidth < 1024) {
      onOpenChange(false)
    }

    // Refresh session list to show any newly created sessions
    // Use a small delay to ensure any pending storage operations are complete
    setTimeout(() => {
      loadChatSessions()
    }, 100)
  }

  return (
    <>
      {/* Mobile Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => onOpenChange(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-background border-r transform transition-transform duration-200 ease-in-out 
        lg:relative lg:translate-x-0 lg:inset-auto lg:w-full lg:h-full
        ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex h-16 items-center justify-between px-6 border-b">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-primary via-primary/90 to-primary/70 rounded-lg flex items-center justify-center shadow-md">
                <Bot className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="font-semibold bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                {t('nav.aiPlayground')}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => onOpenChange(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-4">
            <div className="px-4 space-y-2">
              <Button
                variant="default"
                className="w-full justify-start"
                onClick={handleNewChat}
              >
                <Plus className="mr-2 h-4 w-4" />
                {t('chat.sidebar.new.chat')}
              </Button>
            </div>

            {/* Recent Chats */}
            {chatSessions.length > 0 && (
              <div className="mt-8 px-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-muted-foreground">{t('chat.sidebar.recent.chats')}</h3>
                  <Link href="/history">
                    <Button variant="ghost" size="sm">
                      <History className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>

                {/* Chat List */}
                <div className="space-y-1">
                  {chatSessions.map((session) => {
                    // 获取最后一条消息
                    const lastMessage = session.messages && session.messages.length > 0 
                      ? session.messages[session.messages.length - 1]
                      : null
                    
                    // 格式化相对时间
                    const formatRelativeTime = (date: Date | string) => {
                      const now = new Date()
                      const msgDate = new Date(date)
                      const diffMs = now.getTime() - msgDate.getTime()
                      const diffMins = Math.floor(diffMs / 60000)
                      const diffHours = Math.floor(diffMs / 3600000)
                      const diffDays = Math.floor(diffMs / 86400000)
                      
                      if (diffMins < 1) return t('chat.sidebar.time.justNow') || '刚刚'
                      if (diffMins < 60) return `${diffMins}${t('chat.sidebar.time.minutesAgo') || '分钟前'}`
                      if (diffHours < 24) return `${diffHours}${t('chat.sidebar.time.hoursAgo') || '小时前'}`
                      if (diffDays < 7) return `${diffDays}${t('chat.sidebar.time.daysAgo') || '天前'}`
                      return msgDate.toLocaleDateString()
                    }
                    
                    const lastMessagePreview = lastMessage 
                      ? (lastMessage.content || '').substring(0, 30) + (lastMessage.content?.length > 30 ? '...' : '')
                      : t('chat.sidebar.noMessages') || '暂无消息'
                    
                    const relativeTime = lastMessage 
                      ? formatRelativeTime(lastMessage.timestamp || session.updatedAt)
                      : formatRelativeTime(session.updatedAt)
                    
                    return (
                      <div key={session.id} className="group relative">
                        <Link
                          href={`/chat?session=${session.id}`}
                          className="flex flex-col p-3 rounded-md hover:bg-accent transition-colors space-y-1"
                        >
                          <div className="flex items-start space-x-2">
                            <MessageSquare className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium truncate">
                                  {session.title}
                                  {session.type === 'comparison' && (
                                    <span className="ml-2 text-xs text-muted-foreground">{t('chat.sidebar.comparison.tag')}</span>
                                  )}
                                </span>
                                <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                                  {relativeTime}
                                </span>
                              </div>
                              {lastMessagePreview && (
                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                  {lastMessagePreview}
                                </p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0 text-muted-foreground hover:text-destructive flex-shrink-0"
                              onClick={(e) => handleDeleteChat(e, session.id, session.type)}
                              disabled={loading}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </Link>
                      </div>
                    )
                  })}

                  {/* More button when there are more than 10 sessions */}
                  {allChatSessions.length > 10 && (
                    <Link href="/history">
                      <Button
                        variant="ghost"
                        className="w-full justify-start mt-2 text-sm text-muted-foreground hover:text-foreground"
                        disabled={loading}
                      >
                        <MoreHorizontal className="mr-2 h-4 w-4" />
                        {t('chat.sidebar.more.items', { count: allChatSessions.length - 10 })}
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            )}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t">
            <div className="space-y-2">
              <Link href="/history">
                <Button variant="ghost" className="w-full justify-start">
                  <History className="mr-2 h-4 w-4" />
                  {t('chat.sidebar.message.history')}
                </Button>
              </Link>
              <Link href="/settings">
                <Button variant="ghost" className="w-full justify-start">
                  <Settings className="mr-2 h-4 w-4" />
                  {t('common.settings')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}