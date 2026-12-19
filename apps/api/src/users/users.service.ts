import { Injectable, NotFoundException } from '@nestjs/common';
import type { UpdateProfileInput, UserProfile } from '@job1838/contracts';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<UserProfile> {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: { user: true },
    });
    if (!profile) throw new NotFoundException({ code: 'NOT_FOUND' });
    return {
      id: profile.id,
      userId: profile.userId,
      fullName: profile.user.fullName,
      headline: profile.headline,
      city: profile.city,
      locale: profile.user.locale,
      about: profile.about,
      createdAt: profile.createdAt.toISOString(),
    };
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    await this.prisma.$transaction(async (tx) => {
      if (input.fullName || input.locale) {
        await tx.user.update({
          where: { id: userId },
          data: {
            ...(input.fullName ? { fullName: input.fullName } : {}),
            ...(input.locale ? { locale: input.locale } : {}),
          },
        });
      }
      await tx.userProfile.update({
        where: { userId },
        data: {
          headline: input.headline === undefined ? undefined : input.headline,
          city: input.city === undefined ? undefined : input.city,
          about: input.about === undefined ? undefined : input.about,
        },
      });
    });
    return this.getProfile(userId);
  }
}
