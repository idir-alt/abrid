export type IntegrationCategory =
  | 'ACCOUNTING'
  | 'PAYMENTS'
  | 'EXPENSE_CARDS'
  | 'CALENDAR'
  | 'EMAIL'
  | 'FILES'
  | 'ESIGN'
  | 'SUPPLIER'
  | 'AI'
  | 'OTHER';

export type IntegrationProviderId =
  | 'quickbooks'
  | 'xero'
  | 'sage'
  | 'freshbooks'
  | 'zoho-books'
  | 'google-calendar'
  | 'outlook-calendar'
  | 'gmail'
  | 'outlook-mail'
  | 'google-drive'
  | 'onedrive'
  | 'dropbox'
  | 'docusign'
  | 'openai'
  | string;

export type SyncMode = 'MANUAL' | 'AUTOMATIC';

export interface IntegrationConnection {
  id: string;
  organizationId: string;
  providerId: IntegrationProviderId;
  category: IntegrationCategory;
  status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR' | 'REAUTH_REQUIRED';
  syncMode?: SyncMode;
  externalAccountId?: string;
  scopes?: string[];
  connectedByUserId: string;
  connectedAt: string;
  lastSyncAt?: string;
  metadata?: Record<string, unknown>;
}

export interface IntegrationCapabilities {
  read?: string[];
  write?: string[];
  webhooks?: string[];
}

export interface IntegrationProvider {
  id: IntegrationProviderId;
  displayName: string;
  category: IntegrationCategory;
  capabilities: IntegrationCapabilities;
  connect(input: unknown): Promise<IntegrationConnection>;
  disconnect(connection: IntegrationConnection): Promise<void>;
  healthCheck(connection: IntegrationConnection): Promise<{ ok: boolean; message?: string }>;
}

export interface ExternalInvoiceInput {
  everadeInvoiceId: string;
  projectId: string;
  customerId: string;
  invoiceNumber?: string;
  issuedAt: string;
  dueAt?: string;
  currency: string;
  lineItems: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    taxable?: boolean;
    externalItemId?: string;
  }>;
  notes?: string;
}

export interface ExternalInvoiceResult {
  providerId: IntegrationProviderId;
  externalInvoiceId: string;
  externalInvoiceNumber?: string;
  syncStatus: 'SYNCED' | 'PENDING' | 'FAILED';
  syncedAt?: string;
  error?: string;
}

export interface AccountingProvider extends IntegrationProvider {
  category: 'ACCOUNTING';
  createInvoice(
    connection: IntegrationConnection,
    invoice: ExternalInvoiceInput,
  ): Promise<ExternalInvoiceResult>;
  updateInvoice?(
    connection: IntegrationConnection,
    invoice: ExternalInvoiceInput,
    externalInvoiceId: string,
  ): Promise<ExternalInvoiceResult>;
  getInvoiceStatus?(
    connection: IntegrationConnection,
    externalInvoiceId: string,
  ): Promise<{ status: string; paid?: boolean; balance?: number }>;
}

export interface ExpenseCardProvider extends IntegrationProvider {
  category: 'EXPENSE_CARDS';
  syncTransactions?(
    connection: IntegrationConnection,
    since?: string,
  ): Promise<Array<{
    externalTransactionId: string;
    employeeId?: string;
    amount: number;
    currency: string;
    vendor?: string;
    occurredAt: string;
    receiptUrl?: string;
    metadata?: Record<string, unknown>;
  }>>;
}

export class IntegrationRegistry {
  private readonly providers = new Map<string, IntegrationProvider>();

  register(provider: IntegrationProvider): void {
    if (this.providers.has(provider.id)) {
      throw new Error(`Integration provider already registered: ${provider.id}`);
    }
    this.providers.set(provider.id, provider);
  }

  get<T extends IntegrationProvider = IntegrationProvider>(providerId: string): T {
    const provider = this.providers.get(providerId);
    if (!provider) throw new Error(`Unknown integration provider: ${providerId}`);
    return provider as T;
  }

  list(category?: IntegrationCategory): IntegrationProvider[] {
    const providers = Array.from(this.providers.values());
    return category ? providers.filter((provider) => provider.category === category) : providers;
  }
}

export const defaultIntegrationRegistry = new IntegrationRegistry();

export * from './quickbooks';
