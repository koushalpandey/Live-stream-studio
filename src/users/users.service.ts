import { Injectable } from '@nestjs/common';
import { GoogleTokenDto } from './dto/create.user.dto.js';

@Injectable()
export class UsersService {

    getUsers() {
        return [
            { id: 1, name: 'Koushal' },

        ];
    }
    createUserService(token: GoogleTokenDto) {
        if (!token) {
            throw new Error("Token not received")
        }

        return {
            success: true,
            message: 'User created successfully',
            data: token,
        };

    }
}
