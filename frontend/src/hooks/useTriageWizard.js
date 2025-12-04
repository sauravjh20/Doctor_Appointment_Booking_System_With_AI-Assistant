// src/hooks/useTriageWizard.js
import { useEffect, useMemo, useReducer } from 'react';

const STORAGE_KEY = 'triage_wizard_v1';

function buildDefaults(steps) {
  const acc = {};
  for (const step of steps) {
    for (const f of step.fields) {
      if (f.defaultValue !== undefined) acc[f.name] = f.defaultValue;
      else if (f.type === 'checkboxes') acc[f.name] = [];
      else acc[f.name] = '';
    }
  }
  return acc;
}

function validateStep(step, values) {
  const errors = {};
  for (const f of step.fields) {
    const val = values[f.name];
    if (f.validate) {
      const res = f.validate(val);
      if (res !== true && res !== undefined) errors[f.name] = res;
    } else if (!f.optional) {
      if ((f.type === 'textarea' || f.type === 'text' || f.type === 'select') && !String(val).trim()) {
        errors[f.name] = 'This field is required.';
      }
      if (f.type === 'number' && (val === '' || val === null || isNaN(Number(val)))) {
        errors[f.name] = 'Enter a valid number.';
      }
    }
  }
  return errors;
}

function reducer(state, action) {
  switch (action.type) {
    case 'INIT':
      return { ...state, steps: action.steps, values: action.values };
    case 'SET_VALUE':
      return { ...state, values: { ...state.values, [action.name]: action.value } };
    case 'SET_STEP':
      return { ...state, stepIndex: action.index };
    case 'SET_ERRORS':
      return { ...state, errors: action.errors };
    default:
      return state;
  }
}

export function useTriageWizard(steps) {
  const [state, dispatch] = useReducer(reducer, {
    steps,
    stepIndex: 0,
    values: buildDefaults(steps),
    errors: {}
  });

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const merged = { ...buildDefaults(steps), ...parsed.values };
        dispatch({ type: 'INIT', steps, values: merged });
      } catch (_) {}
    } else {
      dispatch({ type: 'INIT', steps, values: buildDefaults(steps) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ values: state.values }));
  }, [state.values]);

  const current = state.steps[state.stepIndex];

  const next = () => {
    const errors = validateStep(current, state.values);
    dispatch({ type: 'SET_ERRORS', errors });
    if (Object.keys(errors).length === 0) {
      dispatch({ type: 'SET_STEP', index: Math.min(state.stepIndex + 1, state.steps.length - 1) });
    }
  };

  const back = () => {
    dispatch({ type: 'SET_STEP', index: Math.max(state.stepIndex - 1, 0) });
  };

  const setValue = (name, value) => dispatch({ type: 'SET_VALUE', name, value });

  const canSubmit = state.stepIndex === state.steps.length - 1;

  const progressPct = useMemo(() => {
    if (!state.steps.length) return 0;
    return Math.round(((state.stepIndex + 1) / state.steps.length) * 100);
  }, [state.stepIndex, state.steps.length]);

  return {
    steps: state.steps,
    stepIndex: state.stepIndex,
    current,
    values: state.values,
    errors: state.errors,
    setValue,
    next,
    back,
    canSubmit,
    progressPct,
    reset: () => {
      const defaults = buildDefaults(steps);
      dispatch({ type: 'INIT', steps, values: defaults });
      dispatch({ type: 'SET_STEP', index: 0 });
    }
  };
}
