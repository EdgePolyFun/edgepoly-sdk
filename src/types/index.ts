/**
 * EdgePoly SDK - Core Type Definitions
 * 
 * Comprehensive type system for chain-reaction automation on prediction markets.
 */

// ============================================================================
// Base Types
// ============================================================================

export type ChainId = string;
export type MarketId = string;
export type ConditionId = string;
export type ActionId = string;
export type UserId = string;
export type TransactionHash = `0x${string}`;

export type ChainStatus = 
  | 'draft'
  | 'pending'
  | 'active'
  | 'paused'
  | 'triggered'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type OrderSide = 'buy' | 'sell';
export type OrderType = 'market' | 'limit' | 'stop' | 'trailing_stop';

export type ChainType = 
  | 'link_order'      // Simple A→B chain
  | 'hedge_link'      // Hedging automation
  | 'split_order'     // Multi-target split
  | 'cascade'         // Multi-step cascade
  | 'conditional'     // Complex conditional logic
  | 'rebalance';      // Portfolio rebalancing

export type ConditionType =
  | 'price_above'
  | 'price_below'
  | 'price_between'
  | 'outcome_resolved'
  | 'volume_threshold'
  | 'liquidity_threshold'
  | 'time_based'
  | 'position_profit'
  | 'position_loss'
  | 'custom';

export type ActionType =
  | 'buy'
  | 'sell'
  | 'close_position'
  | 'hedge'
  | 'split'
  | 'rebalance'
  | 'notify'
  | 'webhook'
  | 'chain_trigger';

// ============================================================================
// Market Types
// ============================================================================

export interface Market {
  id: MarketId;
  slug: string;
  question: string;
  description: string;
  outcomes: Outcome[];
  volume: number;
  volume24h: number;
  liquidity: number;
  startDate: Date;
  endDate: Date;
  resolved: boolean;
  resolutionOutcome?: string;
  category: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Outcome {
  id: string;
  name: string;
  price: number;
  previousPrice?: number;
  priceChange24h?: number;
}

export interface MarketPrice {
  marketId: MarketId;
  outcomeId: string;
  price: number;
  timestamp: Date;
  volume: number;
}

export interface OrderBook {
  marketId: MarketId;
  outcomeId: string;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  spread: number;
  midPrice: number;
}

export interface OrderBookEntry {
  price: number;
  size: number;
  total: number;
}

// ============================================================================
// Position Types
// ============================================================================

export interface Position {
  id: string;
  marketId: MarketId;
  outcomeId: string;
  side: OrderSide;
  size: number;
  averagePrice: number;
  currentPrice: number;
  unrealizedPnl: number;
  realizedPnl: number;
  openedAt: Date;
  updatedAt: Date;
}

export interface PortfolioSummary {
  totalValue: number;
  totalUnrealizedPnl: number;
  totalRealizedPnl: number;
  positions: Position[];
  exposure: Record<string, number>;
}

// ============================================================================
// Condition Types
// ============================================================================

export interface Condition {
  id: ConditionId;
  type: ConditionType;
  params: ConditionParams;
  description: string;
  isMet: boolean;
  lastChecked?: Date;
  metadata?: Record<string, unknown>;
}

export type ConditionParams = 
  | PriceConditionParams
  | OutcomeConditionParams
  | VolumeConditionParams
  | TimeConditionParams
  | PositionConditionParams
  | CustomConditionParams;

export interface PriceConditionParams {
  type: 'price_above' | 'price_below' | 'price_between';
  marketId: MarketId;
  outcomeId: string;
  threshold?: number;
  upperBound?: number;
  lowerBound?: number;
}

export interface OutcomeConditionParams {
  type: 'outcome_resolved';
  marketId: MarketId;
  expectedOutcome?: string;
}

export interface VolumeConditionParams {
  type: 'volume_threshold' | 'liquidity_threshold';
  marketId: MarketId;
  threshold: number;
  timeframe?: '1h' | '4h' | '24h' | '7d';
}

export interface TimeConditionParams {
  type: 'time_based';
  triggerAt: Date;
  recurring?: boolean;
  interval?: number;
}

export interface PositionConditionParams {
  type: 'position_profit' | 'position_loss';
  positionId?: string;
  marketId?: MarketId;
  percentageThreshold: number;
  absoluteThreshold?: number;
}

export interface CustomConditionParams {
  type: 'custom';
  expression: string;
  variables: Record<string, unknown>;
}

// ============================================================================
// Action Types
// ============================================================================

export interface Action {
  id: ActionId;
  type: ActionType;
  params: ActionParams;
  description: string;
  executed: boolean;
  executedAt?: Date;
  result?: ActionResult;
  retryCount: number;
  maxRetries: number;
}

export type ActionParams =
  | TradeActionParams
  | HedgeActionParams
  | SplitActionParams
  | NotifyActionParams
  | WebhookActionParams
  | ChainTriggerParams;

export interface TradeActionParams {
  type: 'buy' | 'sell' | 'close_position';
  marketId: MarketId;
  outcomeId: string;
  orderType: OrderType;
  size?: number;
  amount?: number;
  percentage?: number;
  limitPrice?: number;
  stopPrice?: number;
  trailingPercent?: number;
  slippage?: number;
  timeInForce?: 'gtc' | 'ioc' | 'fok';
}

export interface HedgeActionParams {
  type: 'hedge';
  sourceMarketId: MarketId;
  targetMarketId: MarketId;
  hedgeRatio: number;
  maxAllocation: number;
  rebalanceThreshold?: number;
}

export interface SplitActionParams {
  type: 'split';
  sourceAmount: number;
  targets: Array<{
    marketId: MarketId;
    outcomeId: string;
    percentage: number;
    orderType: OrderType;
    limitPrice?: number;
  }>;
}

export interface NotifyActionParams {
  type: 'notify';
  channels: ('email' | 'telegram' | 'discord' | 'webhook')[];
  message: string;
  severity: 'info' | 'warning' | 'critical';
  includeDetails: boolean;
}

export interface WebhookActionParams {
  type: 'webhook';
  url: string;
  method: 'GET' | 'POST' | 'PUT';
  headers?: Record<string, string>;
  body?: Record<string, unknown>;
  retryOnFailure: boolean;
}

export interface ChainTriggerParams {
  type: 'chain_trigger';
  targetChainId: ChainId;
  action: 'start' | 'pause' | 'cancel';
  passContext: boolean;
}

export interface ActionResult {
  success: boolean;
  transactionHash?: TransactionHash;
  orderId?: string;
  filledAmount?: number;
  averagePrice?: number;
  fees?: number;
  error?: string;
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Chain Types
// ============================================================================

export interface Chain {
  id: ChainId;
  name: string;
  description: string;
  type: ChainType;
  status: ChainStatus;
  userId: UserId;
  conditions: Condition[];
  actions: Action[];
  elseActions?: Action[];
  riskParams: RiskParameters;
  executionLog: ExecutionLogEntry[];
  createdAt: Date;
  updatedAt: Date;
  activatedAt?: Date;
  completedAt?: Date;
  metadata?: Record<string, unknown>;
}

export interface RiskParameters {
  maxAllocation: number;
  maxPositionSize: number;
  stopLossPercent?: number;
  takeProfitPercent?: number;
  maxSlippage: number;
  cooldownPeriod?: number;
  maxDailyLoss?: number;
  requireConfirmation: boolean;
}

export interface ExecutionLogEntry {
  timestamp: Date;
  event: ExecutionEvent;
  details: string;
  metadata?: Record<string, unknown>;
}

export type ExecutionEvent =
  | 'chain_created'
  | 'chain_activated'
  | 'chain_paused'
  | 'chain_resumed'
  | 'condition_checked'
  | 'condition_met'
  | 'action_started'
  | 'action_completed'
  | 'action_failed'
  | 'action_retried'
  | 'chain_completed'
  | 'chain_failed'
  | 'chain_cancelled';

// ============================================================================
// SDK Configuration Types
// ============================================================================

export interface EdgePolyConfig {
  apiKey: string;
  apiSecret?: string;
  environment: 'mainnet' | 'testnet';
  baseUrl?: string;
  wsUrl?: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  walletAddress?: string;
  privateKey?: string;
  rpcUrl?: string;
  logging?: LoggingConfig;
}

export interface LoggingConfig {
  level: 'debug' | 'info' | 'warn' | 'error';
  format: 'json' | 'text';
  destination?: 'console' | 'file' | 'custom';
  customHandler?: (log: LogEntry) => void;
}

export interface LogEntry {
  timestamp: Date;
  level: string;
  message: string;
  context?: Record<string, unknown>;
}

// ============================================================================
// Event Types
// ============================================================================

export interface SDKEvent<T = unknown> {
  type: string;
  timestamp: Date;
  data: T;
}

export interface ChainEvent extends SDKEvent<Chain> {
  type: 'chain:created' | 'chain:updated' | 'chain:deleted' | 'chain:triggered';
}

export interface MarketEvent extends SDKEvent<Market> {
  type: 'market:price_update' | 'market:resolved' | 'market:volume_spike';
}

export interface PositionEvent extends SDKEvent<Position> {
  type: 'position:opened' | 'position:closed' | 'position:pnl_update';
}

export interface TradeEvent extends SDKEvent<Trade> {
  type: 'trade:executed' | 'trade:failed' | 'trade:cancelled';
}

export interface Trade {
  id: string;
  chainId?: ChainId;
  marketId: MarketId;
  outcomeId: string;
  side: OrderSide;
  size: number;
  price: number;
  fees: number;
  transactionHash: TransactionHash;
  timestamp: Date;
}

// ============================================================================
// Error Types
// ============================================================================

export class EdgePolyError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'EdgePolyError';
  }
}

export class ChainValidationError extends EdgePolyError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'CHAIN_VALIDATION_ERROR', details);
    this.name = 'ChainValidationError';
  }
}

export class MarketNotFoundError extends EdgePolyError {
  constructor(marketId: string) {
    super(`Market not found: ${marketId}`, 'MARKET_NOT_FOUND', { marketId });
    this.name = 'MarketNotFoundError';
  }
}

export class InsufficientFundsError extends EdgePolyError {
  constructor(required: number, available: number) {
    super(
      `Insufficient funds: required ${required}, available ${available}`,
      'INSUFFICIENT_FUNDS',
      { required, available }
    );
    this.name = 'InsufficientFundsError';
  }
}

export class RateLimitError extends EdgePolyError {
  constructor(retryAfter: number) {
    super(`Rate limit exceeded. Retry after ${retryAfter}ms`, 'RATE_LIMIT', { retryAfter });
    this.name = 'RateLimitError';
  }
}

export class AuthenticationError extends EdgePolyError {
  constructor(message = 'Authentication failed') {
    super(message, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}
