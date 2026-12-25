export class ConfigurationError extends Error {}

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const invalid = (field, expected) => {
  throw new ConfigurationError(`${field} must be ${expected}.`);
};

const validateFields = (value, defaults, field) => {
  if (!isRecord(value)) invalid(field, 'an object');
  const result = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!Object.hasOwn(defaults, key)) {
      throw new ConfigurationError(`${field} contains an unknown option.`);
    }
    if (typeof entry !== typeof defaults[key]) {
      invalid(field, 'made up of valid option values');
    }
    result[key] = entry;
  }
  return result;
};

// Validate every supplied value before the caller applies any state updates.
// Network labels, types and base URLs always come from the local catalog.
export const validateConfiguration = (value, defaults) => {
  if (!isRecord(value)) invalid('Configuration', 'a JSON object');
  const fields = ['title', 'subtitle', 'work', 'username', 'selectedSkills', 'skillStyle', 'socialItems', 'addOns'];
  const keys = Object.keys(value);
  if (!keys.length || keys.some((key) => !fields.includes(key))) {
    throw new ConfigurationError('Choose a ReadmeForge configuration with supported fields.');
  }

  const result = {};
  for (const field of ['title', 'subtitle', 'work', 'username']) {
    if (Object.hasOwn(value, field)) {
      if (typeof value[field] !== 'string') invalid(field, 'text');
      result[field] = value[field];
    }
  }
  if (Object.hasOwn(value, 'skillStyle')) {
    if (!['shields', 'icons'].includes(value.skillStyle)) invalid('skillStyle', 'shields or icons');
    result.skillStyle = value.skillStyle;
  }
  if (Object.hasOwn(value, 'selectedSkills')) {
    result.selectedSkills = validateFields(value.selectedSkills, defaults.selectedSkills, 'selectedSkills');
  }
  if (Object.hasOwn(value, 'addOns')) {
    result.addOns = validateFields(value.addOns, defaults.addOns, 'addOns');
  }
  if (Object.hasOwn(value, 'socialItems')) {
    if (!Array.isArray(value.socialItems)) invalid('socialItems', 'an array');
    const byId = new Map();
    const knownIds = new Set(defaults.socialItems.map((item) => item.id));
    for (const entry of value.socialItems) {
      if (!isRecord(entry) || !knownIds.has(entry.id) || byId.has(entry.id)
          || typeof entry.checked !== 'boolean' || typeof entry.value !== 'string') {
        throw new ConfigurationError('socialItems contains an invalid or duplicate network.');
      }
      byId.set(entry.id, { checked: entry.checked, value: entry.value });
    }
    result.socialItems = defaults.socialItems.map((item) => ({
      ...item,
      ...(byId.get(item.id) || {}),
    }));
  }
  return result;
};
