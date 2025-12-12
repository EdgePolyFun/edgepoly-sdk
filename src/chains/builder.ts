/**
 * EdgePoly SDK - Chain Builder
 * 
 * Fluent API for building chain-reaction automations.
 */

import { v4 as generateId } from '../utils/uuid';
import type {
  Chain,
  ChainType,
  ChainStatus,
  Condition,
  ConditionType,
  Action,
  ActionType,
  RiskParameters,
  MarketId,
  OrderType,
  OrderSide,
  PriceConditionParams,
  TradeActionParams,
  HedgeActionParams,
  SplitActionParams,
  NotifyActionParams,
  WebhookActionParams,
} from '../types';
import type { EdgePolyClient } from '../core/client';
import type { Logger } from '../utils/logger';
import { ConditionBuilder } from '../conditions/builder';

export class ChainBuilder {
  private client: EdgePolyClient;
  private logger: Logger;
  private chainData: Partial<Chain>;
  private currentConditions: Condition[] = [];
  private currentActions: Action[] = [];
  private elseActionsList: Action[] = [];
  private isElseBranch = false;

  constructor(client: EdgePolyClient, logger: Logger) {
    this.client = client;
    this.logger = logger;
    this.chainData = {
      id: generateId(),
      status: 'draft' as ChainStatus,
      type: 'link_order' as ChainType,
      riskParams: this.getDefaultRiskParams(),
      executionLog: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: {},
    };
  }

  // ============================================================================
  // Basic Configuration
  // ============================================================================

  /**
   * Set the chain name
   */
  name(name: string): this {
    this.chainData.name = name;
    return this;
  }

  /**
   * Set the chain description
   */
  description(description: string): this {
    this.chainData.description = description;
    return this;
  }

  /**
   * Set the chain type
   */
  type(type: ChainType): this {
    this.chainData.type = type;
    return this;
  }

  /**
   * Add metadata to the chain
   */
  meta(key: string, value: unknown): this {
    this.chainData.metadata = { ...this.chainData.metadata, [key]: value };
    return this;
  }

  // ============================================================================
  // Condition Methods (Fluent)
  // ============================================================================

  /**
   * Add a condition that triggers when price goes above threshold
   */
  whenPriceAbove(marketId: MarketId, outcomeId: string, threshold: number): this {
    this.addCondition('price_above', {
      type: 'price_above',
      marketId,
      outcomeId,
      threshold,
    } as PriceConditionParams);
    return this;
  }

  /**
   * Add a condition that triggers when price goes below threshold
   */
  whenPriceBelow(marketId: MarketId, outcomeId: string, threshold: number): this {
    this.addCondition('price_below', {
      type: 'price_below',
      marketId,
      outcomeId,
      threshold,
    } as PriceConditionParams);
    return this;
  }

  /**
   * Add a condition that triggers when price is between two values
   */
  whenPriceBetween(
    marketId: MarketId,
    outcomeId: string,
    lowerBound: number,
    upperBound: number
  ): this {
    this.addCondition('price_between', {
      type: 'price_between',
      marketId,
      outcomeId,
      lowerBound,
      upperBound,
    } as PriceConditionParams);
    return this;
  }

  /**
   * Add a condition that triggers when a market is resolved
   */
  whenResolved(marketId: MarketId, expectedOutcome?: string): this {
    this.addCondition('outcome_resolved', {
      type: 'outcome_resolved',
      marketId,
      expectedOutcome,
    });
    return this;
  }

  /**
   * Add a condition that triggers at a specific time
   */
  whenTime(triggerAt: Date): this {
    this.addCondition('time_based', {
      type: 'time_based',
      triggerAt,
      recurring: false,
    });
    return this;
  }

  /**
   * Add a condition that triggers when position profit exceeds threshold
   */
  whenProfit(marketId: MarketId, percentageThreshold: number): this {
    this.addCondition('position_profit', {
      type: 'position_profit',
      marketId,
      percentageThreshold,
    });
    return this;
  }

  /**
   * Add a condition that triggers when position loss exceeds threshold
   */
  whenLoss(marketId: MarketId, percentageThreshold: number): this {
    this.addCondition('position_loss', {
      type: 'position_loss',
      marketId,
      percentageThreshold,
    });
    return this;
  }

  /**
   * Add a custom condition using expression
   */
  when(expression: string, variables?: Record<string, unknown>): this {
    this.addCondition('custom', {
      type: 'custom',
      expression,
      variables: variables || {},
    });
    return this;
  }

  /**
   * Use the advanced condition builder
   */
  condition(): ConditionBuilder {
    return new ConditionBuilder(this);
  }

  /**
   * Add a pre-built condition
   */
  addCondition(type: ConditionType, params: Record<string, unknown>): this {
    const condition: Condition = {
      id: generateId(),
      type,
      params: params as any,
      description: this.generateConditionDescription(type, params),
      isMet: false,
    };
    this.currentConditions.push(condition);
    return this;
  }

  // ============================================================================
  // Action Methods (Fluent)
  // ============================================================================

  /**
   * Add a buy action
   */
  thenBuy(
    marketId: MarketId,
    outcomeId: string,
    options: {
      amount?: number;
      size?: number;
      percentage?: number;
      orderType?: OrderType;
      limitPrice?: number;
      slippage?: number;
    } = {}
  ): this {
    this.addAction('buy', {
      type: 'buy',
      marketId,
      outcomeId,
      orderType: options.orderType || 'market',
      amount: options.amount,
      size: options.size,
      percentage: options.percentage,
      limitPrice: options.limitPrice,
      slippage: options.slippage || 0.02,
    } as TradeActionParams);
    return this;
  }

  /**
   * Add a sell action
   */
  thenSell(
    marketId: MarketId,
    outcomeId: string,
    options: {
      amount?: number;
      size?: number;
      percentage?: number;
      orderType?: OrderType;
      limitPrice?: number;
      slippage?: number;
    } = {}
  ): this {
    this.addAction('sell', {
      type: 'sell',
      marketId,
      outcomeId,
      orderType: options.orderType || 'market',
      amount: options.amount,
      size: options.size,
      percentage: options.percentage,
      limitPrice: options.limitPrice,
      slippage: options.slippage || 0.02,
    } as TradeActionParams);
    return this;
  }

  /**
   * Close a position
   */
  thenClose(marketId: MarketId, outcomeId: string): this {
    this.addAction('close_position', {
      type: 'close_position',
      marketId,
      outcomeId,
      orderType: 'market',
      percentage: 100,
    } as TradeActionParams);
    return this;
  }

  /**
   * Add a hedge action
   */
  thenHedge(
    sourceMarketId: MarketId,
    targetMarketId: MarketId,
    options: {
      hedgeRatio?: number;
      maxAllocation?: number;
    } = {}
  ): this {
    this.addAction('hedge', {
      type: 'hedge',
      sourceMarketId,
      targetMarketId,
      hedgeRatio: options.hedgeRatio || 1.0,
      maxAllocation: options.maxAllocation || 100,
    } as HedgeActionParams);
    this.chainData.type = 'hedge_link';
    return this;
  }

  /**
   * Add a split action to multiple targets
   */
  thenSplit(
    sourceAmount: number,
    targets: Array<{
      marketId: MarketId;
      outcomeId: string;
      percentage: number;
      limitPrice?: number;
    }>
  ): this {
    this.addAction('split', {
      type: 'split',
      sourceAmount,
      targets: targets.map((t) => ({
        ...t,
        orderType: 'market' as OrderType,
      })),
    } as SplitActionParams);
    this.chainData.type = 'split_order';
    return this;
  }

  /**
   * Add a notification action
   */
  thenNotify(
    message: string,
    options: {
      channels?: ('email' | 'telegram' | 'discord' | 'webhook')[];
      severity?: 'info' | 'warning' | 'critical';
    } = {}
  ): this {
    this.addAction('notify', {
      type: 'notify',
      message,
      channels: options.channels || ['email'],
      severity: options.severity || 'info',
      includeDetails: true,
    } as NotifyActionParams);
    return this;
  }

  /**
   * Add a webhook action
   */
  thenWebhook(
    url: string,
    options: {
      method?: 'GET' | 'POST' | 'PUT';
      body?: Record<string, unknown>;
      headers?: Record<string, string>;
    } = {}
  ): this {
    this.addAction('webhook', {
      type: 'webhook',
      url,
      method: options.method || 'POST',
      body: options.body,
      headers: options.headers,
      retryOnFailure: true,
    } as WebhookActionParams);
    return this;
  }

  /**
   * Trigger another chain
   */
  thenTriggerChain(
    chainId: string,
    action: 'start' | 'pause' | 'cancel' = 'start'
  ): this {
    this.addAction('chain_trigger', {
      type: 'chain_trigger',
      targetChainId: chainId,
      action,
      passContext: true,
    });
    return this;
  }

  /**
   * Start the else branch for alternative actions
   */
  else(): this {
    this.isElseBranch = true;
    return this;
  }

  /**
   * Add a pre-built action
   */
  addAction(type: ActionType, params: Record<string, unknown>): this {
    const action: Action = {
      id: generateId(),
      type,
      params: params as any,
      description: this.generateActionDescription(type, params),
      executed: false,
      retryCount: 0,
      maxRetries: 3,
    };

    if (this.isElseBranch) {
      this.elseActionsList.push(action);
    } else {
      this.currentActions.push(action);
    }
    return this;
  }

  // ============================================================================
  // Risk Configuration
  // ============================================================================

  /**
   * Set the maximum allocation for this chain
   */
  maxAllocation(amount: number): this {
    this.chainData.riskParams = {
      ...this.chainData.riskParams!,
      maxAllocation: amount,
    };
    return this;
  }

  /**
   * Set the maximum position size
   */
  maxPositionSize(size: number): this {
    this.chainData.riskParams = {
      ...this.chainData.riskParams!,
      maxPositionSize: size,
    };
    return this;
  }

  /**
   * Set stop loss percentage
   */
  stopLoss(percent: number): this {
    this.chainData.riskParams = {
      ...this.chainData.riskParams!,
      stopLossPercent: percent,
    };
    return this;
  }

  /**
   * Set take profit percentage
   */
  takeProfit(percent: number): this {
    this.chainData.riskParams = {
      ...this.chainData.riskParams!,
      takeProfitPercent: percent,
    };
    return this;
  }

  /**
   * Set max slippage
   */
  maxSlippage(percent: number): this {
    this.chainData.riskParams = {
      ...this.chainData.riskParams!,
      maxSlippage: percent,
    };
    return this;
  }

  /**
   * Require confirmation before execution
   */
  requireConfirmation(required = true): this {
    this.chainData.riskParams = {
      ...this.chainData.riskParams!,
      requireConfirmation: required,
    };
    return this;
  }

  /**
   * Set risk parameters directly
   */
  risk(params: Partial<RiskParameters>): this {
    this.chainData.riskParams = {
      ...this.chainData.riskParams!,
      ...params,
    };
    return this;
  }

  // ============================================================================
  // Build & Deploy
  // ============================================================================

  /**
   * Build the chain object without deploying
   */
  build(): Chain {
    if (!this.chainData.name) {
      throw new Error('Chain must have a name');
    }

    if (this.currentConditions.length === 0) {
      throw new Error('Chain must have at least one condition');
    }

    if (this.currentActions.length === 0) {
      throw new Error('Chain must have at least one action');
    }

    const chain: Chain = {
      id: this.chainData.id!,
      name: this.chainData.name,
      description: this.chainData.description || '',
      type: this.chainData.type!,
      status: 'draft',
      userId: '', // Will be set by the server
      conditions: this.currentConditions,
      actions: this.currentActions,
      elseActions: this.elseActionsList.length > 0 ? this.elseActionsList : undefined,
      riskParams: this.chainData.riskParams!,
      executionLog: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      metadata: this.chainData.metadata,
    };

    this.logger.debug('Chain built', { chainId: chain.id, name: chain.name });
    return chain;
  }

  /**
   * Build and deploy the chain
   */
  async deploy(): Promise<Chain> {
    const chain = this.build();
    return this.client.deployChain(chain);
  }

  /**
   * Build, validate, and activate the chain immediately
   */
  async activate(): Promise<Chain> {
    const chain = this.build();
    chain.status = 'pending';
    const deployed = await this.client.deployChain(chain);
    return this.client.resumeChain(deployed.id);
  }

  // ============================================================================
  // Helpers
  // ============================================================================

  private getDefaultRiskParams(): RiskParameters {
    return {
      maxAllocation: 100,
      maxPositionSize: 50,
      maxSlippage: 0.02,
      requireConfirmation: false,
    };
  }

  private generateConditionDescription(
    type: ConditionType,
    params: Record<string, unknown>
  ): string {
    switch (type) {
      case 'price_above':
        return `Price above ${params.threshold} for market ${params.marketId}`;
      case 'price_below':
        return `Price below ${params.threshold} for market ${params.marketId}`;
      case 'price_between':
        return `Price between ${params.lowerBound} and ${params.upperBound}`;
      case 'outcome_resolved':
        return `Market ${params.marketId} resolved${params.expectedOutcome ? ` to ${params.expectedOutcome}` : ''}`;
      case 'time_based':
        return `Trigger at ${params.triggerAt}`;
      case 'position_profit':
        return `Position profit > ${params.percentageThreshold}%`;
      case 'position_loss':
        return `Position loss > ${params.percentageThreshold}%`;
      case 'custom':
        return `Custom: ${params.expression}`;
      default:
        return `Condition: ${type}`;
    }
  }

  private generateActionDescription(
    type: ActionType,
    params: Record<string, unknown>
  ): string {
    switch (type) {
      case 'buy':
        return `Buy on market ${params.marketId}`;
      case 'sell':
        return `Sell on market ${params.marketId}`;
      case 'close_position':
        return `Close position on ${params.marketId}`;
      case 'hedge':
        return `Hedge ${params.sourceMarketId} with ${params.targetMarketId}`;
      case 'split':
        return `Split ${params.sourceAmount} across ${(params.targets as any[]).length} markets`;
      case 'notify':
        return `Send notification`;
      case 'webhook':
        return `Call webhook: ${params.url}`;
      case 'chain_trigger':
        return `${params.action} chain ${params.targetChainId}`;
      default:
        return `Action: ${type}`;
    }
  }
}

// ============================================================================
// Preset Chain Templates
// ============================================================================

export const ChainTemplates = {
  /**
   * Simple link order: Buy B when A resolves
   */
  linkOrder(
    client: EdgePolyClient,
    logger: Logger,
    sourceMarket: MarketId,
    targetMarket: MarketId,
    targetOutcome: string,
    amount: number
  ): ChainBuilder {
    return new ChainBuilder(client, logger)
      .name('Link Order')
      .type('link_order')
      .whenResolved(sourceMarket)
      .thenBuy(targetMarket, targetOutcome, { amount });
  },

  /**
   * Hedge link: Automatically hedge a position
   */
  hedgeLink(
    client: EdgePolyClient,
    logger: Logger,
    sourceMarket: MarketId,
    hedgeMarket: MarketId,
    hedgeRatio: number
  ): ChainBuilder {
    return new ChainBuilder(client, logger)
      .name('Hedge Link')
      .type('hedge_link')
      .whenLoss(sourceMarket, 10)
      .thenHedge(sourceMarket, hedgeMarket, { hedgeRatio });
  },

  /**
   * Take profit chain
   */
  takeProfit(
    client: EdgePolyClient,
    logger: Logger,
    marketId: MarketId,
    outcomeId: string,
    profitPercent: number
  ): ChainBuilder {
    return new ChainBuilder(client, logger)
      .name('Take Profit')
      .type('conditional')
      .whenProfit(marketId, profitPercent)
      .thenClose(marketId, outcomeId)
      .thenNotify(`Take profit triggered at ${profitPercent}%`);
  },

  /**
   * Stop loss chain
   */
  stopLoss(
    client: EdgePolyClient,
    logger: Logger,
    marketId: MarketId,
    outcomeId: string,
    lossPercent: number
  ): ChainBuilder {
    return new ChainBuilder(client, logger)
      .name('Stop Loss')
      .type('conditional')
      .whenLoss(marketId, lossPercent)
      .thenClose(marketId, outcomeId)
      .thenNotify(`Stop loss triggered at ${lossPercent}%`, { severity: 'warning' });
  },

  /**
   * Price alert chain
   */
  priceAlert(
    client: EdgePolyClient,
    logger: Logger,
    marketId: MarketId,
    outcomeId: string,
    priceThreshold: number,
    direction: 'above' | 'below'
  ): ChainBuilder {
    const builder = new ChainBuilder(client, logger)
      .name(`Price Alert: ${direction} ${priceThreshold}`)
      .type('conditional');

    if (direction === 'above') {
      builder.whenPriceAbove(marketId, outcomeId, priceThreshold);
    } else {
      builder.whenPriceBelow(marketId, outcomeId, priceThreshold);
    }

    return builder.thenNotify(`Price ${direction} ${priceThreshold} on market ${marketId}`);
  },
};
