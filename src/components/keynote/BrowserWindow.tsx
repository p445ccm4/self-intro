import type { ReactNode } from 'react';

interface BrowserWindowProps {
  url: string;
  usageNote: string;
  blockId: string;
  blockName: string;
  filePath: string;
  children: ReactNode;
}

export const BrowserWindow = ({
  url,
  usageNote,
  blockId,
  blockName,
  filePath,
  children,
}: BrowserWindowProps) => {
  return (
    <div
      className="browser-frame fade-2"
      data-ai-block="true"
      data-block-id={blockId}
      data-block-name={blockName}
      data-file-path={filePath}
    >
      <div className="browser-chrome">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-[#ff5f57] inline-block" />
          <span className="size-2.5 rounded-full bg-[#febc2e] inline-block" />
          <span className="size-2.5 rounded-full bg-[#28c840] inline-block" />
        </div>
        <div className="browser-url-bar">{url}</div>
        <span className="hidden sm:inline text-xs text-bea-text-secondary whitespace-nowrap">
          {usageNote}
        </span>
      </div>

      <div className="browser-body">{children}</div>
    </div>
  );
};
