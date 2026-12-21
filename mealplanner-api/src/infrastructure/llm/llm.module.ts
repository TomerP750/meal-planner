import { AiModule } from '@nestjs/ai';
import { Module } from '@nestjs/common';
import { LlmConfig } from './llm.config';

// Wraps the LLM provider (Anthropic, through @nestjs/ai). Features that call the LLM
// import this module and inject AiService; tests replace the model with FakeModel.
// forRootAsync, not forRoot: LlmConfig reads the API key through ConfigService
// (validated by envSchema), which exists only once Nest has created its providers.
@Module({
  imports: [AiModule.forRootAsync({ useClass: LlmConfig })],
  exports: [AiModule],
})
export class LlmModule {}
