import { Catch, HttpException, HttpStatus } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";

const SAFE_MESSAGE = "Request could not be completed";

function sanitizeMessage(value: unknown): string {
  const message = Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").join("; ") : typeof value === "string" ? value : SAFE_MESSAGE;
  return message
    .replace(/bearer\s+[^\s]+/gi, "bearer [redacted]")
    .replace(/(token|secret|password|cookie|authorization)\s*[:=]\s*[^\s,;]+/gi, (_match, key: string) => `${key}: [redacted]`)
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[redacted-email]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, "[redacted-id]")
    .slice(0, 300);
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<{ status: (code: number) => { json: (body: unknown) => void }; }>();
    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const raw = isHttp ? exception.getResponse() : undefined;
    const payload = typeof raw === "object" && raw !== null ? raw as { message?: unknown; error?: unknown; code?: unknown } : undefined;
    const message = !isHttp || status >= 500 ? SAFE_MESSAGE : sanitizeMessage(payload?.message ?? raw);
    const error = typeof payload?.error === "string" && payload.error.length <= 80 ? payload.error : HttpStatus[status] ?? "Error";

    response.status(status).json({
      statusCode: status,
      error,
      message,
      ...(typeof payload?.code === "string" && /^[A-Z0-9_.-]{2,40}$/.test(payload.code) ? { code: payload.code } : {}),
    });
  }
}
