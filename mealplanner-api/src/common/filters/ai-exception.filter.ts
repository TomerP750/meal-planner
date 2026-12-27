import {
  ArgumentsHost,
  BadGatewayException,
  Catch,
  HttpException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import {
  AiBudgetExceededError,
  AiError,
  AiModelError,
  AiOutputError,
} from '@nestjs/ai';

const LLM_UNAVAILABLE_MESSAGE =
  'The meal plan generator is unavailable right now. Try again in a few minutes.';
const LLM_INVALID_ANSWER_MESSAGE =
  'The meal plan generator returned an invalid plan. Try again.';

/**
 * Turns LLM call failures from @nestjs/ai into HTTP errors: the provider down, timed out
 * or over budget is a 503, an answer that does not match the schema a 502. Any other
 * AiError (such as a configuration mistake) goes to Nest's default handler as a 500.
 * Only the error's class name is logged: a raw provider error may hold request details.
 * A service that handles an AiError itself (for example to retry) never reaches this filter.
 */
@Catch(AiError)
export class AiExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(AiExceptionFilter.name);

  catch(error: AiError, host: ArgumentsHost): void {
    this.logger.warn(`LLM call failed: ${error.name}`);
    super.catch(toHttpException(error) ?? error, host);
  }
}

function toHttpException(error: AiError): HttpException | undefined {
  if (error instanceof AiModelError || error instanceof AiBudgetExceededError) {
    return new ServiceUnavailableException(LLM_UNAVAILABLE_MESSAGE);
  }
  if (error instanceof AiOutputError) {
    return new BadGatewayException(LLM_INVALID_ANSWER_MESSAGE);
  }
  return undefined;
}
