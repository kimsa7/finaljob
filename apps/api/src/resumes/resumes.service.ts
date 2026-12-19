import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Resume, ResumeCreateInput, ResumeUpdateInput } from '@job1838/contracts';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ResumesService {
  constructor(private readonly prisma: PrismaService) {}

  private async candidateId(userId: string): Promise<string> {
    const candidate = await this.prisma.candidate.findUnique({ where: { userId } });
    if (!candidate) throw new ForbiddenException({ code: 'FORBIDDEN' });
    return candidate.id;
  }

  private serialize(r: {
    id: string;
    candidateId: string;
    name: string;
    headline: string | null;
    sections: unknown;
    isDefault: boolean;
    version: number;
    updatedAt: Date;
  }): Resume {
    return {
      id: r.id,
      candidateId: r.candidateId,
      name: r.name,
      headline: r.headline,
      sections: r.sections as Resume['sections'],
      isDefault: r.isDefault,
      version: r.version,
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  async list(userId: string): Promise<Resume[]> {
    const candidateId = await this.candidateId(userId);
    const rows = await this.prisma.resume.findMany({
      where: { candidateId },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((r) => this.serialize(r));
  }

  async create(userId: string, input: ResumeCreateInput): Promise<Resume> {
    const candidateId = await this.candidateId(userId);
    const created = await this.prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.resume.updateMany({ where: { candidateId }, data: { isDefault: false } });
      }
      return tx.resume.create({
        data: {
          candidateId,
          name: input.name,
          headline: input.headline,
          sections: input.sections as object[],
          isDefault: input.isDefault,
        },
      });
    });
    return this.serialize(created);
  }

  async update(userId: string, resumeId: string, input: ResumeUpdateInput): Promise<Resume> {
    const candidateId = await this.candidateId(userId);
    const existing = await this.prisma.resume.findUnique({ where: { id: resumeId } });
    if (!existing || existing.candidateId !== candidateId) {
      throw new NotFoundException({ code: 'NOT_FOUND' });
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.resume.updateMany({ where: { candidateId }, data: { isDefault: false } });
      }
      return tx.resume.update({
        where: { id: resumeId },
        data: {
          name: input.name,
          headline: input.headline === undefined ? undefined : input.headline,
          sections: input.sections === undefined ? undefined : (input.sections as object[]),
          isDefault: input.isDefault,
          version: { increment: 1 },
        },
      });
    });
    return this.serialize(updated);
  }

  async remove(userId: string, resumeId: string): Promise<void> {
    const candidateId = await this.candidateId(userId);
    const existing = await this.prisma.resume.findUnique({ where: { id: resumeId } });
    if (!existing || existing.candidateId !== candidateId) {
      throw new NotFoundException({ code: 'NOT_FOUND' });
    }
    await this.prisma.resume.delete({ where: { id: resumeId } });
  }
}
