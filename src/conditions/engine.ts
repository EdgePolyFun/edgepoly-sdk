/**
 * EdgePoly SDK - Condition Engine
 * 
 * Evaluates conditions and determines when chains should trigger.
 */

import type {
  Condition,
  ConditionType,
  MarketId,
  Market,
  Position,
  PriceConditionParams,
  OutcomeConditionParams,
  VolumeConditionParams,
  TimeConditionParams,
  PositionConditionParams,
  CustomConditionParams,
  EdgePolyConfig,
} from '../types';
import type { Logger } from '../utils/logger';
import type { MarketService } from '../markets/service';

export interface ConditionContext {
  markets: Map<MarketId, Market>;
  positions: Map<MarketId, Position>;
  variables: Record<string, unknown>;
  currentTime: Date;
}

export interface ConditionResult {
  conditionId: string;
  isMet: boolean;
  reason: string;
  metadata?: Record<string, unknown>;
}

export class ConditionEngine {
  private config: EdgePolyConfig;
  private logger: Logger;
  private marketService: MarketService;
  private evaluationCache: Map<string, { result: boolean; expiry: number }> = new Map();
  private cacheTimeout = 5000; // 5 seconds

  constructor(config: EdgePolyConfig, logger: Logger, marketService: MarketService) {
    this.config = config;
    this.logger = logger;
    this.marketService = marketService;
  }

  // ============================================================================
  // Public Methods
  // ============================================================================

  /**
   * Evaluate a single condition
   */
  async evaluate(condition: Condition, context?: Partial<ConditionContext>): Promise<ConditionResult> {
    const cacheKey = this.getCacheKey(condition);
    const cached = this.evaluationCache.get(cacheKey);
    
    if (cached && cached.expiry > Date.now()) {
      return {
        conditionId: condition.id,
        isMet: cached.result,
        reason: 'Cached result',
      };
    }

    try {
      const fullContext = await this.buildContext(context);
      const result = await this.evaluateCondition(condition, fullContext);
      
      // Cache the result
      this.evaluationCache.set(cacheKey, {
        result: result.isMet,
        expiry: Date.now() + this.cacheTimeout,
      });

      this.logger.debug('Condition evaluated', {
        conditionId: condition.id,
        type: condition.type,
        isMet: result.isMet,
      });

      return result;
    } catch (error) {
      this.logger.error('Condition evaluation failed', {
        conditionId: condition.id,
        error,
      });

      return {
        conditionId: condition.id,
        isMet: false,
        reason: `Evaluation error: ${(error as Error).message}`,
      };
    }
  }

  /**
   * Evaluate multiple conditions with AND/OR logic
   */
  async evaluateAll(
    conditions: Condition[],
    logic: 'and' | 'or' = 'and',
    context?: Partial<ConditionContext>
  ): Promise<{ allMet: boolean; results: ConditionResult[] }> {
    const fullContext = await this.buildContext(context);
    const results: ConditionResult[] = [];

    for (const condition of conditions) {
      const result = await this.evaluateCondition(condition, fullContext);
      results.push(result);

      // Short-circuit evaluation
      if (logic === 'and' && !result.isMet) {
        return { allMet: false, results };
      }
      if (logic === 'or' && result.isMet) {
        return { allMet: true, results };
      }
    }

    const allMet = logic === 'and' 
      ? results.every(r => r.isMet) 
      : results.some(r => r.isMet);

    return { allMet, results };
  }

  /**
   * Clear the evaluation cache
   */
  clearCache(): void {
    this.evaluationCache.clear();
  }

  // ============================================================================
  // Private Evaluation Methods
  // ============================================================================

  private async evaluateCondition(
    condition: Condition,
    context: ConditionContext
  ): Promise<ConditionResult> {
    switch (condition.type) {
      case 'price_above':
      case 'price_below':
      case 'price_between':
        return this.evaluatePriceCondition(condition, context);

      case 'outcome_resolved':
        return this.evaluateOutcomeCondition(condition, context);

      case 'volume_threshold':
      case 'liquidity_threshold':
        return this.evaluateVolumeCondition(condition, context);

      case 'time_based':
        return this.evaluateTimeCondition(condition, context);

      case 'position_profit':
      case 'position_loss':
        return this.evaluatePositionCondition(condition, context);

      case 'custom':
        return this.evaluateCustomCondition(condition, context);

      default:
        return {
          conditionId: condition.id,
          isMet: false,
          reason: `Unknown condition type: ${condition.type}`,
        };
    }
  }

  private async evaluatePriceCondition(
    condition: Condition,
    context: ConditionContext
  ): Promise<ConditionResult> {
    const params = condition.params as PriceConditionParams;
    const market = context.markets.get(params.marketId);

    if (!market) {
      return {
        conditionId: condition.id,
        isMet: false,
        reason: `Market not found: ${params.marketId}`,
      };
    }

    const outcome = market.outcomes.find(o => o.id === params.outcomeId);
    if (!outcome) {
      return {
        conditionId: condition.id,
        isMet: false,
        reason: `Outcome not found: ${params.outcomeId}`,
      };
    }

    const currentPrice = outcome.price;
    let isMet = false;
    let reason = '';

    switch (params.type) {
      case 'price_above':
        isMet = currentPrice > (params.threshold || 0);
        reason = `Price ${currentPrice} ${isMet ? '>' : '<='} ${params.threshold}`;
        break;

      case 'price_below':
        isMet = currentPrice < (params.threshold || 0);
        reason = `Price ${currentPrice} ${isMet ? '<' : '>='} ${params.threshold}`;
        break;

      case 'price_between':
        isMet = currentPrice >= (params.lowerBound || 0) && currentPrice <= (params.upperBound || 1);
        reason = `Price ${currentPrice} ${isMet ? 'within' : 'outside'} [${params.lowerBound}, ${params.upperBound}]`;
        break;
    }

    return {
      conditionId: condition.id,
      isMet,
      reason,
      metadata: { currentPrice, threshold: params.threshold },
    };
  }

  private async evaluateOutcomeCondition(
    condition: Condition,
    context: ConditionContext
  ): Promise<ConditionResult> {
    const params = condition.params as OutcomeConditionParams;
    const market = context.markets.get(params.marketId);

    if (!market) {
      return {
        conditionId: condition.id,
        isMet: false,
        reason: `Market not found: ${params.marketId}`,
      };
    }

    if (!market.resolved) {
      return {
        conditionId: condition.id,
        isMet: false,
        reason: 'Market not yet resolved',
      };
    }

    const isMet = params.expectedOutcome
      ? market.resolutionOutcome === params.expectedOutcome
      : true;

    return {
      conditionId: condition.id,
      isMet,
      reason: `Market resolved to: ${market.resolutionOutcome}`,
      metadata: { resolutionOutcome: market.resolutionOutcome },
    };
  }

  private async evaluateVolumeCondition(
    condition: Condition,
    context: ConditionContext
  ): Promise<ConditionResult> {
    const params = condition.params as VolumeConditionParams;
    const market = context.markets.get(params.marketId);

    if (!market) {
      return {
        conditionId: condition.id,
        isMet: false,
        reason: `Market not found: ${params.marketId}`,
      };
    }

    const value = params.type === 'volume_threshold' 
      ? (params.timeframe === '24h' ? market.volume24h : market.volume)
      : market.liquidity;

    const isMet = value >= params.threshold;

    return {
      conditionId: condition.id,
      isMet,
      reason: `${params.type === 'volume_threshold' ? 'Volume' : 'Liquidity'} ${value} ${isMet ? '>=' : '<'} ${params.threshold}`,
      metadata: { value, threshold: params.threshold },
    };
  }

  private async evaluateTimeCondition(
    condition: Condition,
    context: ConditionContext
  ): Promise<ConditionResult> {
    const params = condition.params as TimeConditionParams;
    const triggerTime = new Date(params.triggerAt);
    const currentTime = context.currentTime;

    let isMet = currentTime >= triggerTime;

    if (params.recurring && params.interval) {
      const timeSinceTrigger = currentTime.getTime() - triggerTime.getTime();
      const intervalCount = Math.floor(timeSinceTrigger / params.interval);
      const nextTrigger = new Date(triggerTime.getTime() + (intervalCount + 1) * params.interval);
      const previousTrigger = new Date(triggerTime.getTime() + intervalCount * params.interval);
      
      // Check if we're within a reasonable window of a trigger
      isMet = currentTime.getTime() - previousTrigger.getTime() < 60000; // 1 minute window
    }

    return {
      conditionId: condition.id,
      isMet,
      reason: isMet ? 'Time condition met' : `Waiting until ${triggerTime}`,
      metadata: { triggerTime, currentTime },
    };
  }

  private async evaluatePositionCondition(
    condition: Condition,
    context: ConditionContext
  ): Promise<ConditionResult> {
    const params = condition.params as PositionConditionParams;
    const position = context.positions.get(params.marketId || '');

    if (!position) {
      return {
        conditionId: condition.id,
        isMet: false,
        reason: 'No position found',
      };
    }

    const pnlPercent = (position.unrealizedPnl / (position.averagePrice * position.size)) * 100;
    let isMet = false;
    let reason = '';

    if (params.type === 'position_profit') {
      isMet = pnlPercent >= params.percentageThreshold;
      reason = `Profit ${pnlPercent.toFixed(2)}% ${isMet ? '>=' : '<'} ${params.percentageThreshold}%`;
    } else {
      isMet = pnlPercent <= -params.percentageThreshold;
      reason = `Loss ${Math.abs(pnlPercent).toFixed(2)}% ${isMet ? '>=' : '<'} ${params.percentageThreshold}%`;
    }

    return {
      conditionId: condition.id,
      isMet,
      reason,
      metadata: { pnlPercent, unrealizedPnl: position.unrealizedPnl },
    };
  }

  private async evaluateCustomCondition(
    condition: Condition,
    context: ConditionContext
  ): Promise<ConditionResult> {
    const params = condition.params as CustomConditionParams;
    
    try {
      // Parse and evaluate the expression
      // This is a simplified evaluator - in production, use a proper expression parser
      const result = this.evaluateExpression(params.expression, {
        ...params.variables,
        ...context.variables,
      });

      return {
        conditionId: condition.id,
        isMet: Boolean(result),
        reason: `Expression evaluated to: ${result}`,
        metadata: { expression: params.expression, result },
      };
    } catch (error) {
      return {
        conditionId: condition.id,
        isMet: false,
        reason: `Expression error: ${(error as Error).message}`,
      };
    }
  }

  // ============================================================================
  // Helpers
  // ============================================================================

  private async buildContext(partial?: Partial<ConditionContext>): Promise<ConditionContext> {
    return {
      markets: partial?.markets || new Map(),
      positions: partial?.positions || new Map(),
      variables: partial?.variables || {},
      currentTime: partial?.currentTime || new Date(),
    };
  }

  private getCacheKey(condition: Condition): string {
    return `${condition.id}-${JSON.stringify(condition.params)}`;
  }

  private evaluateExpression(expression: string, variables: Record<string, unknown>): unknown {
    // Simple expression evaluator
    // In production, use a proper expression parser like expr-eval
    let result = expression;

    // Replace variables
    for (const [key, value] of Object.entries(variables)) {
      result = result.replace(new RegExp(`\\$\\{${key}\\}`, 'g'), String(value));
      result = result.replace(new RegExp(`\\b${key}\\b`, 'g'), String(value));
    }

    // Evaluate simple comparisons
    const comparisonMatch = result.match(/^(\d+(?:\.\d+)?)\s*(==|!=|>|>=|<|<=)\s*(\d+(?:\.\d+)?)$/);
    if (comparisonMatch) {
      const left = parseFloat(comparisonMatch[1]);
      const op = comparisonMatch[2];
      const right = parseFloat(comparisonMatch[3]);

      switch (op) {
        case '==': return left === right;
        case '!=': return left !== right;
        case '>': return left > right;
        case '>=': return left >= right;
        case '<': return left < right;
        case '<=': return left <= right;
      }
    }

    // Return as boolean for simple values
    if (result === 'true') return true;
    if (result === 'false') return false;

    return result;
  }
}
