"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "./types";
import { Avatar } from "./Avatars";
import { IChat, ISend } from "@/components/ui/Icons";
import { api } from "@/lib/api";
import { getProject } from "@/lib/data";

const time = (iso: string) => new Date(iso).toLocaleString("en-IN", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });

/** Group chat. Polls every 4 seconds while the tab is visible (production: websockets). */
export default function GroupChat({ groupId, onActivity }: { groupId: string; onActivity?: () => void }) {
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const last = useRef("");
  const atBottom = useRef(true);

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      if (document.hidden) return;
      try {
        const { messages } = await api<{ messages: ChatMessage[] }>(`/api/groups/${groupId}/messages?after=${encodeURIComponent(last.current)}`);
        if (!alive || !messages.length) return;
        last.current = messages[messages.length - 1].createdAt;
        setMsgs((m) => {
          const seen = new Set(m.map((x) => x.id));
          return [...m, ...messages.filter((x) => !seen.has(x.id))];
        });
        if (messages.some((x) => x.event)) onActivity?.();
      } catch {
        /* retry next tick */
      }
    };
    poll();
    const id = setInterval(poll, 4000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [groupId, onActivity]);

  useEffect(() => {
    const el = scroller.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setSending(true);
    setErr("");
    try {
      const { message } = await api<{ message: ChatMessage }>(`/api/groups/${groupId}/messages`, { method: "POST", json: { text: t } });
      atBottom.current = true;
      setMsgs((m) => (m.some((x) => x.id === message.id) ? m : [...m, message]));
      if (message.createdAt > last.current) last.current = message.createdAt;
      setText("");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[min(620px,75svh)] flex-col overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft">
      <div className="flex items-center gap-2 border-b border-charcoal/8 px-4 py-3">
        <IChat size={18} className="text-terracotta" />
        <p className="font-semibold text-charcoal">Group chat</p>
        <span className="ml-auto text-xs text-cement">Visible to group members only</span>
      </div>
      <div
        ref={scroller}
        data-lenis-prevent
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-limewash/60 px-4 py-4"
      >
        {!msgs.length && <p className="py-10 text-center text-sm text-charcoal/60">Say hello, and share what you&apos;re looking for: budget, area, BHK.</p>}
        {msgs.map((m, i) =>
          m.event ? (
            <p key={m.id} className="text-center text-xs text-charcoal/55">
              <span className="font-semibold">{m.mine ? "You" : m.name}</span> {m.text}
              {m.project && getProject(m.project) && (
                <>
                  {" · "}
                  <Link href={`/project/${m.project}`} className="font-semibold text-terracotta">
                    View
                  </Link>
                </>
              )}
            </p>
          ) : (
            <div key={m.id} className={`flex items-end gap-2 ${m.mine ? "flex-row-reverse" : ""}`}>
              {!m.mine && <Avatar name={m.name} i={m.name.charCodeAt(0)} size={28} />}
              <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-[14.5px] leading-snug ${m.mine ? "rounded-br-md bg-navy text-[#f5f2ec]" : "rounded-bl-md bg-white text-charcoal shadow-sm"}`}>
                {!m.mine && msgs[i - 1]?.name !== m.name && <p className="mb-0.5 text-xs font-semibold text-terracotta">{m.name}</p>}
                <p className="whitespace-pre-line break-words">{m.text}</p>
                <p className={`mt-0.5 text-right text-[10px] ${m.mine ? "text-[#f5f2ec]/60" : "text-cement"}`}>{time(m.createdAt)}</p>
              </div>
            </div>
          )
        )}
      </div>
      <form onSubmit={send} className="flex items-center gap-2 border-t border-charcoal/8 p-3">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Message the group" aria-label="Message" className="h-11 min-w-0 flex-1 rounded-full border border-cement-light bg-white px-4 text-[15px] text-charcoal outline-none focus:border-terracotta" />
        <button type="submit" disabled={sending || !text.trim()} aria-label="Send" className="grid size-11 shrink-0 place-items-center rounded-full bg-terracotta text-white transition hover:bg-terracotta-dark disabled:opacity-50">
          <ISend size={18} />
        </button>
      </form>
      {err && <p className="px-4 pb-2 text-xs text-terracotta-dark">{err}</p>}
    </div>
  );
}
