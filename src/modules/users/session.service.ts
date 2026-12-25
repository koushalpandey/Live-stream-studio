import {
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';

import { createHash } from 'crypto';
import { prisma } from '../../config/prisma.client.config.js';
import { TokenService } from './token.service.js';

@Injectable()
export class SessionService {
    constructor(private readonly tokenService: TokenService) { }

    private hashToken(token: string) {
        return createHash('sha256').update(token).digest('hex');
    }

    async createSession(
        userId: string,
        device?: {
            deviceId?: string;
            deviceName?: string;
            deviceType?: string;
        },
    ) {
        const result = await prisma.$transaction(async (tx) => {

            await tx.userSession.deleteMany({
                where: { userId },
            });

            const expiresAt = new Date(
                Date.now() + 30 * 24 * 60 * 60 * 1000,
            );

            const session = await tx.userSession.create({
                data: {
                    userId,
                    deviceId: device?.deviceId,
                    deviceName: device?.deviceName,
                    deviceType: device?.deviceType,
                    expiresAt,
                },
            });

            const accessToken =
                await this.tokenService.generateAccessToken(
                    userId,
                    session.id,
                );

            const refreshToken =
                await this.tokenService.generateRefreshToken(
                    userId,
                    session.id,
                );

            await tx.refreshToken.create({
                data: {
                    tokenHash: this.hashToken(refreshToken),
                    sessionId: session.id,
                    expiresAt,
                },
            });

            return {
                accessToken,
                refreshToken,
                sessionId: session.id,
            };
        }, {
            isolationLevel: 'Serializable',
        });

        return result;
    }

    async refreshSession(refreshToken: string) {
        const payload: any =
            await this.tokenService.verifyRefreshToken(refreshToken);

        if (
            payload.type !== 'refresh' ||
            !payload.sub ||
            !payload.sid
        ) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const tokenHash = this.hashToken(refreshToken);

        const result = await prisma.$transaction(async (tx) => {
            const storedToken = await tx.refreshToken.findUnique({
                where: { tokenHash },
                include: {
                    session: {
                        include: {
                            user: true,
                        },
                    },
                },
            });

            if (!storedToken) {
                return { status: 'invalid' as const };
            }

            const session = storedToken.session;

            if (
                session.id !== payload.sid ||
                session.userId !== payload.sub
            ) {
                return { status: 'invalid' as const };
            }

            // Reused refresh token: session invalidate kar do.
            if (storedToken.usedAt || storedToken.revokedAt) {
                await tx.userSession.deleteMany({
                    where: { id: session.id },
                });

                return { status: 'reuse' as const };
            }

            if (
                storedToken.expiresAt <= new Date() ||
                session.expiresAt <= new Date() ||
                !session.user.isActive
            ) {
                await tx.userSession.deleteMany({
                    where: { id: session.id },
                });

                return { status: 'invalid' as const };
            }

            // Old refresh token ko atomically claim karo.
            const claimed = await tx.refreshToken.updateMany({
                where: {
                    id: storedToken.id,
                    usedAt: null,
                    revokedAt: null,
                },
                data: {
                    usedAt: new Date(),
                },
            });

            if (claimed.count !== 1) {
                await tx.userSession.deleteMany({
                    where: { id: session.id },
                });

                return { status: 'reuse' as const };
            }

            const newAccessToken =
                await this.tokenService.generateAccessToken(
                    session.userId,
                    session.id,
                );

            const newRefreshToken =
                await this.tokenService.generateRefreshToken(
                    session.userId,
                    session.id,
                );

            await tx.refreshToken.create({
                data: {
                    tokenHash: this.hashToken(newRefreshToken),
                    sessionId: session.id,
                    expiresAt: session.expiresAt,
                },
            });

            await tx.userSession.update({
                where: { id: session.id },
                data: { lastSeenAt: new Date() },
            });

            return {
                status: 'success' as const,
                accessToken: newAccessToken,
                refreshToken: newRefreshToken,
            };
        });

        if (result.status !== 'success') {
            throw new UnauthorizedException(
                result.status === 'reuse'
                    ? 'Refresh token reuse detected. Please login again.'
                    : 'Invalid refresh token',
            );
        }

        return {
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
        };
    }

    async logout(userId: string, sessionId: string) {
        await prisma.userSession.deleteMany({
            where: {
                id: sessionId,
                userId,
            },
        });
        console.log("Logged out successfully");

        return { message: 'Logged out successfully' };
    }
}