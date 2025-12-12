/**
 * EdgePoly SDK - Core Client
 * 
 * Main client for interacting with the EdgePoly platform.
 */

import { EventEmitter } from 'eventemitter3';
import type {
  EdgePolyConfig,
  Chain,
  ChainId,
  Market,
  MarketId,
  Position,
  PortfolioSummary,
  SDKEvent,
  LogEntry,
} from '../types';
import { ChainBuilder } from '../chains/builder';
import { MarketService } from '../markets/service';
import { ConditionEngine } from '../conditions/engine';
import { ActionExecutor } from '../actions/executor';
import { RiskManager } from './risk-manager';
import { Logger } from '../utils/logger';
import { AuthenticationError, EdgePolyError } from '../types';

interface EdgePolyEvents {
  'chain:created': (chain: Chain) => void;
  'chain:updated': (chain: Chain) => void;
  'chain:triggered': (chain: Chain) => void;
  'chain:completed': (chain: Chain) => void;
  'chain:failed': (chain: Chain, error: Error) => void;
  'market:price_update': (marketId: MarketId, price: number) => void;
  'market:resolved': (market: Market) => void;
  'position:updated': (position: Position) => void;
  'error': (error: Error) => void;
  'connected': () => void;
  'disconnected': () => void;
}

export class EdgePolyClient extends EventEmitter<EdgePolyEvents> {
  private config: EdgePolyConfig;
  private logger: Logger;
  private isConnected = false;
  private wsConnection: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;

  // Services
  public readonly markets: MarketService;
  public readonly conditions: ConditionEngine;
  public readonly actions: ActionExecutor;
  public readonly risk: RiskManager;

  // Active chains cache
  private activeChains: Map<ChainId, Chain> = new Map();

  constructor(config: EdgePolyConfig) {
    super();
    this.validateConfig(config);
    this.config = this.normalizeConfig(config);
    this.logger = new Logger(config.logging);

    // Initialize services
    this.markets = new MarketService(this.config, this.logger);
    this.conditions = new ConditionEngine(this.config, this.logger, this.markets);
    this.actions = new ActionExecutor(this.config, this.logger, this.markets);
    this.risk = new RiskManager(this.config, this.logger);

    this.logger.info('EdgePoly SDK initialized', { environment: config.environment });
  }

  // ============================================================================
  // Configuration
  // ============================================================================

  private validateConfig(config: EdgePolyConfig): void {
    if (!config.apiKey) {
      throw new AuthenticationError('API key is required');
    }
    if (!config.environment) {
      throw new EdgePolyError('Environment must be specified', 'CONFIG_ERROR');
    }
  }

  private normalizeConfig(config: EdgePolyConfig): EdgePolyConfig {
    const baseUrls = {
      mainnet: 'https://api.edgepoly.fun',
      testnet: 'https://testnet-api.edgepoly.fun',
    };

    const wsUrls = {
      mainnet: 'wss://ws.edgepoly.fun',
      testnet: 'wss://testnet-ws.edgepoly.fun',
    };

    return {
      ...config,
      baseUrl: config.baseUrl || baseUrls[config.environment],
      wsUrl: config.wsUrl || wsUrls[config.environment],
      timeout: config.timeout || 30000,
      retryAttempts: config.retryAttempts || 3,
      retryDelay: config.retryDelay || 1000,
    };
  }

  // ============================================================================
  // Connection Management
  // ============================================================================

  async connect(): Promise<void> {
    this.logger.info('Connecting to EdgePoly...');

    try {
      // Verify API key
      await this.verifyAuthentication();

      // Establish WebSocket connection for real-time updates
      await this.connectWebSocket();

      this.isConnected = true;
      this.emit('connected');
      this.logger.info('Connected to EdgePoly');
    } catch (error) {
      this.logger.error('Connection failed', { error });
      throw error;
    }
  }

  private async verifyAuthentication(): Promise<void> {
    const response = await this.request<{ valid: boolean; userId: string }>('/auth/verify');
    if (!response.valid) {
      throw new AuthenticationError('Invalid API key');
    }
    this.logger.debug('Authentication verified', { userId: response.userId });
  }

  private async connectWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      const wsUrl = `${this.config.wsUrl}?apiKey=${this.config.apiKey}`;
      
      // Note: In browser environment, use native WebSocket
      // In Node.js, you'd need to use a library like 'ws'
      if (typeof WebSocket !== 'undefined') {
        this.wsConnection = new WebSocket(wsUrl);

        this.wsConnection.onopen = () => {
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          resolve();
        };

        this.wsConnection.onmessage = (event) => {
          this.handleWebSocketMessage(event.data);
        };

        this.wsConnection.onerror = (error) => {
          this.logger.error('WebSocket error', { error });
          reject(error);
        };

        this.wsConnection.onclose = () => {
          this.handleWebSocketClose();
        };
      } else {
        // Fallback for environments without WebSocket
        this.logger.warn('WebSocket not available, real-time updates disabled');
        resolve();
      }
    });
  }

  private handleWebSocketMessage(data: string): void {
    try {
      const event: SDKEvent = JSON.parse(data);
      this.logger.debug('WebSocket message received', { type: event.type });

      switch (event.type) {
        case 'chain:triggered':
          this.emit('chain:triggered', event.data as Chain);
          break;
        case 'chain:completed':
          this.emit('chain:completed', event.data as Chain);
          break;
        case 'market:price_update':
          const priceData = event.data as { marketId: MarketId; price: number };
          this.emit('market:price_update', priceData.marketId, priceData.price);
          break;
        case 'market:resolved':
          this.emit('market:resolved', event.data as Market);
          break;
      }
    } catch (error) {
      this.logger.error('Failed to parse WebSocket message', { error, data });
    }
  }

  private handleWebSocketClose(): void {
    this.stopHeartbeat();
    this.emit('disconnected');

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
      this.logger.info(`Reconnecting in ${delay}ms...`, { attempt: this.reconnectAttempts });
      
      setTimeout(() => {
        this.connectWebSocket().catch((error) => {
          this.logger.error('Reconnection failed', { error });
        });
      }, delay);
    } else {
      this.logger.error('Max reconnection attempts reached');
    }
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.wsConnection?.readyState === WebSocket.OPEN) {
        this.wsConnection.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  async disconnect(): Promise<void> {
    this.stopHeartbeat();
    if (this.wsConnection) {
      this.wsConnection.close();
      this.wsConnection = null;
    }
    this.isConnected = false;
    this.logger.info('Disconnected from EdgePoly');
  }

  // ============================================================================
  // Chain Management
  // ============================================================================

  /**
   * Create a new chain using the fluent builder API
   */
  chain(name: string): ChainBuilder {
    return new ChainBuilder(this, this.logger).name(name);
  }

  /**
   * Deploy a chain to the platform
   */
  async deployChain(chain: Chain): Promise<Chain> {
    this.logger.info('Deploying chain', { chainId: chain.id, name: chain.name });

    // Validate with risk manager
    this.risk.validateChain(chain);

    const deployedChain = await this.request<Chain>('/chains', {
      method: 'POST',
      body: chain,
    });

    this.activeChains.set(deployedChain.id, deployedChain);
    this.emit('chain:created', deployedChain);

    return deployedChain;
  }

  /**
   * Get all chains for the current user
   */
  async getChains(): Promise<Chain[]> {
    return this.request<Chain[]>('/chains');
  }

  /**
   * Get a specific chain by ID
   */
  async getChain(chainId: ChainId): Promise<Chain> {
    return this.request<Chain>(`/chains/${chainId}`);
  }

  /**
   * Update an existing chain
   */
  async updateChain(chainId: ChainId, updates: Partial<Chain>): Promise<Chain> {
    const updatedChain = await this.request<Chain>(`/chains/${chainId}`, {
      method: 'PATCH',
      body: updates,
    });

    this.activeChains.set(chainId, updatedChain);
    this.emit('chain:updated', updatedChain);

    return updatedChain;
  }

  /**
   * Pause an active chain
   */
  async pauseChain(chainId: ChainId): Promise<Chain> {
    return this.updateChain(chainId, { status: 'paused' });
  }

  /**
   * Resume a paused chain
   */
  async resumeChain(chainId: ChainId): Promise<Chain> {
    return this.updateChain(chainId, { status: 'active' });
  }

  /**
   * Cancel a chain permanently
   */
  async cancelChain(chainId: ChainId): Promise<Chain> {
    return this.updateChain(chainId, { status: 'cancelled' });
  }

  /**
   * Delete a chain
   */
  async deleteChain(chainId: ChainId): Promise<void> {
    await this.request(`/chains/${chainId}`, { method: 'DELETE' });
    this.activeChains.delete(chainId);
  }

  // ============================================================================
  // Portfolio Management
  // ============================================================================

  /**
   * Get current portfolio summary
   */
  async getPortfolio(): Promise<PortfolioSummary> {
    return this.request<PortfolioSummary>('/portfolio');
  }

  /**
   * Get all open positions
   */
  async getPositions(): Promise<Position[]> {
    return this.request<Position[]>('/positions');
  }

  /**
   * Get position for a specific market
   */
  async getPosition(marketId: MarketId): Promise<Position | null> {
    try {
      return await this.request<Position>(`/positions/${marketId}`);
    } catch {
      return null;
    }
  }

  // ============================================================================
  // HTTP Request Helper
  // ============================================================================

  async request<T>(
    endpoint: string,
    options: {
      method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
      body?: unknown;
      headers?: Record<string, string>;
    } = {}
  ): Promise<T> {
    const { method = 'GET', body, headers = {} } = options;
    const url = `${this.config.baseUrl}${endpoint}`;

    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-API-Key': this.config.apiKey,
      ...headers,
    };

    if (this.config.apiSecret) {
      requestHeaders['X-API-Secret'] = this.config.apiSecret;
    }

    const requestOptions: RequestInit = {
      method,
      headers: requestHeaders,
    };

    if (body && method !== 'GET') {
      requestOptions.body = JSON.stringify(body);
    }

    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt <= (this.config.retryAttempts || 3); attempt++) {
      try {
        const response = await fetch(url, requestOptions);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new EdgePolyError(
            errorData.message || `HTTP ${response.status}`,
            errorData.code || 'HTTP_ERROR',
            { status: response.status, ...errorData }
          );
        }

        return await response.json();
      } catch (error) {
        lastError = error as Error;
        
        if (attempt < (this.config.retryAttempts || 3)) {
          const delay = (this.config.retryDelay || 1000) * Math.pow(2, attempt);
          this.logger.warn(`Request failed, retrying in ${delay}ms`, { attempt, error });
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError;
  }

  // ============================================================================
  // Utilities
  // ============================================================================

  /**
   * Check if the client is connected
   */
  get connected(): boolean {
    return this.isConnected;
  }

  /**
   * Get the current configuration
   */
  getConfig(): Readonly<EdgePolyConfig> {
    return { ...this.config };
  }

  /**
   * Subscribe to market price updates
   */
  subscribeToMarket(marketId: MarketId): void {
    if (this.wsConnection?.readyState === WebSocket.OPEN) {
      this.wsConnection.send(JSON.stringify({
        type: 'subscribe',
        channel: 'market',
        marketId,
      }));
    }
  }

  /**
   * Unsubscribe from market price updates
   */
  unsubscribeFromMarket(marketId: MarketId): void {
    if (this.wsConnection?.readyState === WebSocket.OPEN) {
      this.wsConnection.send(JSON.stringify({
        type: 'unsubscribe',
        channel: 'market',
        marketId,
      }));
    }
  }
}
