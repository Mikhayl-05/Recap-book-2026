import React, { createContext, useContext, useState } from 'react';
import { PassportData } from '../types/passport';

interface InlineEditContextValue {
  isEditMode: boolean;
  patchData: (updater: (prev: PassportData) => PassportData) => void;
}

const InlineEditContext = createContext<InlineEditContextValue>({
  isEditMode: false,
  patchData: () => {},
});

export const InlineEditProvider: React.FC<{
  isEditMode: boolean;
  patchData: (updater: (prev: PassportData) => PassportData) => void;
  children: React.ReactNode;
}> = ({ isEditMode, patchData, children }) => (
  <InlineEditContext.Provider value={{ isEditMode, patchData }}>
    {children}
  </InlineEditContext.Provider>
);

export function useInlineEdit() {
  return useContext(InlineEditContext);
}

interface EditableTextProps {
  value: string;
  onSave: (next: string) => void;
  className?: string;
  style?: React.CSSProperties;
  multiline?: boolean;
  placeholder?: string;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'div';
}

/**
 * Renders pure static text in Public Read-Only Mode, and turns ANY built-in
 * title, stat, date, quote, or label into a direct tap-to-edit field in Owner Studio!
 */
export const EditableText: React.FC<EditableTextProps> = ({
  value,
  onSave,
  className = '',
  style,
  multiline = false,
  placeholder = 'Tap to edit…',
  as = 'span',
}) => {
  const { isEditMode } = useInlineEdit();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const Tag = as;

  if (!isEditMode) {
    return (
      <Tag className={className} style={style}>
        {value}
      </Tag>
    );
  }

  if (editing) {
    const commit = () => {
      setEditing(false);
      if (draft !== value) onSave(draft);
    };
    if (multiline) {
      return (
        <textarea
          autoFocus
          rows={Math.max(2, Math.min(5, draft.split('\n').length + 1))}
          value={draft}
          data-interactive="true"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setDraft(value);
              setEditing(false);
            }
          }}
          className={`${className} w-full bg-white/95 !text-[#162844] rounded px-1.5 py-0.5 outline-none ring-2 ring-[#F8D57E] shadow-md resize-none`}
          style={{ ...style, WebkitTextFillColor: '#162844' }}
        />
      );
    }
    return (
      <input
        type="text"
        autoFocus
        value={draft}
        data-interactive="true"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(value);
            setEditing(false);
          }
        }}
        className={`${className} w-full min-w-[36px] bg-white/95 !text-[#162844] rounded px-1.5 py-0 outline-none ring-2 ring-[#F8D57E] shadow-md`}
        style={{ ...style, WebkitTextFillColor: '#162844' }}
      />
    );
  }

  return (
    <Tag
      data-interactive="true"
      title="Ketuk untuk mengedit langsung"
      onClick={(e) => {
        e.stopPropagation();
        setDraft(value);
        setEditing(true);
      }}
      className={`${className} cursor-text rounded-[4px] transition-shadow hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#F8D57E]/90 hover:bg-black/5`}
      style={style}
    >
      {value || placeholder}
    </Tag>
  );
};
