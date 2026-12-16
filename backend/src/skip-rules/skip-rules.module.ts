import { Module } from '@nestjs/common';
import { SkipRulesController } from './skip-rules.controller.js';
import { SkipRulesService } from './skip-rules.service.js';

@Module({
  controllers: [SkipRulesController],
  providers: [SkipRulesService]
})
export class SkipRulesModule {}
