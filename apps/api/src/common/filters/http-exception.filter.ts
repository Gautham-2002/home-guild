import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Response } from "express";
import type { ApiResponse, ApiError } from "@kaamwala/shared-types";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let error: ApiError;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === "string") {
        error = { code: "ERROR", message: exceptionResponse };
      } else if (
        typeof exceptionResponse === "object" &&
        exceptionResponse !== null
      ) {
        const r = exceptionResponse as Record<string, unknown>;
        const rawMessage = r["message"];
        error = {
          code: String(r["error"] ?? "ERROR"),
          message: Array.isArray(rawMessage)
            ? (rawMessage as string[]).join(", ")
            : String(rawMessage ?? exception.message),
        };
        if (r["details"] !== undefined) {
          error.details = r["details"] as Record<string, string[]>;
        }
      } else {
        error = { code: "ERROR", message: exception.message };
      }
    } else if (exception instanceof Error) {
      // Log unexpected errors — never leak internals to the client
      process.stderr.write(
        JSON.stringify({
          level: "error",
          msg: "Unhandled exception",
          err: exception.message,
          stack: exception.stack,
        }) + "\n",
      );
      error = {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      };
    } else {
      error = {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
      };
    }

    const body: ApiResponse<null> = {
      data: null,
      error,
      meta: null,
    };

    response.status(status).json(body);
  }
}
