'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import 'katex/dist/katex.min.css'
import 'highlight.js/styles/github-dark.css'

interface MarkdownRendererProps {
  content: string
  className?: string
  isStreaming?: boolean
  streamingText?: string
}

export function MarkdownRenderer({
  content,
  className = '',
  isStreaming = false,
  streamingText = ''
}: MarkdownRendererProps) {
  const displayContent = isStreaming ? content + streamingText : content

  return (
    <div className={`prose prose-sm dark:prose-invert max-w-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeHighlight]}
        components={{
          // 自定义代码块渲染
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '')
            const language = match ? match[1] : ''

            if (!inline && language) {
              return (
                <div className="relative">
                  <div className="flex items-center justify-between bg-gray-800 text-gray-300 px-4 py-2 text-sm font-mono rounded-t-md">
                    <span>{language}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(String(children).replace(/\n$/, ''))
                      }}
                      className="hover:text-white transition-colors"
                    >
                      复制
                    </button>
                  </div>
                  <SyntaxHighlighter
                    style={oneDark}
                    language={language}
                    PreTag="div"
                    className="!mt-0 rounded-t-none"
                    {...props}
                  >
                    {String(children).replace(/\n$/, '')}
                  </SyntaxHighlighter>
                </div>
              )
            }

            return (
              <code className="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-sm font-mono" {...props}>
                {children}
              </code>
            )
          },

          // 自定义表格渲染
          table({ children }) {
            return (
              <div className="overflow-x-auto my-4">
                <table className="min-w-full border-collapse border border-gray-300 dark:border-gray-600">
                  {children}
                </table>
              </div>
            )
          },

          // 自定义表头渲染
          thead({ children }) {
            return (
              <thead className="bg-gray-50 dark:bg-gray-800">
                {children}
              </thead>
            )
          },

          // 自定义表格单元格渲染
          th({ children }) {
            return (
              <th className="border border-gray-300 dark:border-gray-600 px-4 py-2 text-left font-semibold">
                {children}
              </th>
            )
          },

          td({ children }) {
            return (
              <td className="border border-gray-300 dark:border-gray-600 px-4 py-2">
                {children}
              </td>
            )
          },

          // 自定义链接渲染
          a({ children, href, ...props }) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 underline"
                {...props}
              >
                {children}
              </a>
            )
          },

          // 自定义引用块渲染
          blockquote({ children }) {
            return (
              <blockquote className="border-l-4 border-gray-300 dark:border-gray-600 pl-4 py-2 my-4 bg-gray-50 dark:bg-gray-800 italic">
                {children}
              </blockquote>
            )
          },

          // 自定义列表渲染
          ul({ children }) {
            return (
              <ul className="list-disc list-inside my-2 space-y-1">
                {children}
              </ul>
            )
          },

          ol({ children }) {
            return (
              <ol className="list-decimal list-inside my-2 space-y-1">
                {children}
              </ol>
            )
          },

          // 自定义标题渲染
          h1({ children }) {
            return (
              <h1 className="text-2xl font-bold mt-6 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">
                {children}
              </h1>
            )
          },

          h2({ children }) {
            return (
              <h2 className="text-xl font-semibold mt-5 mb-3">
                {children}
              </h2>
            )
          },

          h3({ children }) {
            return (
              <h3 className="text-lg font-medium mt-4 mb-2">
                {children}
              </h3>
            )
          },

          h4({ children }) {
            return (
              <h4 className="text-base font-medium mt-3 mb-2">
                {children}
              </h4>
            )
          },

          h5({ children }) {
            return (
              <h5 className="text-sm font-medium mt-2 mb-1">
                {children}
              </h5>
            )
          },

          h6({ children }) {
            return (
              <h6 className="text-sm font-medium mt-2 mb-1 text-gray-600 dark:text-gray-400">
                {children}
              </h6>
            )
          },

          // 自定义段落渲染
          p({ children }) {
            return (
              <p className="my-2 leading-relaxed">
                {children}
              </p>
            )
          }
        }}
      >
        {displayContent}
      </ReactMarkdown>
    </div>
  )
}