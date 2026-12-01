import { Controller, Get, Post } from '@nestjs/common';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Get()
    getUser() {
        return this.usersService.getUsers()

    }
    @Post('create')
    createUser() {
        return this.usersService.createUser()
    }

}

