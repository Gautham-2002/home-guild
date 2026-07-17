import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import type { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import type { Request, Response } from "express";

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const { method, url } = request;
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const ms = Date.now() - start;
          process.stdout.write(
            JSON.stringify({
              level: "info",
              method,
              url,
              statusCode: response.statusCode,
              ms,
              msg: "Request completed",
            }) + "\n",
          );
        },
        error: () => {
          const ms = Date.now() - start;
          process.stdout.write(
            JSON.stringify({
              level: "warn",
              method,
              url,
              statusCode: response.statusCode,
              ms,
              msg: "Request failed",
            }) + "\n",
          );
        },
      }),
    );
  }
}
