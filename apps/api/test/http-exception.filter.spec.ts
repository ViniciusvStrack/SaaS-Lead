import { BadRequestException, InternalServerErrorException, UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";

import { ApiExceptionFilter } from "../src/http-exception.filter.js";

function response() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  return { response: { status }, status, json };
}

describe("ApiExceptionFilter", () => {
  it("normalizes HTTP errors while retaining safe validation context", () => {
    const result = response();
    new ApiExceptionFilter().catch(new BadRequestException("Invalid timezone"), { switchToHttp: () => ({ getResponse: () => result.response }) } as never);
    expect(result.status).toHaveBeenCalledWith(400);
    expect(result.json).toHaveBeenCalledWith({ statusCode: 400, error: "Bad Request", message: "Invalid timezone" });
  });

  it("redacts secrets, emails and tenant-like IDs from HTTP messages", () => {
    const result = response();
    new ApiExceptionFilter().catch(new UnauthorizedException("token=abc email=user@example.com org=11111111-1111-4111-8111-111111111111"), { switchToHttp: () => ({ getResponse: () => result.response }) } as never);
    expect(result.json).toHaveBeenCalledWith({ statusCode: 401, error: "Unauthorized", message: "token: [redacted] email=[redacted-email] org=[redacted-id]" });
  });

  it("does not expose unexpected error details", () => {
    const result = response();
    new ApiExceptionFilter().catch(new InternalServerErrorException("db password=super-secret stack trace"), { switchToHttp: () => ({ getResponse: () => result.response }) } as never);
    expect(result.json).toHaveBeenCalledWith({ statusCode: 500, error: "Internal Server Error", message: "Request could not be completed" });
    const generic = response();
    new ApiExceptionFilter().catch(new Error("database password=super-secret"), { switchToHttp: () => ({ getResponse: () => generic.response }) } as never);
    expect(generic.json).toHaveBeenCalledWith({ statusCode: 500, error: "INTERNAL_SERVER_ERROR", message: "Request could not be completed" });
  });
});
