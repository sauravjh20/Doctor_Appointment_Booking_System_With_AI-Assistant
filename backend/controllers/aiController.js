// HMS-full-stack/backend/controllers/aiController.js
// AI Triage (rule-based + structured) and Office Chat via OpenAI

import dotenv from 'dotenv';
import OpenAI from 'openai';
dotenv.config();

/**
 * Scoring helpers
 */
const scoreMatch = (text, keywords) => {
  const t = ` ${String(text || '').toLowerCase()} `;
  let s = 0;
  for (const k of keywords) {
    const kw = k.toLowerCase();
    if (t.includes(` ${kw} `) || t.includes(`${kw},`) || t.includes(`${kw}.`) || t.includes(`${kw}!`)) s += 1;
  }
  return s / Math.max(1, keywords.length);
};

const anyTrue = (arr) => arr && arr.some(Boolean);

/**
 * Canonical condition library (expandable)
 */
const CONDITIONS = [
  {
    name: 'Common Cold',
    keywords: ['cough', 'sneeze', 'runny nose', 'stuffy nose', 'sore throat', 'congestion'],
    advice: 'Fluids, rest, saline spray, and optional OTC decongestant. See a clinician if symptoms persist beyond 10 days or severe ear/sinus pain develops.',
    urgency: 'low'
  },
  {
    name: 'Flu (Influenza)',
    keywords: ['fever', 'chills', 'body aches', 'fatigue', 'dry cough', 'sore throat', 'headache'],
    advice: 'Hydration and rest. Antivirals may help if started within 48 hours of onset—consider same‑day assessment if high‑risk.',
    urgency: 'medium'
  },
  {
    name: 'COVID‑19 (possible)',
    keywords: ['fever', 'cough', 'loss of taste', 'loss of smell', 'shortness of breath', 'sore throat', 'fatigue'],
    advice: 'Test if available, isolate if positive, and monitor breathing. Seek urgent care for worsening shortness of breath or oxygen saturation < 92%.',
    urgency: 'medium'
  },
  {
    name: 'Migraine',
    keywords: ['throbbing headache', 'light sensitivity', 'nausea', 'aura'],
    advice: 'Rest in a dark room, hydration, and analgesics. Consider triptan if previously prescribed. Seek care for sudden “worst headache” or neuro deficits.',
    urgency: 'low'
  },
  {
    name: 'Strep Throat (possible)',
    keywords: ['severe sore throat', 'painful swallowing', 'fever', 'swollen glands', 'no cough'],
    advice: 'Consider rapid strep test at a clinic; antibiotics if positive.',
    urgency: 'medium'
  },
  {
    name: 'Acute Gastroenteritis',
    keywords: ['nausea', 'vomiting', 'diarrhea', 'stomach cramps'],
    advice: 'Small sips of oral rehydration. Seek care for blood in stool, dehydration, or symptoms > 3 days.',
    urgency: 'low'
  },
  {
    name: 'Urinary Tract Infection',
    keywords: ['burning urination', 'frequent urination', 'urgency', 'cloudy urine', 'pelvic pain'],
    advice: 'Increase fluids; consider clinic visit for testing and antibiotics. Seek urgent care if fever, flank pain, or pregnancy.',
    urgency: 'medium'
  },
  {
    name: 'Allergic Rhinitis',
    keywords: ['sneezing', 'itchy eyes', 'watery eyes', 'runny nose', 'seasonal'],
    advice: 'Oral antihistamine and intranasal steroid may help. Avoid triggers when possible.',
    urgency: 'low'
  }
];

/**
 * Red flags & disposition rules
 */
const RED_FLAGS = [
  { key: 'chest_pain', label: 'Chest pain', disposition: 'emergency' },
  { key: 'severe_short_breath', label: 'Severe shortness of breath', disposition: 'emergency' },
  { key: 'focal_neuro', label: 'Weakness, confusion, trouble speaking, or one-sided numbness', disposition: 'emergency' },
  { key: 'worst_headache', label: 'Sudden worst headache of life', disposition: 'emergency' },
  { key: 'stiff_neck_fever', label: 'Stiff neck with fever', disposition: 'emergency' },
  { key: 'rectal_bleeding', label: 'Black or bloody stools', disposition: 'emergency' },
  { key: 'dehydration', label: 'Signs of dehydration (very dry mouth, no urination > 8h, dizziness)', disposition: 'urgent' },
  { key: 'fever_high', label: 'Fever ≥ 103°F (39.4°C)', disposition: 'urgent' },
  { key: 'persistent_fever', label: 'Fever > 3 days', disposition: 'urgent' },
  { key: 'pregnant_with_symptoms', label: 'Pregnant with concerning symptoms', disposition: 'urgent' },
  { key: 'immunocompromised', label: 'Immunocompromised', disposition: 'urgent' },
];

const deriveDisposition = ({ red_flags = [], age_group, severity = 0, duration_days = 0, temp_f }) => {
  let highest = 'routine'; // routine < urgent < emergency

  const bump = (level) => {
    const rank = { routine: 0, urgent: 1, emergency: 2 };
    if (rank[level] > rank[highest]) highest = level;
  };

  // Red flag driven
  for (const rf of red_flags) {
    const def = RED_FLAGS.find(r => r.key === rf);
    if (def) bump(def.disposition);
  }

  // Temperature-based
  if (typeof temp_f === 'number' && temp_f >= 103) bump('urgent');

  // Duration & severity heuristics
  if (duration_days >= 3 && severity >= 7) bump('urgent');
  if (severity >= 9) bump('urgent');

  // High-risk groups
  if (age_group === 'elderly' || age_group === 'infant') bump('urgent');

  return highest;
};

/**
 * TRIAGE endpoint: accepts either free text (symptomsText) or structured answers
 * Returns: { disposition, red_flags[], matches[], education, followup_questions[] }
 */
export const triage = async (req, res) => {
  try {
    const { symptomsText, answers } = req.body || {};

    // Collect features
    const text = (symptomsText || '').trim();
    const a = answers || {};
    const severity = Number(a.severity ?? 0);
    const duration_days = Number(a.duration_days ?? 0);
    const temp_f = a.temp_f != null ? Number(a.temp_f) : undefined;
    const age_group = a.age_group || 'adult';
    const flags = Array.isArray(a.red_flags) ? a.red_flags : [];

    // Match conditions by keywords using either text or selected symptoms
    const symptomTextFromAnswers = Array.isArray(a.symptoms) ? a.symptoms.join(', ') : '';
    const corpus = [text, symptomTextFromAnswers].filter(Boolean).join('. ');

    const matches = CONDITIONS
      .map(c => ({
        name: c.name,
        score: scoreMatch(corpus, c.keywords),
        advice: c.advice,
        urgency: c.urgency
      }))
      .filter(m => m.score > 0.2)           // threshold
      .sort((x, y) => y.score - x.score)    // best first
      .slice(0, 5);

    // Determine red flags present (from answers + auto based on text patterns)
    const auto_flags = [];
    const lower = corpus.toLowerCase();
    if (/\bchest pain\b/.test(lower)) auto_flags.push('chest_pain');
    if (/\bshortness of breath|difficulty breathing\b/.test(lower)) auto_flags.push('severe_short_breath');
    if (/\bworse headache|worst headache\b/.test(lower)) auto_flags.push('worst_headache');
    if (/\bstiff neck\b/.test(lower) && /fever/.test(lower)) auto_flags.push('stiff_neck_fever');
    if (/\bblack stools|blood in stool|bloody stool\b/.test(lower)) auto_flags.push('rectal_bleeding');

    const merged_flags = Array.from(new Set([...(flags || []), ...auto_flags]));
    const disposition = deriveDisposition({ red_flags: merged_flags, age_group, severity, duration_days, temp_f });

    // Education text
    const education = `This tool gives general guidance based on your inputs. It does not diagnose conditions and is not a substitute for a clinician. If symptoms worsen, seek care.`;

    // Dynamic follow-up questions
    const followup = [];
    if (!temp_f && lower.includes('fever')) followup.push('Do you have a thermometer reading (°F)?');
    if (duration_days < 1) followup.push('When did the symptoms start (in days)?');
    if (severity < 5) followup.push('On a 0–10 scale, how severe is it now?');

    return res.json({
      success: true,
      disposition,
      red_flags: merged_flags.map(k => RED_FLAGS.find(r => r.key === k)?.label || k),
      matches,
      education,
      followup_questions: followup
    });
  } catch (err) {
    console.error('Triage failed', err);
    return res.status(500).json({ success: false, message: 'Triage failed.' });
  }
};

/**
 * Office-only chat using OpenAI (kept compatible with existing frontend)
 */
export const chat = async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(401).json({ success: false, message: 'Server missing OpenAI API key.' });

    const { message } = req.body || {};
    const client = new OpenAI({ apiKey });

    const system = `You are a clinic assistant. Provide concise, safe, and friendly replies. 
Avoid diagnosis; give general guidance and encourage appropriate care. When red flags arise, advise urgent evaluation.`;

    const resp = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.4,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: String(message || '') }
      ]
    });

    const reply = resp.choices?.[0]?.message?.content || 'Sorry, I could not generate a reply.';
    return res.json({ success: true, source: 'openai', reply });
  } catch (err) {
    console.error('AI chat failed', err);
    const msg = (err?.status === 401 || err?.status === 403)
      ? 'Server is missing or has an invalid OpenAI API key.'
      : 'Chat failed. Please try again.';
    return res.status(500).json({ success: false, message: msg });
  }
};
/**
 * Optional triage config endpoint
 * Returns the same schema shape used by the frontend (steps -> fields).
 * You can customize server-side and roll out without redeploying frontend.
 */
export const triageConfig = async (req, res) => {
  try {
    const steps = [
      {
        id: 'chief',
        title: 'Chief concern',
        subtitle: 'Describe what’s bothering you in your own words.',
        fields: [{
          type: 'textarea', name: 'symptomsText', label: 'Your description',
          placeholder: 'e.g., I have fever, body aches, and a dry cough since 2 days.',
          defaultValue: 'I have fever, body aches, and a dry cough since 2 days.',
          props: { rows: 4 }
        }]
      },
      {
        id: 'timing',
        title: 'When did this start?',
        subtitle: 'Approximate is fine.',
        fields: [{
          type: 'number', name: 'duration_days', label: 'Days since onset', min: 0, step: 1, defaultValue: 2
        }]
      },
      {
        id: 'severity-temp',
        title: 'How bad is it now?',
        subtitle: '0 = no problem, 10 = worst imaginable',
        fields: [
          { type: 'range', name: 'severity', label: 'Current severity', min: 0, max: 10, defaultValue: 6 },
          { type: 'number', name: 'temp_f', label: 'Temperature (°F, optional)', placeholder: 'e.g. 101.5', optional: true }
        ]
      },
      {
        id: 'symptoms',
        title: 'Any of these symptoms?',
        subtitle: 'Select all that apply.',
        fields: [
          { type: 'checkboxes', name: 'symptoms', label: 'Symptoms', options: [
            'fever','chills','dry cough','productive cough','sore throat','runny nose','stuffy nose','headache',
            'nausea','vomiting','diarrhea','abdominal pain','rash','burning urination','frequent urination','urgency',
            'fatigue','body aches','loss of taste','loss of smell','shortness of breath','chest pain'
          ].map(s => ({ value: s, label: s })), defaultValue: [] },
          { type: 'select', name: 'age_group', label: 'Age group', options: [
            { value:'infant', label:'Infant < 5' },
            { value:'child', label:'Child 5–17' },
            { value:'adult', label:'Adult 18–64' },
            { value:'elderly', label:'65+' }
          ], defaultValue: 'adult' }
        ]
      },
      {
        id: 'redflags',
        title: 'Any of these red flags?',
        subtitle: 'If yes, select them. When in doubt, leave unchecked.',
        fields: [{
          type: 'checkboxes', name: 'red_flags', label: 'Red flags', options: [
            ['chest_pain','Chest pain'],
            ['severe_short_breath','Severe shortness of breath'],
            ['focal_neuro','Weakness/confusion/trouble speaking/one-sided numbness'],
            ['worst_headache','Sudden “worst headache” of life'],
            ['stiff_neck_fever','Stiff neck with fever'],
            ['rectal_bleeding','Black or bloody stools'],
            ['dehydration','Very dry mouth, no urination > 8h, dizziness'],
            ['fever_high','Fever ≥ 103°F (39.4°C)'],
            ['persistent_fever','Fever > 3 days'],
            ['pregnant_with_symptoms','Pregnant with concerning symptoms'],
            ['immunocompromised','Immunocompromised']
          ].map(([value,label]) => ({ value, label })), defaultValue: [] }]
      }
    ];
    return res.json({ success: true, steps });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Failed to load config' });
  }
};

// --- Dynamic LLM-powered triage (keeps rule-based safety) ---
export const triageGpt = async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(401).json({ success: false, message: 'Server missing OPENAI_API_KEY.' });
    }
    const client = new OpenAI({ apiKey });

    const { symptomsText = '', answers = {} } = req.body || {};

    // Normalize structured hints
    const severity = Number(answers.severity ?? 0);
    const duration_days = Number(answers.duration_days ?? 0);
    const temp_f = answers.temp_f != null ? Number(answers.temp_f) : undefined;
    const age_group = answers.age_group || 'adult';
    const red_flags = Array.isArray(answers.red_flags) ? answers.red_flags : [];
    const symptoms = Array.isArray(answers.symptoms) ? answers.symptoms : [];

    // Build corpus for rule-based pass (safety first)
    const symptomTextFromAnswers = symptoms.join(', ');
    const corpus = [symptomsText.trim(), symptomTextFromAnswers].filter(Boolean).join('. ').toLowerCase();

    const auto_flags = [];
    if (/\bchest pain\b/.test(corpus)) auto_flags.push('chest_pain');
    if (/\bshortness of breath|difficulty breathing\b/.test(corpus)) auto_flags.push('severe_short_breath');
    if (/\bworse headache|worst headache\b/.test(corpus)) auto_flags.push('worst_headache');
    if (/\bstiff neck\b/.test(corpus) && /fever/.test(corpus)) auto_flags.push('stiff_neck_fever');
    if (/\bblack stools|blood in stool|bloody stool\b/.test(corpus)) auto_flags.push('rectal_bleeding');

    const merged_flags = Array.from(new Set([...(red_flags || []), ...auto_flags]));

    // Reuse your disposition logic
    const disposition = deriveDisposition({ red_flags: merged_flags, age_group, severity, duration_days, temp_f });

    // Ask OpenAI to produce structured JSON (not a diagnosis)
    const system = [
      'You are a careful clinical assistant.',
      'Return JSON ONLY. No extra text.',
      'Provide general, safe guidance (not a diagnosis).',
      'If disposition is emergency, start advice with immediate actions.',
    ].join(' ');

    const user = {
      symptomsText,
      hints: {
        severity,
        duration_days,
        temp_f,
        age_group,
        symptoms,
        red_flags: merged_flags,
        disposition_rule_based: disposition
      }
    };

    const schemaHint = `Respond as a JSON object with:
{
  "disposition": "emergency" | "urgent" | "routine",
  "summary": "1-3 sentences plain-English recap of the user’s situation (no diagnosis).",
  "care_advice": ["short actionable step", "..."],      // 3-8 items
  "watch_out": ["short red-flag warning", "..."],       // 2-6 items
  "possible_causes": [
    {"name":"...","why":"short reasoning","typical_urgency":"low|medium|high"},
    ...
  ],
  "education": "1 short paragraph reminding this is not medical advice."
}

Rules:
- Disposition must be at least as urgent as disposition_rule_based when provided.
- Never give medication dosages; say "per label" for OTC.
- Keep every string concise; avoid emojis & markdown.`;

    const resp = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: JSON.stringify(user) },
        { role: 'user', content: schemaHint }
      ]
    });

    let payload;
    try {
      payload = JSON.parse(resp.choices?.[0]?.message?.content || '{}');
    } catch {
      payload = {};
    }

    // Final safety: never downgrade below rule-based
    const rank = { routine: 0, urgent: 1, emergency: 2 };
    const llmDisp = payload.disposition || 'routine';
    const finalDisp = rank[llmDisp] >= rank[disposition] ? llmDisp : disposition;

    return res.json({
      success: true,
      disposition: finalDisp,
      summary: payload.summary || symptomsText,
      care_advice: Array.isArray(payload.care_advice) ? payload.care_advice : [],
      watch_out: Array.isArray(payload.watch_out) ? payload.watch_out : [],
      possible_causes: Array.isArray(payload.possible_causes) ? payload.possible_causes : [],
      education: payload.education || 'This is general guidance and not medical advice.'
    });
  } catch (err) {
    console.error('triageGpt failed', err);
    return res.status(500).json({ success: false, message: 'LLM triage failed.' });
  }
};
