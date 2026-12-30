import pino from 'pino';
import { config } from './config.js';

// One JSON object per line, so a log collector can filter by level or request id.
export const logger = pino({ level: config.logLevel });
