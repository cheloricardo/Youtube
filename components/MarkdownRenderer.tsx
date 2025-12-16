import React from 'react';
import ReactMarkdown from 'react-markdown';

interface MarkdownRendererProps {
  content: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  return (
    <div className="prose prose-sm prose-slate max-w-none dark:prose-invert">
      <ReactMarkdown
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const isInline = !match && !String(children).includes('\n');
            
            if (isInline) {
                 return (
                    <code className="bg-gray-200 dark:bg-gray-700 rounded px-1 py-0.5 text-red-500" {...props}>
                      {children}
                    </code>
                  );
            }

            return (
              <div className="relative group my-4">
                <code className={`${className} block bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-xs sm:text-sm leading-relaxed`} {...props}>
                  {children}
                </code>
              </div>
            );
          },
          table({ children }) {
              return (
                  <div className="overflow-x-auto my-6 border border-gray-200 rounded-lg shadow-sm">
                      <table className="min-w-full divide-y divide-gray-300">
                          {children}
                      </table>
                  </div>
              )
          },
          thead({ children }) {
              return <thead className="bg-gray-50">{children}</thead>
          },
          th({ children }) {
              return <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{children}</th>
          },
          tbody({ children }) {
              return <tbody className="bg-white divide-y divide-gray-200">{children}</tbody>
          },
          tr({ children }) {
              return <tr className="hover:bg-gray-50 transition-colors">{children}</tr>
          },
          td({ children }) {
              return <td className="px-4 py-3 text-sm text-gray-700 align-top">{children}</td>
          },
          p({ children }) {
              return <p className="mb-4 leading-relaxed">{children}</p>
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;