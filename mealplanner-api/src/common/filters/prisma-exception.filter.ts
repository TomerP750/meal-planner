import {
  ArgumentsHost,
  Catch,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../../generated/prisma/client';

// Prisma error codes that mean a client mistake, not a server failure.
const httpExceptionByPrismaCode: Record<string, () => HttpException> = {
  // The row to update or delete does not exist.
  P2025: () => new NotFoundException('Resource not found'),
  // A unique column (such as email) already holds this value.
  P2002: () => new ConflictException('Resource already exists'),
};

/**
 * Turns known Prisma errors into HTTP errors, so a missing row is a 404 and a duplicate
 * a 409 instead of a 500. Any other Prisma error goes to Nest's default handler, which
 * logs it and answers a generic 500 without database details.
 * A service that needs a more specific message throws its own HttpException, which never reaches this filter.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(
    error: Prisma.PrismaClientKnownRequestError,
    host: ArgumentsHost,
  ): void {
    const createHttpException = httpExceptionByPrismaCode[error.code];
    super.catch(createHttpException ? createHttpException() : error, host);
  }
}
