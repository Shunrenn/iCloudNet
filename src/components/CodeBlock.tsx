import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface CodeBlockProps {
  command: string;
  disabled?: boolean;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ command, disabled = false }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (disabled) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(command);
      } else {
        // Fallback for non-secure contexts or older browsers
        const textArea = document.createElement('textarea');
        textArea.value = command;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy command', err);
    }
  };

  return (
    <div className="relative group my-3.5 rounded-2xl overflow-hidden border border-deepIndigo bg-[#050414] shadow-inner">
      <div className="flex items-center justify-between px-4 py-2 bg-midnight/90 border-b border-deepIndigo/80 text-xs text-techGray font-mono">
        <span className="font-semibold">Terminal Command</span>
        <button
          onClick={disabled ? undefined : handleCopy}
          disabled={disabled}
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-sans font-bold text-xs transition-all ${
            disabled
              ? 'opacity-40 cursor-not-allowed bg-midnight text-techGray border border-transparent'
              : 'bg-surfaceRaised/80 hover:bg-surfaceRaised hover:text-cyberBlue text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyberBlue focus-visible:ring-offset-1 focus-visible:ring-offset-midnight'
          }`}
          title={disabled ? 'Step is locked' : 'Copy command to clipboard'}
          aria-label={disabled ? 'Copy disabled (step is locked)' : 'Copy command to clipboard'}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-bold">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre className="p-4 sm:p-5 overflow-x-auto whitespace-pre font-mono text-xs sm:text-sm leading-relaxed text-emerald-300 select-all no-scrollbar">
        <code>{command}</code>
      </pre>
    </div>
  );
};
