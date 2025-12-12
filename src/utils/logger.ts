/**
 * EdgePoly SDK - Logger
 * 
 * Configurable logging utility.
 */

import type { LoggingConfig, LogEntry } from '../types';

export class Logger {
  private config: LoggingConfig;
  private levels = ['debug', 'info', 'warn', 'error'];

  constructor(config?: LoggingConfig) {
    this.config = config || {
      level: 'info',
      format: 'text',
      destination: 'console',
    };
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.log('debug', message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.log('info', message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.log('warn', message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.log('error', message, context);
  }

  private log(level: string, message: string, context?: Record<string, unknown>): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      message,
      context,
    };

    if (this.config.customHandler) {
      this.config.customHandler(entry);
      return;
    }

    const formatted = this.format(entry);

    switch (this.config.destination) {
      case 'console':
      default:
        this.logToConsole(level, formatted);
        break;
    }
  }

  private shouldLog(level: string): boolean {
    const currentLevelIndex = this.levels.indexOf(this.config.level);
    const messageLevelIndex = this.levels.indexOf(level);
    return messageLevelIndex >= currentLevelIndex;
  }

  private format(entry: LogEntry): string {
    if (this.config.format === 'json') {
      return JSON.stringify(entry);
    }

    const timestamp = entry.timestamp.toISOString();
    const level = entry.level.toUpperCase().padEnd(5);
    const context = entry.context ? ` ${JSON.stringify(entry.context)}` : '';
    
    return `[${timestamp}] ${level} ${entry.message}${context}`;
  }

  private logToConsole(level: string, message: string): void {
    switch (level) {
      case 'debug':
        console.debug(message);
        break;
      case 'info':
        console.info(message);
        break;
      case 'warn':
        console.warn(message);
        break;
      case 'error':
        console.error(message);
        break;
      default:
        console.log(message);
    }
  }
}
