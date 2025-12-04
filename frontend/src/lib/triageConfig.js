// src/lib/triageConfig.js
export const defaultSymptoms = [
  'fever','chills','dry cough','productive cough','sore throat','runny nose','stuffy nose',
  'headache','nausea','vomiting','diarrhea','abdominal pain','rash','burning urination',
  'frequent urination','urgency','fatigue','body aches','loss of taste','loss of smell',
  'shortness of breath','chest pain'
];

export const defaultRedFlags = [
  { key: 'chest_pain', label: 'Chest pain' },
  { key: 'severe_short_breath', label: 'Severe shortness of breath' },
  { key: 'focal_neuro', label: 'Weakness/confusion/trouble speaking/one-sided numbness' },
  { key: 'worst_headache', label: 'Sudden “worst headache” of life' },
  { key: 'stiff_neck_fever', label: 'Stiff neck with fever' },
  { key: 'rectal_bleeding', label: 'Black or bloody stools' },
  { key: 'dehydration', label: 'Very dry mouth, no urination > 8h, dizziness' },
  { key: 'fever_high', label: 'Fever ≥ 103°F (39.4°C)' },
  { key: 'persistent_fever', label: 'Fever > 3 days' },
  { key: 'pregnant_with_symptoms', label: 'Pregnant with concerning symptoms' },
  { key: 'immunocompromised', label: 'Immunocompromised' },
];

export const defaultAgeGroups = [
  { value: 'infant', label: 'Infant < 5' },
  { value: 'child', label: 'Child 5–17' },
  { value: 'adult', label: 'Adult 18–64' },
  { value: 'elderly', label: '65+' },
];

export const triageSteps = [
  {
    id: 'chief',
    title: 'Chief concern',
    subtitle: 'Describe what’s bothering you in your own words.',
    fields: [
      {
        type: 'textarea',
        name: 'symptomsText',
        label: 'Your description',
        placeholder: 'e.g., I have fever, body aches, and a dry cough since 2 days.',
        validate: (v) => (v && v.trim().length >= 10) || 'Please add a bit more detail (≥ 10 characters).',
        defaultValue: 'I have fever, body aches, and a dry cough since 2 days.',
        props: { rows: 4 }
      }
    ]
  },
  {
    id: 'timing',
    title: 'When did this start?',
    subtitle: 'Approximate is fine.',
    fields: [
      {
        type: 'number',
        name: 'duration_days',
        label: 'Days since onset',
        min: 0,
        step: 1,
        defaultValue: 2,
        validate: (n) => (Number.isFinite(Number(n)) && Number(n) >= 0) || 'Enter a non-negative number.'
      }
    ]
  },
  {
    id: 'severity-temp',
    title: 'How bad is it now?',
    subtitle: '0 = no problem, 10 = worst imaginable',
    fields: [
      {
        type: 'range',
        name: 'severity',
        label: 'Current severity',
        min: 0,
        max: 10,
        defaultValue: 6,
      },
      {
        type: 'number',
        name: 'temp_f',
        label: 'Temperature (°F, optional)',
        placeholder: 'e.g. 101.5',
        optional: true,
        validate: (n) => (n === '' || Number.isFinite(Number(n))) || 'Enter a number like 101.5 or leave blank.'
      }
    ]
  },
  {
    id: 'symptoms',
    title: 'Any of these symptoms?',
    subtitle: 'Select all that apply.',
    fields: [
      {
        type: 'checkboxes',
        name: 'symptoms',
        label: 'Symptoms',
        options: defaultSymptoms.map((s) => ({ value: s, label: s })),
        defaultValue: []
      },
      {
        type: 'select',
        name: 'age_group',
        label: 'Age group',
        options: defaultAgeGroups,
        defaultValue: 'adult'
      }
    ]
  },
  {
    id: 'redflags',
    title: 'Any of these red flags?',
    subtitle: 'If yes, select them. When in doubt, leave unchecked.',
    fields: [
      {
        type: 'checkboxes',
        name: 'red_flags',
        label: 'Red flags',
        options: defaultRedFlags.map((r) => ({ value: r.key, label: r.label })),
        defaultValue: []
      }
    ]
  }
];
