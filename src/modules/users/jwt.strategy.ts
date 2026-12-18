import {
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';

import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { prisma } from '../../config/prisma.client.config.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor() {
        const secret = process.env.JWT_ACCESS_SECRET;

        if (!secret) {
            throw new Error('JWT_ACCESS_SECRET is missing');
        }

        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: secret,
            issuer: 'my-api',
            audience: 'my-mobile-app',
            algorithms: ['HS256'],
        });
    }

    async validate(payload: any) {
        if (
            payload.type !== 'access' ||
            !payload.sub ||
            !payload.sid
        ) {
            throw new UnauthorizedException('Invalid access token');
        }

        const session = await prisma.userSession.findFirst({
            where: {
                id: payload.sid,
                userId: payload.sub,
                expiresAt: { gt: new Date() },
                user: {
                    isActive: true,
                },
            },
        });

        if (!session) {
            throw new UnauthorizedException(
                'Session expired. Please login again.',
            );
        }

        return {
            userId: payload.sub,
            sessionId: payload.sid,
        };
    }
}