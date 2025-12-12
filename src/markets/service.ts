/**
 * EdgePoly SDK - Market Service
 * 
 * Provides access to Polymarket data and real-time market information.
 */

import type {
  Market,
  MarketId,
  MarketPrice,
  OrderBook,
  Position,
  Trade,
  EdgePolyConfig,
} from '../types';
import { MarketNotFoundError, EdgePolyError } from '../types';
import type { Logger } from '../utils/logger';

export interface MarketQuery {
  category?: string;
  tags?: string[];
  resolved?: boolean;
  minVolume?: number;
  minLiquidity?: number;
  search?: string;
  sortBy?: 'volume' | 'liquidity' | 'endDate' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface MarketStats {
  totalMarkets: number;
  activeMarkets: number;
  totalVolume: number;
  volume24h: number;
  totalLiquidity: number;
}

export class MarketService {
  private config: EdgePolyConfig;
  private logger: Logger;
  private marketCache: Map<MarketId, { market: Market; expiry: number }> = new Map();
  private priceCache: Map<string, { price: number; expiry: number }> = new Map();
  private cacheTimeout = 30000; // 30 seconds

  constructor(config: EdgePolyConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;
  }

  // ============================================================================
  // Market Data
  // ============================================================================

  /**
   * Get a market by ID
   */
  async getMarket(marketId: MarketId): Promise<Market> {
    // Check cache
    const cached = this.marketCache.get(marketId);
    if (cached && cached.expiry > Date.now()) {
      return cached.market;
    }

    const market = await this.request<Market>(`/markets/${marketId}`);
    
    if (!market) {
      throw new MarketNotFoundError(marketId);
    }

    // Cache the result
    this.marketCache.set(marketId, {
      market,
      expiry: Date.now() + this.cacheTimeout,
    });

    return market;
  }

  /**
   * Get multiple markets by IDs
   */
  async getMarkets(marketIds: MarketId[]): Promise<Market[]> {
    const results = await Promise.all(
      marketIds.map(id => this.getMarket(id).catch(() => null))
    );
    return results.filter((m): m is Market => m !== null);
  }

  /**
   * Query markets with filters
   */
  async queryMarkets(query: MarketQuery): Promise<Market[]> {
    const params = new URLSearchParams();
    
    if (query.category) params.set('category', query.category);
    if (query.tags) params.set('tags', query.tags.join(','));
    if (query.resolved !== undefined) params.set('resolved', String(query.resolved));
    if (query.minVolume) params.set('minVolume', String(query.minVolume));
    if (query.minLiquidity) params.set('minLiquidity', String(query.minLiquidity));
    if (query.search) params.set('search', query.search);
    if (query.sortBy) params.set('sortBy', query.sortBy);
    if (query.sortOrder) params.set('sortOrder', query.sortOrder);
    if (query.limit) params.set('limit', String(query.limit));
    if (query.offset) params.set('offset', String(query.offset));

    return this.request<Market[]>(`/markets?${params.toString()}`);
  }

  /**
   * Search markets by query string
   */
  async searchMarkets(searchQuery: string, limit = 20): Promise<Market[]> {
    return this.queryMarkets({ search: searchQuery, limit });
  }

  /**
   * Get trending markets
   */
  async getTrendingMarkets(limit = 10): Promise<Market[]> {
    return this.request<Market[]>(`/markets/trending?limit=${limit}`);
  }

  /**
   * Get featured markets
   */
  async getFeaturedMarkets(): Promise<Market[]> {
    return this.request<Market[]>('/markets/featured');
  }

  /**
   * Get markets by category
   */
  async getMarketsByCategory(category: string, limit = 50): Promise<Market[]> {
    return this.queryMarkets({ category, limit });
  }

  /**
   * Get recently resolved markets
   */
  async getResolvedMarkets(limit = 20): Promise<Market[]> {
    return this.queryMarkets({
      resolved: true,
      sortBy: 'endDate',
      sortOrder: 'desc',
      limit,
    });
  }

  /**
   * Get market statistics
   */
  async getStats(): Promise<MarketStats> {
    return this.request<MarketStats>('/markets/stats');
  }

  // ============================================================================
  // Price Data
  // ============================================================================

  /**
   * Get current price for a market outcome
   */
  async getPrice(marketId: MarketId, outcomeId: string): Promise<number> {
    const cacheKey = `${marketId}:${outcomeId}`;
    const cached = this.priceCache.get(cacheKey);
    
    if (cached && cached.expiry > Date.now()) {
      return cached.price;
    }

    const market = await this.getMarket(marketId);
    const outcome = market.outcomes.find(o => o.id === outcomeId);

    if (!outcome) {
      throw new EdgePolyError(
        `Outcome ${outcomeId} not found in market ${marketId}`,
        'OUTCOME_NOT_FOUND'
      );
    }

    this.priceCache.set(cacheKey, {
      price: outcome.price,
      expiry: Date.now() + 5000, // 5 seconds for price data
    });

    return outcome.price;
  }

  /**
   * Get price history for a market outcome
   */
  async getPriceHistory(
    marketId: MarketId,
    outcomeId: string,
    options: {
      from?: Date;
      to?: Date;
      interval?: '1m' | '5m' | '15m' | '1h' | '4h' | '1d';
    } = {}
  ): Promise<MarketPrice[]> {
    const params = new URLSearchParams();
    params.set('outcomeId', outcomeId);
    if (options.from) params.set('from', options.from.toISOString());
    if (options.to) params.set('to', options.to.toISOString());
    if (options.interval) params.set('interval', options.interval);

    return this.request<MarketPrice[]>(`/markets/${marketId}/prices?${params.toString()}`);
  }

  /**
   * Get order book for a market
   */
  async getOrderBook(marketId: MarketId, outcomeId: string): Promise<OrderBook> {
    return this.request<OrderBook>(`/markets/${marketId}/orderbook?outcomeId=${outcomeId}`);
  }

  /**
   * Get recent trades for a market
   */
  async getTrades(marketId: MarketId, limit = 50): Promise<Trade[]> {
    return this.request<Trade[]>(`/markets/${marketId}/trades?limit=${limit}`);
  }

  // ============================================================================
  // Position Data
  // ============================================================================

  /**
   * Get user's position in a market
   */
  async getPosition(marketId: MarketId): Promise<Position | null> {
    try {
      return await this.request<Position>(`/positions/${marketId}`);
    } catch {
      return null;
    }
  }

  /**
   * Get all user positions
   */
  async getPositions(): Promise<Position[]> {
    return this.request<Position[]>('/positions');
  }

  /**
   * Get positions for specific markets
   */
  async getPositionsForMarkets(marketIds: MarketId[]): Promise<Map<MarketId, Position>> {
    const positions = await Promise.all(
      marketIds.map(async id => ({ id, position: await this.getPosition(id) }))
    );

    const positionMap = new Map<MarketId, Position>();
    for (const { id, position } of positions) {
      if (position) {
        positionMap.set(id, position);
      }
    }

    return positionMap;
  }

  // ============================================================================
  // Market Analysis
  // ============================================================================

  /**
   * Calculate implied probability from price
   */
  impliedProbability(price: number): number {
    return Math.max(0, Math.min(1, price));
  }

  /**
   * Calculate odds from price
   */
  priceToOdds(price: number): { decimal: number; fractional: string; american: number } {
    if (price <= 0 || price >= 1) {
      throw new Error('Price must be between 0 and 1 exclusive');
    }

    const decimal = 1 / price;
    const american = price >= 0.5 
      ? -(price / (1 - price)) * 100 
      : ((1 - price) / price) * 100;

    // Calculate fractional
    const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
    const fractionalValue = (1 - price) / price;
    const precision = 100;
    const numerator = Math.round(fractionalValue * precision);
    const denominator = precision;
    const divisor = gcd(numerator, denominator);
    const fractional = `${numerator / divisor}/${denominator / divisor}`;

    return {
      decimal: Math.round(decimal * 100) / 100,
      fractional,
      american: Math.round(american),
    };
  }

  /**
   * Calculate expected value
   */
  expectedValue(probability: number, winAmount: number, lossAmount: number): number {
    return (probability * winAmount) - ((1 - probability) * lossAmount);
  }

  /**
   * Calculate break-even probability
   */
  breakEvenProbability(price: number): number {
    // Accounting for ~2% fees
    const feeMultiplier = 1.02;
    return price * feeMultiplier;
  }

  /**
   * Calculate potential profit/loss
   */
  calculatePnL(
    entryPrice: number,
    size: number,
    currentPrice: number,
    side: 'buy' | 'sell'
  ): { unrealizedPnl: number; percentChange: number } {
    const priceDiff = side === 'buy' 
      ? currentPrice - entryPrice 
      : entryPrice - currentPrice;
    
    const unrealizedPnl = priceDiff * size;
    const percentChange = (priceDiff / entryPrice) * 100;

    return { unrealizedPnl, percentChange };
  }

  /**
   * Estimate slippage for a given order size
   */
  async estimateSlippage(
    marketId: MarketId,
    outcomeId: string,
    size: number,
    side: 'buy' | 'sell'
  ): Promise<{ slippage: number; estimatedPrice: number; impact: number }> {
    const orderBook = await this.getOrderBook(marketId, outcomeId);
    const orders = side === 'buy' ? orderBook.asks : orderBook.bids;
    
    let remainingSize = size;
    let totalCost = 0;

    for (const order of orders) {
      const fillSize = Math.min(remainingSize, order.size);
      totalCost += fillSize * order.price;
      remainingSize -= fillSize;

      if (remainingSize <= 0) break;
    }

    const estimatedPrice = totalCost / size;
    const slippage = Math.abs(estimatedPrice - orderBook.midPrice) / orderBook.midPrice;
    const impact = slippage * 100;

    return { slippage, estimatedPrice, impact };
  }

  // ============================================================================
  // Categories & Tags
  // ============================================================================

  /**
   * Get available market categories
   */
  async getCategories(): Promise<string[]> {
    return this.request<string[]>('/markets/categories');
  }

  /**
   * Get popular tags
   */
  async getPopularTags(limit = 20): Promise<Array<{ tag: string; count: number }>> {
    return this.request<Array<{ tag: string; count: number }>>(`/markets/tags?limit=${limit}`);
  }

  // ============================================================================
  // Cache Management
  // ============================================================================

  /**
   * Clear all caches
   */
  clearCache(): void {
    this.marketCache.clear();
    this.priceCache.clear();
    this.logger.debug('Market cache cleared');
  }

  /**
   * Prefetch markets for faster access
   */
  async prefetch(marketIds: MarketId[]): Promise<void> {
    await Promise.all(marketIds.map(id => this.getMarket(id)));
    this.logger.debug('Markets prefetched', { count: marketIds.length });
  }

  // ============================================================================
  // HTTP Request Helper
  // ============================================================================

  private async request<T>(endpoint: string): Promise<T> {
    const url = `${this.config.baseUrl}${endpoint}`;

    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.config.apiKey,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new EdgePolyError(
        error.message || `HTTP ${response.status}`,
        error.code || 'HTTP_ERROR',
        { status: response.status, ...error }
      );
    }

    return response.json();
  }
}
