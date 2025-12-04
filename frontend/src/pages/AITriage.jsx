// src/pages/AITriage.jsx
import React, { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { AppContext } from '../context/AppContext';
import { toast } from 'react-toastify';
import { triageSteps as localSteps } from '../lib/triageConfig';
import { useTriageWizard } from '../hooks/useTriageWizard';
import TriageQuestion from '../components/TriageQuestion';

const Badge = ({ children, tone='default' }) => {
  const toneMap = {
    default: 'bg-slate-100 text-slate-800',
    success: 'bg-green-100 text-green-800',
    warn: 'bg-yellow-100 text-yellow-800',
    danger: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800',
  };
  return <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${toneMap[tone]}`}>{children}</span>;
};

const StepHeader = ({ title, subtitle }) => (
  <div className="mb-3">
    <h2 className="text-xl font-semibold">{title}</h2>
    {subtitle && <p className="text-sm opacity-80">{subtitle}</p>}
  </div>
);

const AITriage = () => {
  const { backendUrl } = useContext(AppContext);

  // Optional: try to pull a dynamic config; fall back to local schema
  const [steps, setSteps] = useState(localSteps);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await axios.get(`${backendUrl}/api/ai/triage/config`).catch(() => ({ data: null }));
        if (!cancelled && data?.steps?.length) setSteps(data.steps);
      } catch (_) {/* noop */}
    })();
    return () => { cancelled = true; };
  }, [backendUrl]);

  const {
    current,
    values,
    errors,
    setValue,
    next,
    back,
    canSubmit,
    stepIndex,
    steps: activeSteps,
    progressPct,
    reset
  } = useTriageWizard(steps);

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async () => {
    try {
      setSubmitting(true);
      const payload = {
        symptomsText: values.symptomsText,
        answers: {
          duration_days: Number(values.duration_days || 0),
          severity: Number(values.severity || 0),
          temp_f: values.temp_f === '' ? undefined : Number(values.temp_f),
          age_group: values.age_group || 'adult',
          symptoms: values.symptoms || [],
          red_flags: values.red_flags || []
        }
      };
      const { data } = await axios.post(`${backendUrl}/api/ai/triage`, payload);
      if (!data?.success) throw new Error(data?.message || 'Triage failed');
      setResult(data);
    } catch (err) {
      toast.error(err?.message || 'Failed to triage.');
    } finally {
      setSubmitting(false);
    }
  };

  const restart = () => {
    setResult(null);
    reset();
  };

  if (result) {
    return (
      <div className="max-w-2xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-2">AI Triage</h1>
        <div className="mb-4">
          <span className="mr-2">Disposition:</span>
          {result.disposition === 'emergency' && <Badge tone="danger">Emergency — seek immediate care</Badge>}
          {result.disposition === 'urgent' && <Badge tone="warn">Same-day/urgent evaluation advised</Badge>}
          {result.disposition === 'routine' && <Badge tone="success">Routine — self care & routine clinic</Badge>}
        </div>

        {result.red_flags?.length > 0 && (
          <div className="mb-4">
            <p className="font-medium mb-1">Red flags noted</p>
            <ul className="list-disc pl-5">
              {result.red_flags.map((rf, idx) => <li key={idx}>{rf}</li>)}
            </ul>
          </div>
        )}

        {Array.isArray(result.matches) && result.matches.length > 0 && (
          <div className="mb-4">
            <p className="font-medium mb-2">Possible causes (not a diagnosis)</p>
            <div className="space-y-3">
              {result.matches.map((m, idx) => (
                <div key={idx} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">{m.name}</h3>
                    <Badge tone="info">Match {(m.score * 100).toFixed(0)}%</Badge>
                  </div>
                  <p className="mt-2 text-sm">{m.advice}</p>
                  <p className="mt-1 text-xs opacity-70">Typical urgency: {m.urgency}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {Array.isArray(result.followup_questions) && result.followup_questions.length > 0 && (
          <div className="mb-4">
            <p className="font-medium mb-1">Follow-up questions</p>
            <ul className="list-disc pl-5 text-sm">
              {result.followup_questions.map((q, idx) => <li key={idx}>{q}</li>)}
            </ul>
          </div>
        )}

        <div className="text-xs opacity-70 mb-4">
          Disclaimer: Educational guidance only, not medical advice. In an emergency, call local emergency services.
        </div>

        <button className="px-4 py-2 rounded-lg border" onClick={restart}>Start over</button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-2">AI Triage</h1>
      <div className="w-full bg-slate-100 rounded-full h-2 mb-4">
        <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="space-y-4">
        <StepHeader title={current.title} subtitle={current.subtitle} />

        {current.fields.map((f) => (
          <TriageQuestion
            key={f.name}
            field={f}
            value={values[f.name]}
            error={errors[f.name]}
            onChange={setValue}
          />
        ))}

        <div className="flex justify-between">
          <button
            className="px-4 py-2 rounded-lg border"
            onClick={back}
            disabled={stepIndex === 0}
          >
            Back
          </button>

          {canSubmit ? (
            <button
              className="px-4 py-2 rounded-lg border"
              onClick={submit}
              disabled={submitting}
            >
              {submitting ? 'Assessing...' : 'Get guidance'}
            </button>
          ) : (
            <button className="px-4 py-2 rounded-lg border" onClick={next}>
              Next
            </button>
          )}
        </div>

        <div className="text-xs opacity-70">
          Answer a few quick questions and get safe, general guidance. Not a diagnosis.
        </div>
      </div>
    </div>
  );
};

export default AITriage;
