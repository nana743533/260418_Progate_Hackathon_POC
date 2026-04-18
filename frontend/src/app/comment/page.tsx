"use client";

import { useState, useEffect } from "react";
import { generateClient } from "aws-amplify/api";
import { configureAmplify } from "@/lib/amplify-config";
import { sendComment } from "@/lib/graphql";

const COLORS = [
  { label: "白", value: "#ffffff" },
  { label: "赤", value: "#ff4444" },
  { label: "緑", value: "#44ff44" },
  { label: "青", value: "#4444ff" },
  { label: "黄", value: "#ffff44" },
];

export default function CommentPage() {
  const [content, setContent] = useState("");
  const [color, setColor] = useState("#ffffff");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    configureAmplify();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || sending) return;

    setSending(true);
    try {
      const client = generateClient();
      await client.graphql({
        query: sendComment,
        variables: { content: content.trim(), color },
      });
      setContent("");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-900 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4">
        <h1 className="text-center text-2xl font-bold text-white">コメント送信</h1>

        <input
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="コメントを入力..."
          maxLength={100}
          className="w-full rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-lg text-white placeholder-gray-400"
        />

        <div className="flex justify-center gap-2">
          {COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setColor(c.value)}
              className={`h-10 w-10 rounded-full border-2 ${
                color === c.value ? "border-white" : "border-gray-600"
              }`}
              style={{ backgroundColor: c.value }}
              aria-label={c.label}
            />
          ))}
        </div>

        <button
          type="submit"
          disabled={!content.trim() || sending}
          className="w-full rounded-lg bg-blue-600 py-3 text-lg font-bold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {sending ? "送信中..." : "送信"}
        </button>
      </form>
    </main>
  );
}
