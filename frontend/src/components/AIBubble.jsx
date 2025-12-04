import React, { useState, useContext, useEffect, useRef } from 'react';
import axios from 'axios';
import { AppContext } from '../context/AppContext';

const AIChatPanel = () => {
  const SPECIALTIES = [
  {
    name: "General Physician",
    keywords: ["cold", "fever", "flu", "infection", "body ache", "headache", "cough", "pain", "general", "weakness"],
    icon: "🩺"
  },
  {
    name: "Gynecologist",
    keywords: ["pregnancy", "period", "menstrual", "fertility", "gyne", "woman", "contraceptive"],
    icon: "🤰"
  },
  {
    name: "Dermatologist",
    keywords: ["skin", "rash", "allergy", "acne", "hair", "dandruff", "eczema"],
    icon: "🧴"
  },
  {
    name: "Pediatrician",
    keywords: ["child", "baby", "infant", "pediatric", "kids", "newborn"],
    icon: "👶"
  },
  {
    name: "Neurologist",
    keywords: ["brain", "migraine", "seizure", "stroke", "nerves", "paralysis"],
    icon: "🧠"
  },
  {
    name: "Gastroenterologist",
    keywords: ["stomach", "abdomen", "gas", "digestion", "vomit", "liver", "ulcer"],
    icon: "🩻"
  }
];

// helper to detect which specialties match user input
const detectSpecialty = (text) => {
  const lower = text.toLowerCase();
  return SPECIALTIES.filter(s =>
    s.keywords.some(k => lower.includes(k))
  );
};

  const { backendUrl } = useContext(AppContext);
  const [messages, setMessages] = useState([{ role:'assistant', content:'Hi! I can help with quick guidance and app FAQs. How can I help today?' }]);
  const [input, setInput] = useState('');
  const boxRef = useRef(null);
  useEffect(()=>{ if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight; }, [messages]);
  const send = async (e) => {
  e.preventDefault();
  const text = input.trim();
  if (!text) return;
  setMessages(prev => [...prev, { role: 'user', content: text }]);
  setInput('');

  try {
    const { data } = await axios.post(backendUrl + '/api/ai/chat', { message: text });
    if (data.success) {
      let newMsgs = [{ role: 'assistant', content: data.reply }];

      // detect specialties dynamically
      const matches = detectSpecialty(text);
      if (matches.length) {
        const specialtyList = matches
          .map(s => `${s.icon} ${s.name}`)
          .join('  •  ');
        newMsgs.push({
          role: 'assistant',
          content: `Based on your message, you may want to consult a specialist in: ${specialtyList}`
        });
      }

      setMessages(prev => [...prev, ...newMsgs]);
    } else {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I had trouble responding.' }]);
    }
  } catch (err) {
    setMessages(prev => [...prev, { role: 'assistant', content: 'Network error.' }]);
  }
};

  return (
    <div className="flex flex-col h-full">
      <div ref={boxRef} className="border rounded p-3 overflow-auto flex-1 flex flex-col gap-3 bg-white">
        {messages.map((m, i)=>(
          <div key={i} className={m.role==='assistant' ? 'self-start bg-gray-100 p-2 rounded' : 'self-end bg-blue-600 text-white p-2 rounded'}>
            {m.content}
          </div>
        ))}
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <input className="border rounded p-2 flex-1" value={input} onChange={e=>setInput(e.target.value)} placeholder="Type your message..." />
        <button className="bg-blue-600 text-white px-4 py-2 rounded">Send</button>
      </form>
      <p className="text-[10px] opacity-70 mt-2">For medical emergencies, call local emergency services.</p>
    </div>
  )
};

// Dynamic LLM triage (no follow-ups, real-time from OpenAI via /triage/gpt)
// Dynamic LLM triage (no follow-ups) with GREEN/YELLOW/RED + LOW/MEDIUM/HIGH urgency
const AITriagePanel = () => {
  const { backendUrl } = useContext(AppContext);
  const [text, setText] = useState('Fever 101.4°F, sore throat and dry cough for 2 days, body aches');
  const [resx, setResx] = useState(null);
  const [loading, setLoading] = useState(false);

  // --- URGENCY helpers ---
  const normalizeUrgency = (u) => {
    const v = String(u || '').toLowerCase();
    if (['emergency', 'high', 'severe', 'critical'].includes(v)) return 'high';
    if (['urgent', 'medium', 'moderate'].includes(v)) return 'medium';
    return 'low'; // routine/low/none
  };
  const UrgencyBadge = ({ level }) => {
    const lvl = normalizeUrgency(level);
    const map = {
      low:    { cls: 'bg-green-100 text-green-800',  label: 'Low' },
      medium: { cls: 'bg-yellow-100 text-yellow-800', label: 'Medium' },
      high:   { cls: 'bg-red-100 text-red-800',       label: 'High' },
    };
    return (
      <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${map[lvl].cls}`}>
        {map[lvl].label}
      </span>
    );
  };

  // parse hints from text to boost accuracy (optional)
  const buildHints = (t) => {
    const s = { age_group: 'adult', symptoms: [], red_flags: [] };
    const str = String(t || '');

    const temp = str.match(/(\d+(?:\.\d+)?)\s*°?\s*f\b/i);
    if (temp) s.temp_f = Number(temp[1]);

    const days = str.match(/(\d+)\s*(day|days)\b/i);
    if (days) s.duration_days = Number(days[1]);

    const sev = str.match(/\b([0-9]|10)(?:\s*\/\s*10)?\b(?!\s*°)/);
    if (sev) s.severity = Number(sev[1]);

    if (/\bchest pain\b/i.test(str)) s.red_flags.push('chest_pain');
    if (/\bshortness of breath|difficulty breathing\b/i.test(str)) s.red_flags.push('severe_short_breath');

    return s;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    try {
      const { data } = await axios.post(`${backendUrl}/api/ai/triage/gpt`, {
        symptomsText: text.trim(),
        answers: buildHints(text)
      });
      setResx(data?.success ? data : null);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => { setText(''); setResx(null); };

  return (
    <div className="flex flex-col h-full">
      <form onSubmit={submit} className="space-y-3">
        <textarea
          className="w-full border rounded p-3 min-h-[90px]"
          value={text}
          onChange={(e)=>setText(e.target.value)}
          placeholder="Describe what's going on (e.g., 'fever 101.5°F, body aches 2 days, dry cough')"
        />
        <div className="flex gap-2">
          <button disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded">
            {loading ? 'Analyzing…' : (resx ? 'Re-analyze' : 'Analyze')}
          </button>
          <button type="button" onClick={reset} className="border px-3 py-2 rounded">Reset</button>
        </div>
      </form>

      {resx && (
  <div className="mt-3 space-y-3 overflow-auto">
    {/* --- Urgency section commented out ---
    <div className="p-2 border rounded">
      <p className="font-medium mb-1">Urgency</p>
      <UrgencyBadge level={resx.disposition || 'low'} />
      <UrgencyBadge level={resx.disposition || 'medium'} />
      <UrgencyBadge level={resx.disposition || 'high'} />
    </div>
    --- end Urgency section --- */}

    {/* Summary / Description */}
    <div className="p-2 border rounded">
      <p className="font-medium mb-1">Summary</p>
      <p className="text-sm whitespace-pre-wrap">{resx.summary || text}</p>
      {resx.education && <p className="text-xs opacity-70 mt-2">{resx.education}</p>}
    </div>

    {/* How to care now */}
    <div className="p-2 border rounded">
      <p className="font-medium mb-2">How to care for it now</p>
      <ul className="list-disc pl-5 text-sm">
        {(resx.care_advice || []).map((line, i) => <li key={i}>{line}</li>)}
      </ul>
    </div>

    {/* Watch-outs */}
    {!!(resx.watch_out || []).length && (
      <div className="p-2 border rounded">
        <p className="font-medium mb-2">Watch out for</p>
        <ul className="list-disc pl-5 text-sm">
          {(resx.watch_out || []).map((line, i) => <li key={i}>{line}</li>)}
        </ul>
      </div>
    )}

    {/* Possible causes */}
    {!!(resx.possible_causes || []).length && (
      <div className="p-2 border rounded">
        <p className="font-medium mb-2">What it might be (not a diagnosis)</p>
        <div className="grid gap-2">
          {resx.possible_causes.map((c, i) => (
            <div key={i} className="p-2 border rounded">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{c.name}</p>
                {/* typical_urgency may be 'low|medium|high' or 'routine|urgent|emergency' */}
                <UrgencyBadge level={c.typical_urgency} />
              </div>
              <p className="mt-1 text-sm">{c.why}</p>
            </div>
          ))}
        </div>
      </div>
    )}

    <p className="text-[10px] opacity-70">
      Disclaimer: Educational guidance only. Not a substitute for professional medical advice. In an emergency, call local emergency services.
    </p>
  </div>
)}

    </div>
  );
};


const AIBubble = () => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('chat'); // 'chat' | 'triage'
  return (
    <>
      {/* Floating Button */}
      <button
        onClick={()=> setOpen(true)}
        className="fixed bottom-5 right-5 z-50 bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-full shadow-xl"
        aria-label="Open AI Assistant"
      >
        AI Assistant
      </button>

      {/* Popup Panel */}
      {open && (
        <div className="fixed bottom-20 right-5 z-50 w-[360px] max-w-[92vw] h-[520px] bg-white border shadow-2xl rounded-xl flex flex-col">
          <div className="flex items-center justify-between p-3 border-b">
            <div className="flex gap-2 items-center">
              <button onClick={()=>setTab('chat')} className={tab==='chat' ? 'px-3 py-1 rounded-full bg-blue-600 text-white text-sm' : 'px-3 py-1 rounded-full bg-gray-100 text-sm'}>AI Chat</button>
              <button onClick={()=>setTab('triage')} className={tab==='triage' ? 'px-3 py-1 rounded-full bg-blue-600 text-white text-sm' : 'px-3 py-1 rounded-full bg-gray-100 text-sm'}>AI Triage</button>
            </div>
            <button onClick={()=> setOpen(false)} className="text-gray-600 hover:text-black text-xl leading-none" aria-label="Close">×</button>
          </div>
          <div className="p-3 flex-1 overflow-hidden">
            {tab === 'chat' ? <AIChatPanel/> : <AITriagePanel/>}
          </div>
        </div>
      )}
    </>
  );
};

export default AIBubble;
