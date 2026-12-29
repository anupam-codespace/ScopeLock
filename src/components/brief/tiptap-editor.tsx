"use client";

import * as React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, List, ListOrdered, Quote, Heading3 } from "lucide-react";
import { cn } from "@/lib/utils";

export function TiptapBriefEditor({
  initialContent,
  placeholder = "Share goals, tone, audience, deliverables, and anything that matters...",
  onChange,
  readOnly = false,
}: {
  initialContent: string;
  placeholder?: string;
  onChange: (html: string) => void;
  readOnly?: boolean;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [3] } }),
      Placeholder.configure({ placeholder }),
    ],
    content: initialContent,
    editable: !readOnly,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  const hasHydrated = React.useRef(false);

  React.useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  React.useEffect(() => {
    if (!editor || hasHydrated.current) return;
    if (initialContent && editor.isEmpty) {
      editor.commands.setContent(initialContent, false);
      hasHydrated.current = true;
    }
  }, [editor, initialContent]);

  if (!editor) {
    return (
      <div className="min-h-[190px] rounded-xl border border-border bg-ivory-soft animate-pulse" />
    );
  }

  const tools = [
    { icon: Bold, label: "Bold", active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
    { icon: Italic, label: "Italic", active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
    { icon: Heading3, label: "Subheading", active: editor.isActive("heading", { level: 3 }), run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { icon: List, label: "Bullet list", active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
    { icon: ListOrdered, label: "Numbered list", active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
    { icon: Quote, label: "Quote", active: editor.isActive("blockquote"), run: () => editor.chain().focus().toggleBlockquote().run() },
  ];

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden focus-within:border-violet transition-colors">
      {!readOnly && (
        <div
          role="toolbar"
          aria-label="Text formatting"
          className="flex flex-wrap items-center gap-1 border-b border-border bg-ivory-soft px-2.5 py-1.5"
        >
          {tools.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.label}
                type="button"
                aria-label={t.label}
                title={t.label}
                onClick={t.run}
                className={cn(
                  "inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors cursor-pointer",
                  t.active ? "bg-violet-soft text-violet-solid" : "hover:bg-surface-subtle hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      )}
      <div className="px-4 py-3">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
