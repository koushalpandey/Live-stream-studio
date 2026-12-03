import { Injectable } from '@nestjs/common';
import { GoogleTokenDto } from './dto/create.user.dto.js';
import { verifyOAuthToken } from '../utils/google.verify.js'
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
            throw new Error("Token not received")
        }
        const verifyToken = await verifyOAuthToken(token)
        if (!verifyToken) {
            throw new Error("Token verification failed")
        }

        return {
            success: true,
            message: 'User created successfully',
            data: token,
        };

    }
}
