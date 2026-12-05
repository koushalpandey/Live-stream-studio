import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class TokenService {
    constructor(private readonly jwtService: JwtService) { }

    private get accessSecret() {
        const secret = process.env.JWT_ACCESS_SECRET;
        if (!secret) throw new Error('JWT_ACCESS_SECRET is missing');
        return secret;
    }

    private get refreshSecret() {
        const secret = process.env.JWT_REFRESH_SECRET;
        if (!secret) throw new Error('JWT_REFRESH_SECRET is missing');
        return secret;
    }

    async generateAccessToken(userId: string, sessionId: string) {
        return this.jwtService.signAsync(
            {
                sub: userId,
                sid: sessionId,
                type: 'access',
            },
            {
                secret: this.accessSecret,
                expiresIn: '10m',
                issuer: 'my-api',
                audience: 'my-mobile-app',
                algorithm: 'HS256',
            },
        );
    }

    async generateRefreshToken(userId: string, sessionId: string) {
        return this.jwtService.signAsync(
            {
                sub: userId,
                sid: sessionId,
                type: 'refresh',
            },
            {
                secret: this.refreshSecret,
                expiresIn: '30d',
                issuer: 'my-api',
                audience: 'my-mobile-app',
                algorithm: 'HS256',
            },
        );
    }

    async verifyAccessToken(token: string) {
        try {
            return await this.jwtService.verifyAsync(token, {
                secret: this.accessSecret,
                issuer: 'my-api',
                audience: 'my-mobile-app',
                algorithms: ['HS256'],
            });
        } catch {
            throw new UnauthorizedException('Invalid access token');
        }
    }

    async verifyRefreshToken(token: string) {
        try {
            return await this.jwtService.verifyAsync(token, {
                secret: this.refreshSecret,
                issuer: 'my-api',
                audience: 'my-mobile-app',
                algorithms: ['HS256'],
            });
        } catch {
            throw new UnauthorizedException('Invalid or expired refresh token');
        }
    }
}