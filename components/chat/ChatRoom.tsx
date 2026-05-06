'use client'
// components/chat/ChatRoom.tsx — Realtime chat with Pusher

import { useEffect, useRef, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { getPusherClient, CHANNELS, EVENTS } from '@/lib/pusher'
import { Send, Paperclip, Loader2, Phone, Video, MoreVertical } from 'lucide-react'
import { format, isToday, isYesterday } from 'date-fns'

interface Message {
  id: string
  content: string
  senderId: string
  senderName: string
  senderAvatar?: string | null
  createdAt: string
  attachment?: string | null
  isRead: boolean
}

interface ChatRoomProps {
  chatRoomId: string
  otherUser: {
    id: string
    name: string
    avatar?: string | null
    role: string
    company?: string | null
    designation?: string | null
  }
}

export function ChatRoom({ chatRoomId, otherUser }: ChatRoomProps) {
  const { data: session } = useSession()
  const currentUserId = (session?.user as any)?.id
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isTyping, setIsTyping] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const typingTimer = useRef<ReturnType<typeof setTimeout>>()

  // ── Load initial messages ─────────────────────────────────────────────────
  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/messages?roomId=${chatRoomId}`)
      const data = await res.json()
      if (data.messages) setMessages(data.messages)
    } catch (err) {
      console.error('Failed to load messages', err)
    } finally {
      setLoading(false)
    }
  }, [chatRoomId])

  useEffect(() => { loadMessages() }, [loadMessages])

  // ── Pusher realtime subscription ──────────────────────────────────────────
  useEffect(() => {
    const pusher = getPusherClient()
    const channel = pusher.subscribe(CHANNELS.chat(chatRoomId))

    channel.bind(EVENTS.NEW_MESSAGE, (data: Message) => {
      setMessages((prev) => {
        // Avoid duplicates
        if (prev.some((m) => m.id === data.id)) return prev
        return [...prev, data]
      })
      setIsTyping(false)
    })

    channel.bind('typing', ({ userId }: { userId: string }) => {
      if (userId !== currentUserId) {
        setIsTyping(true)
        clearTimeout(typingTimer.current)
        typingTimer.current = setTimeout(() => setIsTyping(false), 2000)
      }
    })

    return () => {
      channel.unbind_all()
      pusher.unsubscribe(CHANNELS.chat(chatRoomId))
    }
  }, [chatRoomId, currentUserId])

  // ── Scroll to bottom on new message ──────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  // ── Send message ──────────────────────────────────────────────────────────
  const sendMessage = async () => {
    const content = input.trim()
    if (!content || sending) return

    setInput('')
    setSending(true)

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatRoomId, content }),
      })
      const data = await res.json()
      if (data.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.message.id)) return prev
          return [...prev, {
            ...data.message,
            senderName: session?.user?.name ?? '',
            senderAvatar: session?.user?.image,
          }]
        })
      }
    } catch (err) {
      console.error('Send failed', err)
      setInput(content) // Restore on failure
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const formatTime = (date: string) => {
    const d = new Date(date)
    if (isToday(d)) return format(d, 'HH:mm')
    if (isYesterday(d)) return `Yesterday ${format(d, 'HH:mm')}`
    return format(d, 'dd MMM, HH:mm')
  }

  // ── Group messages by date ────────────────────────────────────────────────
  const groupedMessages = messages.reduce<{ date: string; messages: Message[] }[]>((groups, msg) => {
    const dateKey = format(new Date(msg.createdAt), 'yyyy-MM-dd')
    const last = groups[groups.length - 1]
    if (last?.date === dateKey) {
      last.messages.push(msg)
    } else {
      groups.push({ date: dateKey, messages: [msg] })
    }
    return groups
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-card">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-bold text-sm">
            {otherUser.name[0]}
          </div>
          <div>
            <p className="font-semibold text-sm">{otherUser.name}</p>
            <p className="text-xs text-muted-foreground">
              {otherUser.designation && otherUser.company
                ? `${otherUser.designation} at ${otherUser.company}`
                : otherUser.role}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 rounded-xl hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
            <Phone className="w-4 h-4" />
          </button>
          <button className="p-2 rounded-xl hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
            <Video className="w-4 h-4" />
          </button>
          <button className="p-2 rounded-xl hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <MessageIcon className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Start your conversation with {otherUser.name}</p>
          </div>
        )}

        {groupedMessages.map(({ date, messages: dayMessages }) => (
          <div key={date}>
            {/* Date separator */}
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground px-3 py-1 bg-secondary rounded-full">
                {isToday(new Date(date)) ? 'Today' : isYesterday(new Date(date)) ? 'Yesterday' : format(new Date(date), 'dd MMM yyyy')}
              </span>
              <div className="flex-1 h-px bg-border" />
            </div>

            {/* Messages for this day */}
            <div className="space-y-2">
              {dayMessages.map((msg) => {
                const isMine = msg.senderId === currentUserId
                return (
                  <div key={msg.id} className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
                    {!isMine && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                        {msg.senderName?.[0] ?? '?'}
                      </div>
                    )}
                    <div className={`max-w-xs lg:max-w-md ${isMine ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                      <div className={isMine ? 'chat-bubble-sent' : 'chat-bubble-received'}>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground px-1">{formatTime(msg.createdAt)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-end gap-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {otherUser.name[0]}
            </div>
            <div className="chat-bubble-received py-3">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="px-6 py-4 border-t border-border bg-card">
        <div className="flex items-end gap-3">
          <button className="p-2 text-muted-foreground hover:text-foreground transition-colors shrink-0 mb-1">
            <Paperclip className="w-5 h-5" />
          </button>
          <div className="flex-1 bg-secondary border border-border rounded-2xl px-4 py-2.5">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${otherUser.name}...`}
              rows={1}
              className="w-full bg-transparent text-sm resize-none outline-none placeholder:text-muted-foreground max-h-32"
              style={{ minHeight: '24px' }}
            />
          </div>
          <button onClick={sendMessage} disabled={!input.trim() || sending}
            className="p-2.5 bg-primary text-primary-foreground rounded-2xl hover:opacity-90 disabled:opacity-40 transition-all shrink-0 mb-0.5">
            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-2 ml-10">Press Enter to send, Shift+Enter for new line</p>
      </div>
    </div>
  )
}

function MessageIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  )
}
