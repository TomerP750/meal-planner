import { createAnthropic } from '@ai-sdk/anthropic';
import type { AiModelPricing, AiModuleOptions, AiOptionsFactory, AiUsageEvent } from '@nestjs/ai';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.schemas';

const MODEL_ID = 'claude-haiku-5-5';

// USD per million tokens, used only to report each call's cost in the usage log.
const MODEL_PRICING: AiModelPricing = { input: 0.1, output: 0.5 };

// One attempt may take this long; a generated week is a single structured answer.
const CALL_TIMEOUT = '45s';

// Attempts per call, the first included, for provider failures (429, 5xx, timeouts).
// Invalid plans are retried separately, with feedback, by the generator.
const CALL_ATTEMPTS = 2;
const MAX_OUTPUT_TOKENS = 8000;

/**
 * Builds the LLM client's settings from the environment: the `default` model, its
 * timeout and retries, and a usage log. Nest calls `createAiOptions()` once at startup,
 * the way a Spring @Configuration class provides a @Bean.
 */
@Injectable()
export class LlmConfig implements AiOptionsFactory {
  private readonly logger = new Logger(LlmConfig.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  createAiOptions(): AiModuleOptions {
    const anthropic = createAnthropic({ apiKey: this.config.get('ANTHROPIC_API_KEY', { infer: true }) });

    return {
      models: {
        default: { model: anthropic(MODEL_ID), pricing: MODEL_PRICING },
      },
      defaults: {
        timeout: CALL_TIMEOUT,
        retry: { attempts: CALL_ATTEMPTS },
        maxOutputTokens: MAX_OUTPUT_TOKENS,
      },
      onUsage: (event) => this.logUsage(event),
    };
  }

  // Token counts and cost only: never the prompt, the answer or any header.
  private logUsage(event: AiUsageEvent): void {
    const cost = event.cost === undefined ? 'n/a' : `$${event.cost.toFixed(5)}`;
    this.logger.log(
      `${event.label ?? 'llm'} ${event.model.modelId} attempt ${event.attempt}: ` +
        `${event.usage.inputTokens} in / ${event.usage.outputTokens} out, ${cost}, ${event.durationMs} ms`,
    );
  }
}
