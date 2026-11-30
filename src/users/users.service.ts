import { Injectable } from '@nestjs/common';

@Injectable()
export class UsersService {

    getUsers() {
        return [
            { id: 1, name: 'Koushal' },

        ];
    }
    createUser() {
        return {
            message: "done"
        }
    }
}
