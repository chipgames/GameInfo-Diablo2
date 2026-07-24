const prefix = '[d2r]';

export const log = {
  info: (...args) => console.log(prefix, ...args),
  warn: (...args) => console.warn(prefix, 'WARN', ...args),
  error: (...args) => console.error(prefix, 'ERROR', ...args),
  step: (name) => console.log(prefix, '›', name)
};
