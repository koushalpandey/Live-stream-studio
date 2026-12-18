import client from '../config/OAuth.config.js';
import { GoogleTokenDto } from '../modules/users/dto/create.user.dto.js';
import { UnauthorizedException } from '@nestjs/common';

export const verifyOAuthToken = async (token: GoogleTokenDto) => {
    try {
        const ticket = await client.verifyIdToken({
            idToken: token.googleToken,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();

        if (
            !payload ||
            !payload.sub ||
            !payload.email ||
            !payload.email_verified
        ) {
            throw new UnauthorizedException('Invalid Google profile');
        }

        return {
            success: true as const,
            email: payload.email,
            name: payload.name,
            picture: payload.picture,
            email_verified: payload.email_verified,
            googleId: payload.sub,
        };

    } catch (error) {
        throw new UnauthorizedException('Google token verification failed');
    }
};