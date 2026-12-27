import { ruleViolation } from '../errors/appError';

/** A single business rule. It returns a message when broken, or null when satisfied. */
export interface BusinessRule<TContext> {
  code: string;
  evaluate: (context: TContext) => string | null | Promise<string | null>;
}

export interface RuleViolation {
  code: string;
  message: string;
}

export const findRuleViolations = async <TContext>(
  rules: BusinessRule<TContext>[],
  context: TContext,
): Promise<RuleViolation[]> => {
  const results = await Promise.all(
    rules.map(async ({ code, evaluate }) => ({ code, message: await evaluate(context) })),
  );
  return results.filter((result): result is RuleViolation => result.message !== null);
};

/** Throws one 422 error that lists every broken rule, so the user can fix them together. */
export const enforceRules = async <TContext>(
  rules: BusinessRule<TContext>[],
  context: TContext,
): Promise<void> => {
  const violations = await findRuleViolations(rules, context);
  if (violations.length > 0) {
    throw ruleViolation(violations.map(({ message }) => message).join(' '), violations);
  }
};
