// src/utils/validation.js

export const validators = {
  required: (val) => !val || !String(val).trim() ? 'required' : null,

  email: (val) => {
    if (!val) return 'required';
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(val) ? null : 'invalidEmail';
  },

  password: (val) => {
    if (!val) return 'required';
    return val.length >= 8 ? null : 'passwordMin';
  },

  confirmPassword: (pass) => (val) => {
    if (!val) return 'required';
    return val === pass ? null : 'passwordMatch';
  },

  phone: (val) => {
    if (!val) return 'required';
    return /^[6-9]\d{9}$/.test(val) ? null : 'phoneInvalid';
  },

  pincode: (val) => {
    if (!val) return 'required';
    return /^\d{6}$/.test(val) ? null : 'pincodeInvalid';
  },

  name: (val) => {
    if (!val) return 'required';
    return String(val).trim().length >= 2 ? null : 'nameMin';
  },
};

export const validateForm = (data, rules) => {
  const errors = {};
  Object.keys(rules).forEach(field => {
    const validate = rules[field];
    const err = typeof validate === 'function' ? validate(data[field]) : null;
    if (err) errors[field] = err;
  });
  return errors;
};
