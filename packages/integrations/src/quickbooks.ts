import {
  AccountingProvider,
  ExternalInvoiceInput,
  ExternalInvoiceResult,
  IntegrationCapabilities,
  IntegrationConnection,
} from './index';

/**
 * Intuit-specific HTTP/OAuth behavior is injected here so the rest of Everade
 * never imports or depends on a QuickBooks SDK directly.
 */
export interface QuickBooksClient {
  exchangeAuthorization(input: unknown): Promise<{
    connectionId: string;
    realmId: string;
    connectedByUserId: string;
    scopes: string[];
  }>;
  revoke(connection: IntegrationConnection): Promise<void>;
  ping(connection: IntegrationConnection): Promise<void>;
  createInvoice(
    connection: IntegrationConnection,
    invoice: ExternalInvoiceInput,
  ): Promise<{ id: string; docNumber?: string }>;
  updateInvoice?(
    connection: IntegrationConnection,
    externalInvoiceId: string,
    invoice: ExternalInvoiceInput,
  ): Promise<{ id: string; docNumber?: string }>;
}

export class QuickBooksProvider implements AccountingProvider {
  readonly id = 'quickbooks';
  readonly displayName = 'QuickBooks';
  readonly category = 'ACCOUNTING' as const;
  readonly capabilities: IntegrationCapabilities = {
    read: ['invoice.status'],
    write: ['invoice.create', 'invoice.update'],
    webhooks: ['invoice.changed', 'payment.changed'],
  };

  constructor(private readonly client: QuickBooksClient) {}

  async connect(input: unknown): Promise<IntegrationConnection> {
    const authorization = await this.client.exchangeAuthorization(input);
    return {
      id: authorization.connectionId,
      organizationId: '', // populated by the server/application layer from authenticated tenant context
      providerId: this.id,
      category: this.category,
      status: 'CONNECTED',
      syncMode: 'MANUAL',
      externalAccountId: authorization.realmId,
      scopes: authorization.scopes,
      connectedByUserId: authorization.connectedByUserId,
      connectedAt: new Date().toISOString(),
    };
  }

  async disconnect(connection: IntegrationConnection): Promise<void> {
    await this.client.revoke(connection);
  }

  async healthCheck(connection: IntegrationConnection): Promise<{ ok: boolean; message?: string }> {
    try {
      await this.client.ping(connection);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : 'QuickBooks connection failed' };
    }
  }

  async createInvoice(
    connection: IntegrationConnection,
    invoice: ExternalInvoiceInput,
  ): Promise<ExternalInvoiceResult> {
    try {
      const result = await this.client.createInvoice(connection, invoice);
      return {
        providerId: this.id,
        externalInvoiceId: result.id,
        externalInvoiceNumber: result.docNumber,
        syncStatus: 'SYNCED',
        syncedAt: new Date().toISOString(),
      };
    } catch (error) {
      return {
        providerId: this.id,
        externalInvoiceId: '',
        syncStatus: 'FAILED',
        error: error instanceof Error ? error.message : 'QuickBooks invoice sync failed',
      };
    }
  }

  async updateInvoice(
    connection: IntegrationConnection,
    invoice: ExternalInvoiceInput,
    externalInvoiceId: string,
  ): Promise<ExternalInvoiceResult> {
    if (!this.client.updateInvoice) {
      return {
        providerId: this.id,
        externalInvoiceId,
        syncStatus: 'FAILED',
        error: 'QuickBooks invoice update is not configured',
      };
    }

    try {
      const result = await this.client.updateInvoice(connection, externalInvoiceId, invoice);
      return {
        providerId: this.id,
        externalInvoiceId: result.id,
        externalInvoiceNumber: result.docNumber,
        syncStatus: 'SYNCED',
        syncedAt: new Date().toISOString(),
      };
    } catch (error) {
      return {
        providerId: this.id,
        externalInvoiceId,
        syncStatus: 'FAILED',
        error: error instanceof Error ? error.message : 'QuickBooks invoice update failed',
      };
    }
  }
}
