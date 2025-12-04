// HMS-full-stack/frontend/src/pages/AIChat.jsx
import React, { useState, useContext, useRef, useEffect } from 'react';
import axios from 'axios';
import { AppContext } from '../context/AppContext';

export default function AIChat() {
  const { backendUrl } = useContext(AppContext);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi! I’m OfficeBuddy. Ask me office‑related questions (HR, IT, facilities, meetings, onboarding, etc.).' }
  ]);
  const [input, setInput] = useState('How do I book a meeting room?');
  const [loading, setLoading] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [messages, loading]);

  async function send(e) {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const userMsg = { role: 'user', content: input.trim() };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const history = messages.map(({ role, content }) => ({ role, content }));
      const { data } = await axios.post(`${backendUrl}/api/ai/chat`, {
        message: userMsg.content,
        department: 'general',
        history,
      });
      if (data?.success) {
        setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
      } else {
        setMessages((m) => [...m, { role: 'assistant', content: data?.message || 'Sorry, something went wrong.' }]);
      }
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', content: 'Network error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-semibold mb-2">Office Chat</h1>
      <p className="text-sm opacity-80 mb-4">For emergencies or non‑office topics, I’ll redirect you to the right place.</p>

      <div ref={boxRef} className="border rounded p-3 h-[60vh] overflow-y-auto bg-white">
        {messages.map((m, i) => (
          <div key={i} className={`my-2 ${m.role === 'user' ? 'text-right' : 'text-left'}`}>
            <div className={`inline-block px-3 py-2 rounded-lg ${m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && <div className="text-sm opacity-70">Thinking…</div>}
      </div>

      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          className="border rounded p-2 flex-1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your office question…"
        />
        <button className="bg-blue-600 text-white px-4 py-2 rounded" disabled={loading}>
          Send
        </button>
      </form>

      <p className="text-xs opacity-70 mt-2">Tip: Try “What’s the leave policy?” or “How do I get VPN access?”</p>
    </div>
  );
}
