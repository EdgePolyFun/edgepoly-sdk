/**
 * EdgePoly SDK - Condition Builder
 * 
 * Advanced fluent API for building complex conditions.
 */

import { v4 as generateId } from '../utils/uuid';
import type {
  Condition,
  ConditionType,
  MarketId,
  ConditionParams,
} from '../types';
import type { ChainBuilder } from '../chains/builder';

export type ComparisonOperator = 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte';
export type LogicalOperator = 'and' | 'or';

interface ConditionNode {
  type: 'condition' | 'group';
  condition?: Condition;
  operator?: LogicalOperator;
  children?: ConditionNode[];
}

export class ConditionBuilder {
  private chainBuilder: ChainBuilder;
  private rootNode: ConditionNode | null = null;
  private currentNode: ConditionNode | null = null;

  constructor(chainBuilder: ChainBuilder) {
    this.chainBuilder = chainBuilder;
  }

  // ============================================================================
  // Price Conditions
  // ============================================================================

  /**
   * Create a price-based condition
   */
  price(marketId: MarketId, outcomeId: string): PriceConditionBuilder {
    return new PriceConditionBuilder(this, marketId, outcomeId);
  }

  /**
   * Check if an outcome price is above a threshold
   */
  priceAbove(marketId: MarketId, outcomeId: string, threshold: number): this {
    return this.addCondition('price_above', {
      type: 'price_above',
      marketId,
      outcomeId,
      threshold,
    });
  }

  /**
   * Check if an outcome price is below a threshold
   */
  priceBelow(marketId: MarketId, outcomeId: string, threshold: number): this {
    return this.addCondition('price_below', {
      type: 'price_below',
      marketId,
      outcomeId,
      threshold,
    });
  }

  /**
   * Check if price is within a range
   */
  priceBetween(
    marketId: MarketId,
    outcomeId: string,
    lower: number,
    upper: number
  ): this {
    return this.addCondition('price_between', {
      type: 'price_between',
      marketId,
      outcomeId,
      lowerBound: lower,
      upperBound: upper,
    });
  }

  // ============================================================================
  // Market Conditions
  // ============================================================================

  /**
   * Check if a market is resolved
   */
  resolved(marketId: MarketId, expectedOutcome?: string): this {
    return this.addCondition('outcome_resolved', {
      type: 'outcome_resolved',
      marketId,
      expectedOutcome,
    });
  }

  /**
   * Check if market volume exceeds threshold
   */
  volumeAbove(marketId: MarketId, threshold: number, timeframe?: '1h' | '4h' | '24h' | '7d'): this {
    return this.addCondition('volume_threshold', {
      type: 'volume_threshold',
      marketId,
      threshold,
      timeframe,
    });
  }

  /**
   * Check if market liquidity exceeds threshold
   */
  liquidityAbove(marketId: MarketId, threshold: number): this {
    return this.addCondition('liquidity_threshold', {
      type: 'liquidity_threshold',
      marketId,
      threshold,
    });
  }

  // ============================================================================
  // Position Conditions
  // ============================================================================

  /**
   * Check if position profit exceeds threshold
   */
  profitAbove(marketId: MarketId, percentage: number): this {
    return this.addCondition('position_profit', {
      type: 'position_profit',
      marketId,
      percentageThreshold: percentage,
    });
  }

  /**
   * Check if position loss exceeds threshold
   */
  lossAbove(marketId: MarketId, percentage: number): this {
    return this.addCondition('position_loss', {
      type: 'position_loss',
      marketId,
      percentageThreshold: percentage,
    });
  }

  // ============================================================================
  // Time Conditions
  // ============================================================================

  /**
   * Trigger at a specific time
   */
  at(time: Date): this {
    return this.addCondition('time_based', {
      type: 'time_based',
      triggerAt: time,
      recurring: false,
    });
  }

  /**
   * Trigger after a delay
   */
  after(delayMs: number): this {
    const triggerAt = new Date(Date.now() + delayMs);
    return this.addCondition('time_based', {
      type: 'time_based',
      triggerAt,
      recurring: false,
    });
  }

  /**
   * Trigger on a recurring schedule
   */
  every(intervalMs: number, startAt?: Date): this {
    return this.addCondition('time_based', {
      type: 'time_based',
      triggerAt: startAt || new Date(),
      recurring: true,
      interval: intervalMs,
    });
  }

  // ============================================================================
  // Custom Conditions
  // ============================================================================

  /**
   * Create a custom condition with expression
   */
  custom(expression: string, variables?: Record<string, unknown>): this {
    return this.addCondition('custom', {
      type: 'custom',
      expression,
      variables: variables || {},
    });
  }

  /**
   * Compare any value
   */
  compare(
    leftValue: string,
    operator: ComparisonOperator,
    rightValue: string | number
  ): this {
    const opMap: Record<ComparisonOperator, string> = {
      eq: '==',
      ne: '!=',
      gt: '>',
      gte: '>=',
      lt: '<',
      lte: '<=',
    };

    return this.custom(`${leftValue} ${opMap[operator]} ${rightValue}`);
  }

  // ============================================================================
  // Logical Operators
  // ============================================================================

  /**
   * Combine with AND operator
   */
  and(): this {
    if (this.currentNode) {
      this.currentNode.operator = 'and';
    }
    return this;
  }

  /**
   * Combine with OR operator
   */
  or(): this {
    if (this.currentNode) {
      this.currentNode.operator = 'or';
    }
    return this;
  }

  /**
   * Group conditions
   */
  group(builderFn: (builder: ConditionBuilder) => ConditionBuilder): this {
    const subBuilder = new ConditionBuilder(this.chainBuilder);
    builderFn(subBuilder);
    
    // Merge sub-builder conditions
    // This is a simplified implementation
    return this;
  }

  // ============================================================================
  // Build
  // ============================================================================

  /**
   * Finalize and return to chain builder
   */
  done(): ChainBuilder {
    return this.chainBuilder;
  }

  /**
   * Add a raw condition
   */
  private addCondition(type: ConditionType, params: Record<string, unknown>): this {
    const condition: Condition = {
      id: generateId(),
      type,
      params: params as ConditionParams,
      description: this.generateDescription(type, params),
      isMet: false,
    };

    const node: ConditionNode = {
      type: 'condition',
      condition,
    };

    if (!this.rootNode) {
      this.rootNode = node;
    }
    
    this.currentNode = node;
    
    // Add to chain builder
    this.chainBuilder.addCondition(type, params);
    
    return this;
  }

  private generateDescription(type: ConditionType, params: Record<string, unknown>): string {
    switch (type) {
      case 'price_above':
        return `Price > ${params.threshold}`;
      case 'price_below':
        return `Price < ${params.threshold}`;
      case 'price_between':
        return `Price between ${params.lowerBound} and ${params.upperBound}`;
      case 'outcome_resolved':
        return `Market resolved${params.expectedOutcome ? ` to ${params.expectedOutcome}` : ''}`;
      case 'volume_threshold':
        return `Volume > ${params.threshold}`;
      case 'liquidity_threshold':
        return `Liquidity > ${params.threshold}`;
      case 'position_profit':
        return `Profit > ${params.percentageThreshold}%`;
      case 'position_loss':
        return `Loss > ${params.percentageThreshold}%`;
      case 'time_based':
        return `At ${params.triggerAt}`;
      case 'custom':
        return `${params.expression}`;
      default:
        return type;
    }
  }
}

/**
 * Fluent builder for price conditions
 */
class PriceConditionBuilder {
  private parent: ConditionBuilder;
  private marketId: MarketId;
  private outcomeId: string;

  constructor(parent: ConditionBuilder, marketId: MarketId, outcomeId: string) {
    this.parent = parent;
    this.marketId = marketId;
    this.outcomeId = outcomeId;
  }

  /**
   * Price is above threshold
   */
  isAbove(threshold: number): ConditionBuilder {
    return this.parent.priceAbove(this.marketId, this.outcomeId, threshold);
  }

  /**
   * Price is below threshold
   */
  isBelow(threshold: number): ConditionBuilder {
    return this.parent.priceBelow(this.marketId, this.outcomeId, threshold);
  }

  /**
   * Price is between values
   */
  isBetween(lower: number, upper: number): ConditionBuilder {
    return this.parent.priceBetween(this.marketId, this.outcomeId, lower, upper);
  }

  /**
   * Price equals value (with small tolerance)
   */
  equals(value: number, tolerance = 0.01): ConditionBuilder {
    return this.parent.priceBetween(
      this.marketId,
      this.outcomeId,
      value - tolerance,
      value + tolerance
    );
  }

  /**
   * Price increased by percentage from entry
   */
  increasedBy(percentage: number): ConditionBuilder {
    return this.parent.profitAbove(this.marketId, percentage);
  }

  /**
   * Price decreased by percentage from entry
   */
  decreasedBy(percentage: number): ConditionBuilder {
    return this.parent.lossAbove(this.marketId, percentage);
  }
}
