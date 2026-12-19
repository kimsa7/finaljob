import { HttpException, Injectable, PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

/** Contracts-first validation: zod schemas from @job1838/contracts are the source of truth. */
@Injectable()
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new HttpException(
        {
          code: 'VALIDATION_FAILED',
          details: result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        },
        422,
      );
    }
    return result.data;
  }
}
