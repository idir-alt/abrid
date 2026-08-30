export type ActionRisk = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ActionActor {
  userId: string;
  organizationId: string;
  roles: string[];
  permissions: string[];
  source: 'USER' | 'AI' | 'AUTOMATION' | 'INTEGRATION';
}

export interface ActionContext {
  actor: ActionActor;
  requestId: string;
  confirmed?: boolean;
  metadata?: Record<string, unknown>;
}

export interface ActionDefinition<TInput = unknown, TOutput = unknown> {
  name: string;
  description: string;
  requiredPermissions: string[];
  risk: ActionRisk;
  requireConfirmation?: boolean;
  execute(input: TInput, context: ActionContext): Promise<TOutput>;
}

export interface ActionAuditRecord {
  requestId: string;
  actionName: string;
  organizationId: string;
  userId: string;
  source: ActionActor['source'];
  allowed: boolean;
  confirmed: boolean;
  timestamp: string;
  reason?: string;
}

export class ActionGateway {
  private readonly actions = new Map<string, ActionDefinition>();

  constructor(
    private readonly audit?: (record: ActionAuditRecord) => Promise<void> | void,
  ) {}

  register(action: ActionDefinition): void {
    if (this.actions.has(action.name)) {
      throw new Error(`Action already registered: ${action.name}`);
    }
    this.actions.set(action.name, action);
  }

  list(): Array<Pick<ActionDefinition, 'name' | 'description' | 'requiredPermissions' | 'risk' | 'requireConfirmation'>> {
    return Array.from(this.actions.values()).map((action) => ({
      name: action.name,
      description: action.description,
      requiredPermissions: action.requiredPermissions,
      risk: action.risk,
      requireConfirmation: action.requireConfirmation,
    }));
  }

  async run<TInput = unknown, TOutput = unknown>(
    actionName: string,
    input: TInput,
    context: ActionContext,
  ): Promise<TOutput> {
    const action = this.actions.get(actionName) as ActionDefinition<TInput, TOutput> | undefined;
    if (!action) throw new Error(`Unknown action: ${actionName}`);

    const missing = action.requiredPermissions.filter(
      (permission) => !context.actor.permissions.includes(permission),
    );

    if (missing.length > 0) {
      await this.writeAudit(actionName, context, false, `Missing permissions: ${missing.join(', ')}`);
      throw new Error(`Not authorized for action: ${actionName}`);
    }

    if (action.requireConfirmation && !context.confirmed) {
      await this.writeAudit(actionName, context, false, 'Confirmation required');
      throw new Error(`Confirmation required for action: ${actionName}`);
    }

    const output = await action.execute(input, context);
    await this.writeAudit(actionName, context, true);
    return output;
  }

  private async writeAudit(
    actionName: string,
    context: ActionContext,
    allowed: boolean,
    reason?: string,
  ): Promise<void> {
    if (!this.audit) return;
    await this.audit({
      requestId: context.requestId,
      actionName,
      organizationId: context.actor.organizationId,
      userId: context.actor.userId,
      source: context.actor.source,
      allowed,
      confirmed: Boolean(context.confirmed),
      timestamp: new Date().toISOString(),
      reason,
    });
  }
}

export const recommendedEveradeActions = [
  'estimate.create',
  'estimate.update',
  'invoice.create',
  'invoice.sync',
  'project.update',
  'schedule.create',
  'schedule.update',
  'job-note.create',
  'client-message.draft',
  'material.research',
  'expense.attach-receipt',
] as const;
