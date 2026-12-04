type LogLevel = 'INFO' | 'WARN' | 'ERROR';

function formatMessage(level: LogLevel, scope: string, message: string, meta?: Record<string, unknown>) {
  const timestamp = new Date().toISOString();
  const base = `[${timestamp}] [${level}] [${scope}] ${message}`;
  if (!meta || Object.keys(meta).length === 0) {
    return base;
  }
  return `${base} ${JSON.stringify(meta)}`;
}

export const logger = {
  info(scope: string, message: string, meta?: Record<string, unknown>) {
    console.log(formatMessage('INFO', scope, message, meta));
  },
  warn(scope: string, message: string, meta?: Record<string, unknown>) {
    console.warn(formatMessage('WARN', scope, message, meta));
  },
  error(scope: string, message: string, meta?: Record<string, unknown>) {
    console.error(formatMessage('ERROR', scope, message, meta));
  },
};
