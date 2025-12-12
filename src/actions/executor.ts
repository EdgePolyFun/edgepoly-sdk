/**
 * EdgePoly SDK - Action Executor
 * 
 * Executes actions when chain conditions are met.
 */

import type {
  Action,
  ActionType,
  ActionResult,
  ActionParams,
  TradeActionParams,
  HedgeActionParams,
  SplitActionParams,
  NotifyActionParams,
  WebhookActionParams,
  ChainTriggerParams,
  EdgePolyConfig,
  TransactionHash,
} from '../types';
import { EdgePolyError, InsufficientFundsError } from '../types';
import type { Logger } from '../utils/logger';
import type { MarketService } from '../markets/service';

export interface ExecutionContext {
  chainId: string;
  userId: string;
  walletAddress?: string;
  availableBalance: number;
  dryRun?: boolean;
}

export interface ExecutionResult {
  action: Action;
  result: ActionResult;
  duration: number;
  retries: number;
}

export class ActionExecutor {
  private config: EdgePolyConfig;
  private logger: Logger;
  private marketService: MarketService;
  private executionQueue: Array<{ action: Action; context: ExecutionContext }> = [];
  private isProcessing = false;
  private concurrentLimit = 5;

  constructor(config: EdgePolyConfig, logger: Logger, marketService: MarketService) {
    this.config = config;
    this.logger = logger;
    this.marketService = marketService;
  }

  // ============================================================================
  // Public Methods
  // ============================================================================

  /**
   * Execute a single action
   */
  async execute(action: Action, context: ExecutionContext): Promise<ExecutionResult> {
    const startTime = Date.now();
    let retries = 0;
    let result: ActionResult;

    this.logger.info('Executing action', {
      actionId: action.id,
      type: action.type,
      chainId: context.chainId,
    });

    while (retries <= action.maxRetries) {
      try {
        result = await this.executeAction(action, context);
        
        if (result.success) {
          break;
        }

        retries++;
        if (retries <= action.maxRetries) {
          this.logger.warn('Action failed, retrying', {
            actionId: action.id,
            retries,
            error: result.error,
          });
          await this.delay(1000 * Math.pow(2, retries)); // Exponential backoff
        }
      } catch (error) {
        result = {
          success: false,
          error: (error as Error).message,
        };

        retries++;
        if (retries <= action.maxRetries) {
          await this.delay(1000 * Math.pow(2, retries));
        }
      }
    }

    const duration = Date.now() - startTime;

    // Update action state
    action.executed = result!.success;
    action.executedAt = new Date();
    action.result = result!;
    action.retryCount = retries;

    this.logger.info('Action execution completed', {
      actionId: action.id,
      success: result!.success,
      duration,
      retries,
    });

    return {
      action,
      result: result!,
      duration,
      retries,
    };
  }

  /**
   * Execute multiple actions in sequence
   */
  async executeSequence(
    actions: Action[],
    context: ExecutionContext
  ): Promise<ExecutionResult[]> {
    const results: ExecutionResult[] = [];

    for (const action of actions) {
      const result = await this.execute(action, context);
      results.push(result);

      // Stop on failure unless it's a notification
      if (!result.result.success && action.type !== 'notify') {
        this.logger.warn('Stopping sequence due to action failure', {
          actionId: action.id,
        });
        break;
      }
    }

    return results;
  }

  /**
   * Execute multiple actions in parallel
   */
  async executeParallel(
    actions: Action[],
    context: ExecutionContext
  ): Promise<ExecutionResult[]> {
    const batches: Action[][] = [];
    
    for (let i = 0; i < actions.length; i += this.concurrentLimit) {
      batches.push(actions.slice(i, i + this.concurrentLimit));
    }

    const results: ExecutionResult[] = [];

    for (const batch of batches) {
      const batchResults = await Promise.all(
        batch.map(action => this.execute(action, context))
      );
      results.push(...batchResults);
    }

    return results;
  }

  /**
   * Simulate action execution (dry run)
   */
  async simulate(action: Action, context: ExecutionContext): Promise<ActionResult> {
    return this.executeAction(action, { ...context, dryRun: true });
  }

  // ============================================================================
  // Action Handlers
  // ============================================================================

  private async executeAction(action: Action, context: ExecutionContext): Promise<ActionResult> {
    switch (action.type) {
      case 'buy':
      case 'sell':
      case 'close_position':
        return this.executeTrade(action.params as TradeActionParams, context);

      case 'hedge':
        return this.executeHedge(action.params as HedgeActionParams, context);

      case 'split':
        return this.executeSplit(action.params as SplitActionParams, context);

      case 'notify':
        return this.executeNotify(action.params as NotifyActionParams, context);

      case 'webhook':
        return this.executeWebhook(action.params as WebhookActionParams, context);

      case 'chain_trigger':
        return this.executeChainTrigger(action.params as ChainTriggerParams, context);

      default:
        return {
          success: false,
          error: `Unknown action type: ${action.type}`,
        };
    }
  }

  private async executeTrade(
    params: TradeActionParams,
    context: ExecutionContext
  ): Promise<ActionResult> {
    // Calculate order size
    let orderSize = params.size || 0;
    let orderAmount = params.amount || 0;

    if (params.percentage) {
      orderAmount = context.availableBalance * (params.percentage / 100);
    }

    // Validate balance
    if (orderAmount > context.availableBalance) {
      throw new InsufficientFundsError(orderAmount, context.availableBalance);
    }

    if (context.dryRun) {
      return {
        success: true,
        orderId: 'dry-run-order',
        filledAmount: orderAmount || orderSize * 0.5,
        averagePrice: 0.5,
        fees: orderAmount * 0.001,
        metadata: { dryRun: true },
      };
    }

    // In production, this would call the actual trading API
    // For SDK, we simulate or call the EdgePoly API
    try {
      const response = await fetch(`${this.config.baseUrl}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.config.apiKey,
        },
        body: JSON.stringify({
          marketId: params.marketId,
          outcomeId: params.outcomeId,
          side: params.type === 'buy' ? 'buy' : 'sell',
          orderType: params.orderType,
          size: orderSize,
          amount: orderAmount,
          limitPrice: params.limitPrice,
          slippage: params.slippage,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new EdgePolyError(error.message, 'TRADE_ERROR', error);
      }

      const order = await response.json();

      return {
        success: true,
        transactionHash: order.transactionHash as TransactionHash,
        orderId: order.id,
        filledAmount: order.filledAmount,
        averagePrice: order.averagePrice,
        fees: order.fees,
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  private async executeHedge(
    params: HedgeActionParams,
    context: ExecutionContext
  ): Promise<ActionResult> {
    // Get source position value
    const sourcePosition = await this.marketService.getPosition(params.sourceMarketId);
    
    if (!sourcePosition) {
      return {
        success: false,
        error: 'No source position found to hedge',
      };
    }

    const positionValue = Math.abs(sourcePosition.size * sourcePosition.currentPrice);
    const hedgeAmount = Math.min(
      positionValue * params.hedgeRatio,
      params.maxAllocation
    );

    if (context.dryRun) {
      return {
        success: true,
        metadata: {
          dryRun: true,
          hedgeAmount,
          hedgeRatio: params.hedgeRatio,
        },
      };
    }

    // Execute hedge trade on target market
    const hedgeResult = await this.executeTrade(
      {
        type: sourcePosition.side === 'buy' ? 'sell' : 'buy',
        marketId: params.targetMarketId,
        outcomeId: 'opposite', // Would need actual outcome ID
        orderType: 'market',
        amount: hedgeAmount,
        slippage: 0.03,
      },
      context
    );

    return {
      ...hedgeResult,
      metadata: {
        ...hedgeResult.metadata,
        hedgeAmount,
        hedgeRatio: params.hedgeRatio,
        sourceMarket: params.sourceMarketId,
        targetMarket: params.targetMarketId,
      },
    };
  }

  private async executeSplit(
    params: SplitActionParams,
    context: ExecutionContext
  ): Promise<ActionResult> {
    if (params.sourceAmount > context.availableBalance) {
      throw new InsufficientFundsError(params.sourceAmount, context.availableBalance);
    }

    const results: ActionResult[] = [];
    const errors: string[] = [];

    for (const target of params.targets) {
      const amount = params.sourceAmount * (target.percentage / 100);

      try {
        const result = await this.executeTrade(
          {
            type: 'buy',
            marketId: target.marketId,
            outcomeId: target.outcomeId,
            orderType: target.orderType,
            amount,
            limitPrice: target.limitPrice,
          },
          { ...context, availableBalance: amount }
        );

        results.push(result);

        if (!result.success) {
          errors.push(`${target.marketId}: ${result.error}`);
        }
      } catch (error) {
        errors.push(`${target.marketId}: ${(error as Error).message}`);
      }
    }

    return {
      success: errors.length === 0,
      error: errors.length > 0 ? errors.join('; ') : undefined,
      metadata: {
        totalTargets: params.targets.length,
        successfulTargets: results.filter(r => r.success).length,
        totalAllocated: params.sourceAmount,
      },
    };
  }

  private async executeNotify(
    params: NotifyActionParams,
    context: ExecutionContext
  ): Promise<ActionResult> {
    try {
      const response = await fetch(`${this.config.baseUrl}/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.config.apiKey,
        },
        body: JSON.stringify({
          chainId: context.chainId,
          userId: context.userId,
          channels: params.channels,
          message: params.message,
          severity: params.severity,
          includeDetails: params.includeDetails,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send notification');
      }

      return {
        success: true,
        metadata: {
          channels: params.channels,
          message: params.message,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  private async executeWebhook(
    params: WebhookActionParams,
    context: ExecutionContext
  ): Promise<ActionResult> {
    try {
      const response = await fetch(params.url, {
        method: params.method,
        headers: {
          'Content-Type': 'application/json',
          ...params.headers,
        },
        body: params.method !== 'GET' ? JSON.stringify({
          ...params.body,
          chainId: context.chainId,
          timestamp: new Date().toISOString(),
        }) : undefined,
      });

      if (!response.ok && params.retryOnFailure) {
        throw new Error(`Webhook failed with status ${response.status}`);
      }

      const responseData = await response.json().catch(() => ({}));

      return {
        success: true,
        metadata: {
          url: params.url,
          status: response.status,
          response: responseData,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  private async executeChainTrigger(
    params: ChainTriggerParams,
    context: ExecutionContext
  ): Promise<ActionResult> {
    try {
      const endpoint = `/chains/${params.targetChainId}/${params.action}`;
      
      const response = await fetch(`${this.config.baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.config.apiKey,
        },
        body: JSON.stringify({
          triggeredBy: context.chainId,
          context: params.passContext ? {
            sourceChainId: context.chainId,
            userId: context.userId,
          } : undefined,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to ${params.action} chain ${params.targetChainId}`);
      }

      return {
        success: true,
        metadata: {
          targetChainId: params.targetChainId,
          action: params.action,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
      };
    }
  }

  // ============================================================================
  // Helpers
  // ============================================================================

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
