import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {

    return 'Hello from multi branch pipeline World! modify again';
  }

  getMessage(): string {
    return "hello from automated CL/CD recheck"
  }
}
