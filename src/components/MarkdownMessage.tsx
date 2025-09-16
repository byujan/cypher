import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';

interface MarkdownMessageProps {
  content: string;
  isStreaming?: boolean;
}

const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ content, isStreaming = false }) => {
  return (
    <div className="markdown-content max-w-full overflow-hidden">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          // Custom components for better styling
          code({ node, inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            return !inline && match ? (
              <pre className="bg-gray-800 rounded-lg p-4 overflow-x-auto my-3 max-w-full">
                <code className={`${className} break-all whitespace-pre-wrap`} {...props}>
                  {children}
                </code>
              </pre>
            ) : (
              <code 
                className="bg-gray-800 px-1.5 py-0.5 rounded text-sm font-mono break-all" 
                {...props}
              >
                {children}
              </code>
            );
          },
          pre({ children }) {
            return <>{children}</>;
          },
          h1({ children }) {
            return <h1 className="text-2xl font-bold mt-6 mb-4 text-white">{children}</h1>;
          },
          h2({ children }) {
            return <h2 className="text-xl font-bold mt-5 mb-3 text-white">{children}</h2>;
          },
          h3({ children }) {
            return <h3 className="text-lg font-bold mt-4 mb-2 text-white">{children}</h3>;
          },
          h4({ children }) {
            return <h4 className="text-base font-bold mt-3 mb-2 text-gray-200">{children}</h4>;
          },
          p({ children }) {
            return <p className="mb-3 text-gray-300 leading-relaxed break-words">{children}</p>;
          },
          ul({ children }) {
            return <ul className="list-disc list-inside mb-3 space-y-1 text-gray-300">{children}</ul>;
          },
          ol({ children }) {
            return <ol className="list-decimal list-inside mb-3 space-y-1 text-gray-300">{children}</ol>;
          },
          li({ children }) {
            return <li className="text-gray-300">{children}</li>;
          },
          blockquote({ children }) {
            return (
              <blockquote className="border-l-4 border-blue-500 pl-4 py-2 mb-3 bg-gray-800/50 rounded-r">
                {children}
              </blockquote>
            );
          },
          table({ children }) {
            return (
              <div className="overflow-x-auto mb-3">
                <table className="min-w-full border border-gray-700 rounded-lg">
                  {children}
                </table>
              </div>
            );
          },
          th({ children }) {
            return (
              <th className="border-b border-gray-700 bg-gray-800 px-4 py-2 text-left font-semibold text-white">
                {children}
              </th>
            );
          },
          td({ children }) {
            return (
              <td className="border-b border-gray-700 px-4 py-2 text-gray-300">
                {children}
              </td>
            );
          },
          a({ children, href }) {
            return (
              <a 
                href={href} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 underline"
              >
                {children}
              </a>
            );
          },
          strong({ children }) {
            return <strong className="font-bold text-white">{children}</strong>;
          },
          em({ children }) {
            return <em className="italic text-gray-200">{children}</em>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
      {isStreaming && (
        <span className="inline-block w-2 h-5 bg-blue-400 animate-pulse ml-1 align-text-bottom">
          &nbsp;
        </span>
      )}
    </div>
  );
};

export default MarkdownMessage;
