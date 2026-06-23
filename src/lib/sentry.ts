import * as Sentry from "@sentry/react";

export interface ErrorContext {
  userId?: string;
  brandId?: string;
  operationType: string;
  // NEVER include: password, token, emailContent
}

export function initSentry(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN;

  if (!dsn) {
    console.warn("VITE_SENTRY_DSN not set — Sentry will not be initialized");
    return;
  }

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: import.meta.env.MODE === "production" ? 0.2 : 1.0,
  });
}

export function captureError(error: Error, context: ErrorContext): void {
  Sentry.withScope((scope) => {
    if (context.userId) {
      scope.setUser({ id: context.userId });
    }

    if (context.brandId) {
      scope.setTag("brandId", context.brandId);
    }

    scope.setTag("operationType", context.operationType);

    scope.setContext("errorContext", {
      operationType: context.operationType,
      brandId: context.brandId ?? null,
    });

    Sentry.captureException(error);
  });
}
