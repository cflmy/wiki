import { randomUUID } from 'node:crypto';

export type WikiErrorCode =
  | 'wiki.invalid_argument'
  | 'wiki.document_not_found'
  | 'wiki.project_unknown'
  | 'wiki.status_unknown'
  | 'wiki.query_limit'
  | 'wiki.response_limit'
  | 'wiki.snapshot_mismatch'
  | 'wiki.source_unavailable'
  | 'wiki.authority_conflict'
  | 'wiki.rate_limited'
  | 'wiki.source_denied'
  | 'wiki.search_failed';

export interface WikiErrorBody {
  code: WikiErrorCode;
  message: string;
  reason: string;
  suggestion?: string;
  request_id: string;
  snapshot_id?: string;
}

export class WikiError extends Error {
  readonly code: WikiErrorCode;
  readonly reason: string;
  readonly suggestion?: string;
  readonly requestId: string;

  constructor(
    code: WikiErrorCode,
    message: string,
    reason: string,
    suggestion?: string,
    requestId = randomUUID(),
  ) {
    super(message);
    this.name = 'WikiError';
    this.code = code;
    this.reason = reason;
    this.suggestion = suggestion;
    this.requestId = requestId;
  }

  toBody(snapshotId?: string): WikiErrorBody {
    return {
      code: this.code,
      message: this.message,
      reason: this.reason,
      ...(this.suggestion ? { suggestion: this.suggestion } : {}),
      request_id: this.requestId,
      ...(snapshotId ? { snapshot_id: snapshotId } : {}),
    };
  }
}

export function toolError(error: unknown, snapshotId: string) {
  const wikiError =
    error instanceof WikiError
      ? error
      : new WikiError(
          'wiki.search_failed',
          'The tool call failed.',
          error instanceof Error ? error.message : String(error),
          'Retry once with a narrower request; if it persists, report the request_id to the Wiki maintainer.',
        );

  return {
    isError: true as const,
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify({ error: wikiError.toBody(snapshotId) }),
      },
    ],
  };
}

export function toolJson(value: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(value),
      },
    ],
  };
}
