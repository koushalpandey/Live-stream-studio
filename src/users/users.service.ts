import {
    Injectable,
    UnauthorizedException,
    ConflictException,
} from '@nestjs/common';

import { GoogleTokenDto } from './dto/create.user.dto.js';
import { verifyOAuthToken } from '../utils/google.verify.js';
import { prisma } from '../config/prisma.client.config.js';
import { SessionService } from './session.service.js';

@Injectable()
export class UsersService {
    constructor(
        private readonly sessionService: SessionService,
    ) { }

    async getUsers() {
        return prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                picture: true,
                isActive: true,
            },
        });
    }

    async createUserService(token: GoogleTokenDto) {
        console.log("token", token);

        const profile = await verifyOAuthToken(token);
        console.log("profile", profile);

        const user = await this.findOrCreateGoogleUser({
            sub: profile.googleId!,
            email: profile.email!,
            name: profile.name,
            picture: profile.picture,
            email_verified: profile.email_verified,
        });

        if (!user.isActive) {
            throw new UnauthorizedException('Your account is disabled');
        }

        const tokens = await this.sessionService.createSession(
            user.id,
            {
                deviceId: token.deviceId,
                deviceName: token.deviceName,
                deviceType: token.deviceType,
            },
        );

        return {
            success: true,
            message: 'User login successful',
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    picture: user.picture,
                    emailVerified: user.emailVerified,
                },
                ...tokens,
            },
        };
    }

    async findOrCreateGoogleUser(profile: {
        sub: string;
        email: string;
        name?: string;
        picture?: string;
        email_verified?: boolean;
    }) {
        const {
            sub: googleId,
            email,
            name,
            picture,
            email_verified: emailVerified,
        } = profile;

        if (!email || !googleId || !emailVerified) {
            throw new UnauthorizedException('Invalid Google profile');
        }

        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [
                    { email },
                    { googleId },
                ],
            },
        });

        if (existingUser) {
            if (
                existingUser.googleId &&
                existingUser.googleId !== googleId
            ) {
                throw new ConflictException(
                    'This email is already linked to another Google account',
                );
            }

            return prisma.user.update({
                where: { id: existingUser.id },
                data: {
                    googleId,
                    name: name || existingUser.name,
                    picture: picture || existingUser.picture,
                    emailVerified: true,
                    lastLogin: new Date(),
                },
            });
        }

        try {
            return await prisma.user.create({
                data: {
                    name: name || 'Google User',
                    email,
                    googleId,
                    picture: picture || '',
                    provider: 'google',
                    emailVerified: true,
                    isActive: true,
                    lastLogin: new Date(),
                },
            });
        } catch (error: any) {
            // Concurrent account creation / unique constraint.
            if (error.code === 'P2002') {
                throw new ConflictException(
                    'Account already exists. Please try logging in again.',
                );
            }

            throw error;
        }
    }

    async refreshUserSession(refreshToken: string) {
        return this.sessionService.refreshSession(refreshToken);
    }

    async logoutUser(userId: string, sessionId: string) {
        return this.sessionService.logout(userId, sessionId);
    }

    async getMe(userId: string) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
                picture: true,
                emailVerified: true,
                isActive: true,
                createdAt: true,
            },
        });

        if (!user || !user.isActive) {
            throw new UnauthorizedException('User not found or inactive');
        }

        return user;
    }
}