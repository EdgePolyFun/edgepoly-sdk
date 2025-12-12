/**
 * EdgePoly SDK
 * 
 * Official SDK for EdgePoly - Chain-Reaction Automation Platform for Prediction Markets
 * 
 * @packageDocumentation
 * 
 * @example
 * ```typescript
 * import { EdgePoly, ChainTemplates } from '@edgepoly/sdk';
 * 
 * // Initialize the client
 * const client = new EdgePoly({
 *   apiKey: 'your-api-key',
 *   environment: 'mainnet',
 * });
 * 
 * // Connect to the platform
 * await client.connect();
 * 
 * // Create a simple chain
 * const chain = await client
 *   .chain('My First Chain')
 *   .whenPriceAbove('market-123', 'yes', 0.7)
 *   .thenBuy('market-456', 'yes', { amount: 100 })
 *   .maxAllocation(100)
 *   .deploy();
 * 
 * console.log('Chain deployed:', chain.id);
 * ```
 */

// Core exports
export { EdgePolyClient } from './core/client';
export { RiskManager } from './core/risk-manager';
export type { RiskAssessment, RiskLimits } from './core/risk-manager';

// Chain exports
export { ChainBuilder, ChainTemplates } from './chains/builder';

// Condition exports
export { ConditionBuilder } from './conditions/builder';
export { ConditionEngine } from './conditions/engine';
export type { ConditionContext, ConditionResult } from './conditions/engine';

// Action exports
export { ActionExecutor } from './actions/executor';
export type { ExecutionContext, ExecutionResult } from './actions/executor';

// Market exports
export { MarketService } from './markets/service';
export type { MarketQuery, MarketStats } from './markets/service';

// Utility exports
export * from './utils';

// Type exports
export type {
  // Base types
  ChainId,
  MarketId,
  ConditionId,
  ActionId,
  UserId,
  TransactionHash,
  ChainStatus,
  OrderSide,
  OrderType,
  ChainType,
  ConditionType,
  ActionType,
  
  // Market types
  Market,
  Outcome,
  MarketPrice,
  OrderBook,
  OrderBookEntry,
  
  // Position types
  Position,
  PortfolioSummary,
  
  // Condition types
  Condition,
  ConditionParams,
  PriceConditionParams,
  OutcomeConditionParams,
  VolumeConditionParams,
  TimeConditionParams,
  PositionConditionParams,
  CustomConditionParams,
  
  // Action types
  Action,
  ActionParams,
  TradeActionParams,
  HedgeActionParams,
  SplitActionParams,
  NotifyActionParams,
  WebhookActionParams,
  ChainTriggerParams,
  ActionResult,
  
  // Chain types
  Chain,
  RiskParameters,
  ExecutionLogEntry,
  ExecutionEvent,
  
  // Config types
  EdgePolyConfig,
  LoggingConfig,
  LogEntry,
  
  // Event types
  SDKEvent,
  ChainEvent,
  MarketEvent,
  PositionEvent,
  TradeEvent,
  Trade,
} from './types';

// Error exports
export {
  EdgePolyError,
  ChainValidationError,
  MarketNotFoundError,
  InsufficientFundsError,
  RateLimitError,
  AuthenticationError,
} from './types';

// Default export - convenient alias for EdgePolyClient
export { EdgePolyClient as EdgePoly } from './core/client';

// Version
export const VERSION = '1.0.0';
