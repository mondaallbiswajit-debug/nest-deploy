import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Get greeting message' })
  @ApiOkResponse({ description: 'Greeting text', type: String })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('/just-test')
  @ApiOperation({ summary: 'Test endpoint for the CI/CD pipeline' })
  @ApiOkResponse({ description: 'Test message', type: String })
  getMessage(): string {
    return this.appService.getMessage();
  }
}
