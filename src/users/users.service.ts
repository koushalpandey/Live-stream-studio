
import { Injectable } from '@nestjs/common';
import { GoogleTokenDto } from './dto/create.user.dto.js';
import { verifyOAuthToken } from '../utils/google.verify.js';
import { prisma } from '../config/prisma.client.config.js';

@Injectable()
export class UsersService {

    getUsers() {
        return [
            { id: 1, name: 'Koushal' },
        ];
    }

    async createUserService(token: GoogleTokenDto) {
        if (!token) {
            throw new Error('Token not received');
        }

        const verifyToken = await verifyOAuthToken(token);

        if (!verifyToken) {
            throw new Error('Token verification failed');
        }

        const verifiedGoogleUser = await this.findOrCreateGoogleUser(verifyToken);

        console.log(verifiedGoogleUser);

        return {
            success: true,
            message: 'User login successful',
            data: verifiedGoogleUser,
        };
    }

    async findOrCreateGoogleUser(profile: any) {
        try {
            const {
                sub: googleId,
                email,
                name,
                picture,
                email_verified: emailVerified,
            } = profile;


            if (!email) {
                throw new Error('Email is required from Google profile');
            }

            if (!googleId) {
                throw new Error('Google ID is required');
            }


            const existingUser = await prisma.user.findFirst({
                where: {
                    OR: [
                        { email: email },
                        { googleId: googleId },
                    ],
                },
            });


            if (existingUser) {
                const updatedUser = await prisma.user.update({
                    where: {
                        id: existingUser.id,
                    },
                    data: {
                        name: name || existingUser.name,
                        picture: picture || existingUser.picture,
                        emailVerified: emailVerified ?? existingUser.emailVerified,
                        lastLogin: new Date(),
                        updatedAt: new Date(),
                    },
                });

                console.log('Existing user logged in:', updatedUser.email);

                return updatedUser;
            }


            const newUser = await prisma.user.create({
                data: {
                    name: name || 'Google User',
                    email: email,
                    googleId: googleId,
                    picture: picture || '',
                    provider: 'google',
                    emailVerified: emailVerified ?? false,
                    isActive: true,
                    lastLogin: new Date(),
                },
            });

            console.log('New user created:', newUser.email);

            return newUser;

        } catch (error) {
            console.error('Error in findOrCreateGoogleUser:', error);
            throw error;
        }
    }
}
