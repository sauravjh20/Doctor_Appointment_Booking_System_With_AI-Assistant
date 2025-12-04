// src/components/TriageQuestion.jsx
import React from 'react';

export function FieldError({ message }) {
  if (!message) return null;
  return <div className="text-sm text-red-600 mt-1">{message}</div>;
}

export default function TriageQuestion({ field, value, onChange, error }) {
  const common = 'border rounded-lg p-2 w-full';
  const label = field.label ?? field.name;

  if (field.type === 'textarea') {
    return (
      <div>
        <label className="block text-sm font-medium mb-1">{label}</label>
        <textarea
          className={`${common}`}
          rows={field.props?.rows ?? 3}
          placeholder={field.placeholder}
          value={value}
          onChange={(e) => onChange(field.name, e.target.value)}
        />
        <FieldError message={error} />
      </div>
    );
  }

  if (field.type === 'text') {
    return (
      <div>
        <label className="block text-sm font-medium mb-1">{label}</label>
        <input
          type="text"
          className={common}
          placeholder={field.placeholder}
          value={value}
          onChange={(e) => onChange(field.name, e.target.value)}
        />
        <FieldError message={error} />
      </div>
    );
  }

  if (field.type === 'number') {
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <label className="block text-sm font-medium mb-1">{label}</label>
          <input
            type="number"
            className={common}
            placeholder={field.placeholder}
            min={field.min}
            max={field.max}
            step={field.step ?? 'any'}
            value={value}
            onChange={(e) => onChange(field.name, e.target.value)}
          />
          <FieldError message={error} />
        </div>
        {field.suffix && <span className="opacity-70">{field.suffix}</span>}
      </div>
    );
  }

  if (field.type === 'range') {
    return (
      <div>
        <label className="block text-sm font-medium mb-1">{label}</label>
        <input
          type="range"
          min={field.min ?? 0}
          max={field.max ?? 10}
          value={value}
          onChange={(e) => onChange(field.name, e.target.value)}
          className="w-full"
        />
        <div className="text-xs opacity-70 mt-1">{value}</div>
        <FieldError message={error} />
      </div>
    );
  }

  if (field.type === 'select') {
    return (
      <div>
        <label className="block text-sm font-medium mb-1">{label}</label>
        <select
          className={common}
          value={value}
          onChange={(e) => onChange(field.name, e.target.value)}
        >
          {(field.options ?? []).map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <FieldError message={error} />
      </div>
    );
  }

  if (field.type === 'checkboxes') {
    const arr = Array.isArray(value) ? value : [];
    const toggle = (v) => {
      const next = arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
      onChange(field.name, next);
    };
    const grid = field.columns ? `grid grid-cols-${field.columns} gap-2` : 'grid grid-cols-2 gap-2';
    return (
      <div>
        <label className="block text-sm font-medium mb-1">{label}</label>
        <div className={grid}>
          {(field.options ?? []).map(opt => (
            <label key={opt.value} className="flex items-center gap-2">
              <input type="checkbox" checked={arr.includes(opt.value)} onChange={() => toggle(opt.value)} />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
        <FieldError message={error} />
      </div>
    );
  }

  return <div className="text-red-600 text-sm">Unsupported field type: {field.type}</div>;
}
